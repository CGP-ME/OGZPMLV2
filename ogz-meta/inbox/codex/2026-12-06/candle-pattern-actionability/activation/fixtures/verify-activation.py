"""Read fixed runtime artifacts only; no trading imports or runtime mutations."""
from pathlib import Path
import collections, datetime, hashlib, json, re, subprocess

packet = Path(__file__).resolve().parent.parent
decoder = json.JSONDecoder()
def fields(text):
    result, pos = {}, 0
    while match := re.search(r'\b(\w+)=', text[pos:]):
        start = pos + match.end()
        try:
            value, size = decoder.raw_decode(text[start:])
        except json.JSONDecodeError:
            end = text.find(' ', start)
            end = len(text) if end < 0 else end
            value, size = text[start:end], end - start
        result[match[1]] = value
        pos = start + size
    return result

windows = json.loads((packet / 'log-windows.json').read_text())
logs = {}
for row in windows['windows']:
    raw = (packet / row['capturePath']).read_bytes()
    assert hashlib.sha256(raw).hexdigest() == row['sha256']
    logs[(row['service'], row['stream'])] = raw.decode(errors='replace')
bot = logs[('ogz-prime-v2', 'stdout')]
bot = bot[bot.index('[CHECKPOINT-001] Environment loaded via ConfigLoader'):]
events, counts, hydration, configurations = {}, collections.Counter(), [], []
hydration_times = []
mode = None
ingress = collections.Counter()
for line in bot.splitlines():
    if '[RUNTIME-CONFIG-PROOF] ' in line:
        r = json.loads(line.split('[RUNTIME-CONFIG-PROOF] ', 1)[1])
        mode = {k: r[k] for k in ('timestamp', 'configFingerprint')}
        mode['mode'] = r['configLoader']['mode']
    m = re.search(r'\[EVAL-TRACE\]\[([^\]]+)\](.*)', line)
    if not m: continue
    name, row = m[1], fields(m[2])
    counts[name] += 1
    if name == 'REST_HYDRATION_COMPLETE':
        hydration.append({k: row.get(k) for k in ('traceId', 'source', 'hydrated',
            'unavailable', 'recovered', 'recoveryPending', 'status', 'brokerId', 'executionMode')})
    if name == 'BOOT_REST_HYDRATION_CANDLE':
        hydration_times.append(int(row['traceId'].split('_')[2]))
    if name == 'CANDLE_INGRESS': ingress[str(row.get('timeframe'))] += 1
    if name in ('ANALYSIS_START', 'STRATEGY_DECISION', 'DECISION_AUTOPSY'):
        key = row.get('traceId')
        if key:
            events.setdefault(key, {})[name] = {k: row.get(k) for k in
                ('symbol', 'timeframe', 'priceHistory', 'action', 'executionMode', 'persisted', 'configuration')}
        if name == 'DECISION_AUTOPSY' and row.get('configuration'):
            configurations.append(row['configuration'])
assert mode and mode['mode']['execution']['value'] == 'paper'
assert mode['mode']['liveTrading']['value'] is False and mode['mode']['backtest']['value'] is False
assert hydration and hydration[-1]['status'] == 'ready'
assert not hydration[-1]['unavailable'] and not hydration[-1]['recoveryPending']
depth = json.loads(Path('config/internals.json').read_text())['candleStore']['maxCandles']
frames = {'1m', '5m', '15m', '30m', '1h', '4h', '1d'}
by_symbol = collections.defaultdict(set)
for row in hydration[-1]['hydrated']:
    assert row['requestedCandles'] == depth and row['candles'] == depth and row['historyComplete'] is True
    by_symbol[row['symbol']].add(row['timeframe'])
assert by_symbol and all(v == frames for v in by_symbol.values())

saved, saved_raw = {}, []
day = mode['timestamp'][:10]
autopsy_path = Path('logs/decisions') / ('autopsy_' + day + '.jsonl')
with autopsy_path.open('rb') as stream:
    start = max(0, autopsy_path.stat().st_size - 16 * 1024 * 1024)
    stream.seek(start)
    if start: stream.readline()
    for line in stream.read().splitlines():
        row = json.loads(line)
        if row.get('traceId') in events:
            saved_raw.append(line)
            saved[row['traceId']] = {k: row.get(k) for k in ('symbol', 'timeframe', 'executionMode', 'configuration')}
            saved[row['traceId']]['lineSha256'] = hashlib.sha256(line).hexdigest()
checks, incomplete = [], []
for key, stages in events.items():
    if 'ANALYSIS_START' not in stages: continue
    if not all(k in stages for k in ('STRATEGY_DECISION', 'DECISION_AUTOPSY')) or key not in saved:
        incomplete.append(key); continue
    first = stages['ANALYSIS_START']
    assert first['priceHistory'] >= 225
    assert all(stages[k]['timeframe'] == first['timeframe'] and stages[k]['symbol'] == first['symbol']
        for k in ('STRATEGY_DECISION', 'DECISION_AUTOPSY'))
    assert saved[key]['timeframe'] == first['timeframe'] and saved[key]['symbol'] == first['symbol']
    assert saved[key]['executionMode'] == 'paper'
    checks.append({'traceId': key, 'stages': stages, 'savedDecision': saved[key]})
assert checks and not incomplete
saved_bytes = b'\n'.join(saved_raw) + b'\n'
saved_path = packet / 'private/matched-autopsy-rows.jsonl'
saved_path.write_bytes(saved_bytes)
saved_path.chmod(0o600)

# Data-only JSON hashing uses the same canonical serialization as ConfigLoader.
js = """const fs=require('fs'),crypto=require('crypto');
function canonical(v){if(Array.isArray(v))return v.map(canonical);if(!v||typeof v!=='object')return v;return Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])]))}
const result={};for(const n of ['settings','internals'])result[n+'Hash']=crypto.createHash('sha256').update(JSON.stringify(canonical(JSON.parse(fs.readFileSync('config/'+n+'.json','utf8'))))).digest('hex');process.stdout.write(JSON.stringify(result));"""
canonical = json.loads(subprocess.check_output(['node', '-e', js], text=True))
relay = []
for line in logs[('ogz-websocket', 'stdout')].splitlines():
    if '[TRAI_REQUEST_CONFIGURATION] ' in line:
        relay.append(json.loads(line.split('[TRAI_REQUEST_CONFIGURATION] ', 1)[1])['configuration'])
assert relay and configurations
for cfg in [*relay, *configurations, *(v['savedDecision']['configuration'] for v in checks)]:
    assert cfg['fingerprint'] == mode['configFingerprint']
    assert all(cfg[k] == v for k, v in canonical.items())

faults = {'krakenNoDataReconnects': logs[('ogz-prime-v2', 'stderr')].count('[Kraken] DATA WATCHDOG:'),
    'dashboardHeartbeatTimeouts': bot.count('[Heartbeat] TIMEOUT'),
    'dashboardTraceBackpressureWarnings': logs[('ogz-prime-v2', 'stderr')].count('trace_event dashboard send skipped: bufferedAmount'),
    'gapBackfillsCompleted': counts['GAP_BACKFILL_COMPLETED']}
result = {'checkedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'windowCapturedAt': windows['capturedAt'], 'mode': mode, 'canonicalConfiguration': canonical,
    'relayConfigurations': relay, 'hydration': hydration, 'traceCounts': dict(counts),
    'nativeIngressByTimeframe': dict(ingress), 'completeNaturalAnalyses': len(checks),
    'incompleteAnalyses': incomplete, 'checks': checks, 'observedFaults': faults,
    'hydrationPublishSpanMs': max(hydration_times) - min(hydration_times),
    'runtimeAcceptance': 'blocked_by_observed_delivery_failure' if faults['krakenNoDataReconnects'] or faults['dashboardHeartbeatTimeouts'] or faults['dashboardTraceBackpressureWarnings'] else 'history_and_dashboard_transport_window_only',
    'savedAutopsyCustody': {'path': 'private/matched-autopsy-rows.jsonl', 'rows': len(saved_raw),
        'sha256': hashlib.sha256(saved_bytes).hexdigest()},
    'limits': 'Fixed natural paper window. Counts prove requested history delivery and observed decision-input depth, not unique contiguous history, every strategy readiness, all timeframes entering, fills or profitability. No SMA200 value is emitted by the natural trace.'}
(packet / 'runtime-verification.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps({k: result[k] for k in ('checkedAt', 'windowCapturedAt', 'completeNaturalAnalyses', 'incompleteAnalyses', 'nativeIngressByTimeframe')}))
