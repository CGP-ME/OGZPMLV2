"""Read fixed runtime evidence; no application imports or runtime mutation."""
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
    body = (packet / row['capturePath']).read_bytes()
    assert hashlib.sha256(body).hexdigest() == row['sha256']
    logs[(row['service'], row['stream'])] = body.decode(errors='replace')
bot = logs[('ogz-prime-v2', 'stdout')]
bot = bot[bot.index('[CHECKPOINT-001] Environment loaded via ConfigLoader'):]
events, runtime = collections.defaultdict(list), None
event_order = {}
for line_number, line in enumerate(bot.splitlines()):
    if '[RUNTIME-CONFIG-PROOF] ' in line:
        runtime = json.loads(line.split('[RUNTIME-CONFIG-PROOF] ', 1)[1])
    match = re.search(r'\[EVAL-TRACE\]\[([^\]]+)\](.*)', line)
    if match:
        row = fields(match[2])
        event_order[id(row)] = line_number
        events[match[1]].append(row)
assert runtime['configLoader']['mode']['execution']['value'] == 'paper'
assert runtime['configLoader']['mode']['liveTrading']['value'] is False

# This Node command uses only standard-library JSON hashing, no trading imports.
js = "const f=require('fs'),c=require('crypto');function s(v){return Array.isArray(v)?v.map(s):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,s(v[k])])):v}let out={};for(let n of ['settings','internals'])out[n+'Hash']=c.createHash('sha256').update(JSON.stringify(s(JSON.parse(f.readFileSync('config/'+n+'.json'))))).digest('hex');process.stdout.write(JSON.stringify(out))"
canonical = json.loads(subprocess.check_output(['node','-e',js],text=True))
analyses = {row['traceId']: row for row in events['ANALYSIS_START']}
history = events['STRATEGY_HISTORY']
saved = {}
matched_autopsy_rows = []
autopsy = Path('logs/decisions') / ('autopsy_' + runtime['timestamp'][:10] + '.jsonl')
with autopsy.open('rb') as stream:
    start = max(0, autopsy.stat().st_size - 32 * 1024 * 1024)
    stream.seek(start)
    if start: stream.readline()
    for line in stream:
        row = json.loads(line)
        if row.get('traceId') in analyses:
            matched_autopsy_rows.append(line)
            saved[row['traceId']] = row
            cfg = row['configuration']
            assert cfg['fingerprint'] == runtime['configFingerprint']
            assert all(cfg[key] == value for key, value in canonical.items())
matched_autopsy_bytes = b''.join(matched_autopsy_rows)
matched_autopsy_path = packet / 'private/matched-autopsy.jsonl'
matched_autopsy_path.write_bytes(matched_autopsy_bytes)
matched_autopsy_path.chmod(0o600)
joins = []
for row in history:
    trace_id = row['traceId']; analysis = analyses[trace_id]
    assert row['symbol'] == analysis['symbol'] and row['timeframe'] == analysis['timeframe']
    assert row['cutoff'] == analysis['candleEndTime']
    assert row['brokerId'] == analysis['brokerId'] and row['executionMode'] == 'paper'
    assert row['selected'] == (row['required'] if row['status'] == 'ready' else 0)
    assert row['selected'] <= row['qualified'] <= row['available']
    if trace_id in saved:
        assert saved[trace_id]['symbol'] == row['symbol'] and saved[trace_id]['timeframe'] == row['timeframe']
    joins.append({key: row[key] for key in ('traceId','symbol','timeframe','brokerId','cutoff','status','required','available','qualified','selected')})
hydrations = events['REST_HYDRATION_COMPLETE']
assert hydrations
hydrated = [{key: row[key] for key in ('symbol','timeframe','candles','requestedCandles','strategyHistory')} for row in hydrations[0]['hydrated']]
settings = json.loads(Path('config/settings.json').read_text())
before = json.loads((packet/'before-boundary.json').read_text())
assert before['transition']['activeSession'] == 'crypto'
expected = {(symbol,tf) for symbol in settings['launchProfiles']['paper']['sessionRouter']['cryptoSymbols']
            for tf in settings['orchestrator']['mtfTimeframes']}
assert {(r['symbol'],r['timeframe']) for r in hydrated} == expected
batches = [row for row in events['CANDLE_HISTORY_APPLIED'] if row['source']=='boot_rest_hydration'][:len(hydrated)]
assert {(r['symbol'],r['timeframe']) for r in batches} == expected
for batch in batches:
    row = next(r for r in hydrated if (r['symbol'],r['timeframe'])==(batch['symbol'],batch['timeframe']))
    assert batch['received']==row['candles'] and batch['executionMode']=='paper'
    assert batch['working']<=250 and batch['elapsedMs']>=0
batch_summary = [{key:row[key] for key in ('symbol','timeframe','source','received','working','newCandles',
                 'newerObservationsRetained','startedAt','elapsedMs')} for row in batches]
newer = [row for row in events['BOOT_REST_HYDRATION_CANDLE']
         if row.get('disposition')=='newer_observation_retained']
native_ids = {row['traceId'] for row in events['CANDLE_INGRESS']}
native = [row for row in events['CANDLE_ACCEPTED'] if row['traceId'] in native_ids]
newer_joins = []
for row in newer:
    matched = [other for other in native if event_order[id(other)] < event_order[id(row)]
               and all(other.get(key)==row.get(key)
               for key in ('symbol','timeframe','scopeKey','etime','close'))]
    assert matched, ('No matching accepted native observation',row['symbol'],row['timeframe'])
    newer_joins.append({key:row[key] for key in ('symbol','timeframe','etime','close','disposition')})
assert len(newer_joins)==sum(row['newerObservationsRetained'] for row in batches)
assert hydrations[0]['persistence']['success'] is True

before = json.loads((packet/'before-boundary.json').read_text())
final = json.loads((packet/'final-boundary.json').read_text())
command = json.loads((packet/'restart.json').read_text())['command']
restarted = command[command.index('--only')+1].split(',')
old = {row['name']:row for row in before['processes']}
for row in final['processes']:
    prior = old[row['name']]; changed = row['name'] in restarted
    assert (row['pid'] != prior['pid']) == changed
    assert row['restartCount'] == prior['restartCount'] + int(changed)
preserved = final['preservation']
assert preserved['sourceUnchanged'] and preserved['dotenvUnchanged'] and preserved['priorClosedRowsEqual']
assert not preserved['missingJournalPaths']
for row in preserved['positions']:
    assert not row['changedImmutableFields'] and (row['stillOpen'] or row['closedRecordPresent'])
initial_journal = json.loads((packet/'private/before-journal.json').read_text())
changed_ids = {row['pathSha256'] for row in preserved['changedJournalPrefixes']}
changed_paths = [row['path'] for row in initial_journal if hashlib.sha256(row['path'].encode()).hexdigest() in changed_ids]
assert all('/replays/' in path and path.endswith('.json') for path in changed_paths)

state = json.loads((packet/'private/final-state.json').read_text())
baseline_state = json.loads((packet/'private/before-state.json').read_text())
new_closed = state['closedTrades'][len(baseline_state['closedTrades']):]
result = {
    'capturedThrough':windows['capturedAt'],'sourceCommit':final['head'],
    'mode':'paper','canonicalConfiguration':canonical,'fingerprint':runtime['configFingerprint'],
    'restarted':restarted,'naturalAnalyses':len(analyses),'persistedAnalyses':len(saved),
    'notYetMatchedAnalyses':sorted(set(analyses)-set(saved)),
    'persistedRowEvidence':{'path':'private/matched-autopsy.jsonl',
                           'rows':len(matched_autopsy_rows),
                           'sha256':hashlib.sha256(matched_autopsy_bytes).hexdigest()},
    'historyReceiptJoins':joins,'hydration':hydrated,
    'historyBatches':batch_summary,
    'batchApplicationTotalMs':sum(row['elapsedMs'] for row in batches),
    'batchApplicationMaxMs':max(row['elapsedMs'] for row in batches),
    'newerNativeReceiptJoins':newer_joins,
    'transportStatus':hydrations[0]['status'],
    'pendingRecovery':[{'symbol':r.get('symbol'),'status':r.get('status'),'reason':r.get('reason')} for r in hydrations[0]['recoveryPending']],
    'cacheSaves':len(events['NATIVE_HISTORY_SAVE']),
    'traceCounts':{k:len(v) for k,v in events.items() if not k.endswith('_CANDLE')},
    'priorClosedRowsPreserved':len(baseline_state['closedTrades']),
    'newClosedPositions':len(new_closed),'allJournalPathsRetained':len(initial_journal),
    'changedReplayArtifacts':len(changed_paths),
    'stateMutations':[{k:r.get(k) for k in ['symbol','timeframe','operation','action','positionEffect','success','closed','filledQuantity','remainingOrderQuantity','pnlDollars','exitReason']} for r in events['STATE_MUTATION']],
    'limits':'Fixed natural paper window with selected autopsy rows retained privately and explicit journal-prefix comparisons. Readiness is not selection, feed health or profitability. Actual browser rendering is separate.'}
(packet/'runtime-verification.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({k:result[k] for k in ['naturalAnalyses','persistedAnalyses','notYetMatchedAnalyses','transportStatus','cacheSaves','priorClosedRowsPreserved','newClosedPositions','changedReplayArtifacts']}))
print('History events:',len(joins))
