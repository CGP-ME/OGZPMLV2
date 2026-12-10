"""Verify retained activation observations; stdlib only, no trading imports."""
from pathlib import Path
import collections
import hashlib
import json
import re
import subprocess

ROOT = Path('/opt/ogzprime/OGZPMLV2')
PACKET = Path(__file__).resolve().parent.parent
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


def read(name):
    return json.loads((PACKET / name).read_text())


before, final = read('before-boundary.json'), read('final-boundary.json')
restart, windows = read('restart.json'), read('log-windows.json')
dashboard = read('dashboard-observation.json')
old = {row['name']: row for row in before['processes']}
processes = []
for row in final['processes']:
    prior = old[row['name']]
    if row['name'] == 'ogz-prime-v2':
        assert row['pid'] != prior['pid']
        assert row['restartCount'] == prior['restartCount'] + 1
    else:
        assert row['pid'] == prior['pid']
        assert row['restartCount'] == prior['restartCount']
    assert row['status'] == 'online' and row['canonicalEnvironmentMatches']
    assert not row['alternateOverrideKeys']
    processes.append({k: row[k] for k in ('name', 'pid', 'startedAt', 'restartCount', 'status')})
assert len(processes) == 4
preservation = final['preservation']
assert preservation['sourceUnchanged'] and preservation['dotenvUnchanged']
assert preservation['priorClosedRowsEqual'] and not preservation['missingJournalPaths']
for row in preservation['positions']:
    assert not row['changedImmutableFields']
    assert row['stillOpen'] or row['closedRecordPresent']
initial_journal = read('private/before-journal.json')
changed = {row['pathSha256'] for row in preservation['changedJournalPrefixes']}
changed_paths = [row['path'] for row in initial_journal
                 if hashlib.sha256(row['path'].encode()).hexdigest() in changed]
assert len(changed_paths) == len(changed)
assert all('/replays/' in path and path.endswith('.json') for path in changed_paths)

logs = {}
for row in windows['windows']:
    body = (PACKET / row['capturePath']).read_bytes()
    assert hashlib.sha256(body).hexdigest() == row['sha256']
    logs[row['service'], row['stream']] = body.decode(errors='replace')
bot = logs['ogz-prime-v2', 'stdout']
bot = bot[bot.index('[CHECKPOINT-001] Environment loaded via ConfigLoader'):]
events, runtime = collections.defaultdict(list), None
for line in bot.splitlines():
    if '[RUNTIME-CONFIG-PROOF] ' in line:
        runtime = json.loads(line.split('[RUNTIME-CONFIG-PROOF] ', 1)[1])
    match = re.search(r'\[EVAL-TRACE\]\[([^\]]+)\](.*)', line)
    if match:
        events[match[1]].append(fields(match[2]))
assert runtime['configLoader']['mode']['execution']['value'] == 'paper'
assert runtime['configLoader']['mode']['liveTrading']['value'] is False

# Node stdlib JSON serialization matches ConfigLoader's canonical hash representation.
js = "const f=require('fs'),c=require('crypto');function s(v){return Array.isArray(v)?v.map(s):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,s(v[k])])):v}let out={};for(let n of ['settings','internals'])out[n+'Hash']=c.createHash('sha256').update(JSON.stringify(s(JSON.parse(f.readFileSync('config/'+n+'.json'))))).digest('hex');process.stdout.write(JSON.stringify(out))"
canonical = json.loads(subprocess.check_output(['node', '-e', js], cwd=ROOT, text=True))
assert dashboard['settingsVerified'] and dashboard['confirmationFields'] == 144
assert dashboard['sessionAuthentication'] and not dashboard['errors']
assert dashboard['configuration']['fingerprint'] == runtime['configFingerprint']
assert all(dashboard['configuration'][k] == value for k, value in canonical.items())
assert '[StateManager] Dashboard WebSocket connected' in bot

analyses = {row['traceId']: row for row in events['ANALYSIS_START']}
traced_autopsies = {row['traceId'] for row in events['DECISION_AUTOPSY']}
autopsy = ROOT / 'logs/decisions' / ('autopsy_' + runtime['timestamp'][:10] + '.jsonl')
saved, raw = {}, []
with autopsy.open('rb') as stream:
    start = max(0, autopsy.stat().st_size - 32 * 1024 * 1024)
    stream.seek(start)
    if start:
        stream.readline()
    for line in stream:
        row = json.loads(line)
        if row.get('traceId') not in traced_autopsies:
            continue
        cfg = row['configuration']
        assert cfg['fingerprint'] == runtime['configFingerprint']
        assert all(cfg[k] == value for k, value in canonical.items())
        assert row['executionMode'] == 'paper'
        saved[row['traceId']] = row
        raw.append(line)
assert traced_autopsies == set(saved)
assert set(analyses) <= set(saved)
raw_body = b''.join(raw)
raw_path = PACKET / 'private/matched-autopsy.jsonl'
raw_path.write_bytes(raw_body)
raw_path.chmod(0o600)
summaries = []
selection_receipts = []
for trace, row in saved.items():
    confirmations = [sig['decisionAttribution']['entryConfirmation']
                     for sig in row['strategySignals']
                     if sig.get('decisionAttribution', {}).get('entryConfirmation')]
    summaries.append({'traceId': trace, 'symbol': row['symbol'], 'timeframe': row['timeframe'],
                      'timestamp': row['timestamp'], 'skipReason': row.get('skipReason'),
                      'strategyCandidates': len(row['strategySignals']),
                      'confirmationReceipts': len(confirmations)})
    candidates = []
    for signal in row['strategySignals']:
        attribution = signal.get('decisionAttribution')
        if not attribution or 'entryConfirmation' not in attribution:
            continue
        confirmation = attribution['entryConfirmation']
        selection = attribution['selection']
        assert confirmation['owner'] == signal['name']
        assert confirmation['confirmedCount'] == sum(check['status'] == 'confirmed' for check in confirmation['checks'])
        assert confirmation['unavailableCount'] == sum(check['status'] == 'unavailable' for check in confirmation['checks'])
        assert selection['winnerStrategy'] == row['orchestratorDecision']['winnerStrategy']
        candidates.append({'name': signal['name'], 'score': attribution['selectionScore']['final'],
                           'confirmedCount': confirmation['confirmedCount'],
                           'unavailableCount': confirmation['unavailableCount'], 'selection': selection})
    if candidates:
        selected = [candidate for candidate in candidates if candidate['selection']['selected']]
        assert len(selected) == (1 if row['orchestratorDecision']['winnerStrategy'] else 0)
        selection_receipts.append({'traceId': trace, 'symbol': row['symbol'], 'timeframe': row['timeframe'],
                                   'winner': row['orchestratorDecision']['winnerStrategy'], 'candidates': candidates})
decisions = [{k: row[k] for k in ('traceId', 'symbol', 'timeframe', 'direction',
                                'winnerStrategy', 'candidateCount')}
             for row in events['STRATEGY_DECISION']]
hydrations = events['REST_HYDRATION_COMPLETE']
assert len(hydrations) == 1 and hydrations[0]['persistence']['success'] is True
hydration = hydrations[0]
settings = json.loads((ROOT / 'config/settings.json').read_text())
expected = {(symbol, timeframe)
            for symbol in settings['launchProfiles']['paper']['sessionRouter']['cryptoSymbols']
            for timeframe in settings['orchestrator']['mtfTimeframes']}
assert {(row['symbol'], row['timeframe']) for row in hydration['hydrated']} == expected
history = [{k: row[k] for k in ('traceId', 'symbol', 'timeframe', 'status', 'reason',
                              'required', 'available', 'qualified', 'selected')}
           for row in events['STRATEGY_HISTORY']]
stderr = logs['ogz-prime-v2', 'stderr']
known_stderr = collections.Counter(stderr.splitlines())
for name in old:
    if name != 'ogz-prime-v2':
        assert not logs[name, 'stderr']
assert not any(re.search(r'\b(?:TypeError|ReferenceError|SyntaxError|RangeError):', text)
               for text in logs.values())
result = {
    'sourceCommit': final['head'], 'mode': 'paper', 'capturedThrough': windows['capturedAt'],
    'canonicalConfiguration': canonical, 'botFingerprint': runtime['configFingerprint'],
    'processes': processes, 'sourceFilesPreserved': final['sourceCount'],
    'allLaunchEnvironmentsVerified': True,
    'perRoleResolvedSnapshotLimit': 'Bot runtime and dashboard settings response verified; no independent resolved fingerprint captured for the other three roles.',
    'positions': final['positions'], 'closedRowsPreserved': before['closedPositions'],
    'newClosedPositions': final['closedPositions'] - before['closedPositions'],
    'journalPathsRetained': len(initial_journal), 'changedReplayArtifacts': len(changed_paths),
    'unchangedOtherJournalPrefixes': len(initial_journal) - len(changed_paths),
    'transition': final['transition'], 'symbolHaltCount': final['symbolHaltCount'],
    'pauseReason': final['pauseReason'], 'dashboardSettingsFieldsVerified': 144,
    'dashboardMessages': dashboard['messageCounts'],
    'dashboardConfirmationReceipts': len(dashboard['confirmations']),
    'naturalAnalyses': len(analyses), 'persistedAnalyses': len(set(analyses) & set(saved)),
    'persistedAutopsies': len(saved), 'autopsySummaries': summaries,
    'naturalSelectionReceipts': selection_receipts,
    'persistedEvidence': {'path': 'private/matched-autopsy.jsonl', 'rows': len(raw),
                          'sha256': hashlib.sha256(raw_body).hexdigest()},
    'strategyDecisions': decisions, 'strategyHistory': history,
    'hydration': {k: hydration[k] for k in ('status', 'unavailable', 'recoveryPending')},
    'hydratedFrames': [{k: row[k] for k in ('symbol', 'timeframe', 'candles',
                                          'requestedCandles', 'historyComplete')}
                      for row in hydration['hydrated']],
    'stderrMessages': dict(known_stderr), 'stateDashboardReconnected': True,
    'featurePartialEvents': bot.count('FEATURE_VECTOR_PARTIAL'),
    'featureUnavailableEvents': bot.count('FEATURE_VECTOR_UNAVAILABLE') + stderr.count('FEATURE_VECTOR_UNAVAILABLE'),
    'completedLearningEvents': len(re.findall(r'\[PATTERN\]\[OUTCOME\] tradeId=', bot)),
    'skippedLearningEvents': (bot + stderr).count('[PATTERN][OUTCOME] skipped'),
    'limits': [f'{len(selection_receipts)} natural decisions with selection receipts in this fixed window; do not infer a confirmation tie or new fill without its own evidence.',
               'Strategy-history requirements and readiness are reported above; transport readiness alone is not strategy readiness.',
               'Authenticated dashboard transport/settings proof is not browser rendering or public-host verification.',
               'No profitable calibration, full gauntlet or whole-bot acceptance is claimed.',
               'An activated extractor and clean startup do not prove a natural flat-candle completed outcome; inspect feature/close counts separately.']}
(PACKET / 'runtime-verification.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps({k: result[k] for k in ('sourceCommit', 'mode', 'naturalAnalyses',
      'persistedAnalyses', 'persistedAutopsies', 'dashboardSettingsFieldsVerified',
      'dashboardConfirmationReceipts', 'changedReplayArtifacts', 'newClosedPositions')}))
