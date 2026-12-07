"""Verify fixed paper-runtime receipts for the skip-timeframe repair; no trading imports."""
from pathlib import Path
import collections
import datetime
import hashlib
import json
import re
import subprocess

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
events, counts, runtime = {}, collections.Counter(), None
for line in bot.splitlines():
    if '[RUNTIME-CONFIG-PROOF] ' in line:
        runtime = json.loads(line.split('[RUNTIME-CONFIG-PROOF] ', 1)[1])
    match = re.search(r'\[EVAL-TRACE\]\[([^\]]+)\](.*)', line)
    if not match:
        continue
    name, row = match[1], fields(match[2])
    counts[name] += 1
    if name in ('ANALYSIS_START', 'ANALYSIS_SKIP', 'STRATEGY_DECISION', 'DECISION_SKIP', 'DECISION_AUTOPSY'):
        trace = events.setdefault(row['traceId'], {})
        assert name not in trace, ('duplicate stage', row['traceId'], name)
        trace[name] = {key: row.get(key) for key in
                       ('symbol', 'timeframe', 'action', 'reason', 'skipReason', 'persisted', 'configuration')}
assert runtime is not None
mode = runtime['configLoader']['mode']
assert mode['execution']['value'] == 'paper' and mode['liveTrading']['value'] is False
assert mode['backtest']['value'] is False
analysis_events = {trace_id: stages for trace_id, stages in events.items() if 'ANALYSIS_START' in stages}
other_events = {trace_id: list(stages) for trace_id, stages in events.items() if trace_id not in analysis_events}

saved, raw_rows = {}, []
autopsy_path = Path('logs/decisions') / ('autopsy_' + runtime['timestamp'][:10] + '.jsonl')
with autopsy_path.open('rb') as stream:
    start = max(0, autopsy_path.stat().st_size - 16 * 1024 * 1024)
    stream.seek(start)
    if start:
        stream.readline()
    for line in stream.read().splitlines():
        row = json.loads(line)
        if row.get('traceId') in analysis_events:
            assert row['traceId'] not in saved
            raw_rows.append(line)
            saved[row['traceId']] = {key: row.get(key) for key in
                                     ('symbol', 'timeframe', 'executionMode', 'configuration', 'decision', 'skipReason')}
            saved[row['traceId']]['lineSha256'] = hashlib.sha256(line).hexdigest()

checks = []
for trace_id, stages in analysis_events.items():
    assert 'DECISION_AUTOPSY' in stages and trace_id in saved, trace_id
    first = stages['ANALYSIS_START']
    for row in [*stages.values(), saved[trace_id]]:
        assert row['symbol'] == first['symbol'] and row['timeframe'] == first['timeframe'], trace_id
    assert stages['DECISION_AUTOPSY']['persisted'] is True
    assert saved[trace_id]['executionMode'] == 'paper'
    checks.append({'traceId': trace_id, 'stages': stages, 'savedDecision': saved[trace_id]})
assert any('DECISION_SKIP' in row['stages'] and row['stages']['ANALYSIS_START']['timeframe'] == '1m'
           for row in checks), 'Need a natural 1m skipped decision'

# Canonical JSON hashing only: this command does not import application modules.
js = """const fs=require('fs'),crypto=require('crypto');
function canonical(v){if(Array.isArray(v))return v.map(canonical);if(!v||typeof v!=='object')return v;return Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])]))}
const result={};for(const n of ['settings','internals'])result[n+'Hash']=crypto.createHash('sha256').update(JSON.stringify(canonical(JSON.parse(fs.readFileSync('config/'+n+'.json','utf8'))))).digest('hex');process.stdout.write(JSON.stringify(result));"""
canonical = json.loads(subprocess.check_output(['node', '-e', js], text=True))
for row in checks:
    for cfg in (row['stages']['DECISION_AUTOPSY']['configuration'], row['savedDecision']['configuration']):
        assert cfg['fingerprint'] == runtime['configFingerprint']
        assert all(cfg[key] == value for key, value in canonical.items())
before = json.loads((packet / 'before-boundary.json').read_text())
after = json.loads((packet / 'after-boundary.json').read_text())
old_processes = {row['name']: row for row in before['processes']}
for current in after['processes']:
    old = old_processes[current['name']]
    if current['name'] == 'ogz-prime-v2':
        assert current['pid'] != old['pid'] and current['restartCount'] == old['restartCount'] + 1
    else:
        assert current['pid'] == old['pid'] and current['restartCount'] == old['restartCount']
assert before['configFiles'] == after['configFiles']
preserved = after['preservation']
assert preserved['sourceUnchanged'] and preserved['dotenvUnchanged'] and preserved['priorClosedRowsEqual']
assert not preserved['missingJournalPaths']
for row in preserved['positions']:
    assert not row['changedImmutableFields'] and (row['stillOpen'] or row['closedRecordPresent'])
saved_bytes = b'\n'.join(raw_rows) + b'\n'
destination = packet / 'private/matched-autopsy-rows.jsonl'
destination.write_bytes(saved_bytes)
destination.chmod(0o600)
result = {'checkedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
          'windowCapturedAt': windows['capturedAt'], 'sourceCommit': after['head'],
          'mode': 'paper', 'canonicalConfiguration': canonical,
          'configFingerprint': runtime['configFingerprint'], 'naturalAnalyses': len(checks),
          'checks': checks, 'traceCounts': dict(counts), 'otherTraceStages': other_events, 'preservation': preserved,
          'savedAutopsyCustody': {'rows': len(raw_rows), 'sha256': hashlib.sha256(saved_bytes).hexdigest()},
          'limits': 'Natural paper-log and persisted-autopsy window only. All-frame skip-path coverage is isolated; browser rendering, every strategy, fills and whole-bot acceptance are not established here.'}
(packet / 'runtime-verification.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps({'naturalAnalyses': len(checks), 'traceCounts': dict(counts), 'mode': 'paper',
                  'windowCapturedAt': windows['capturedAt']}))
