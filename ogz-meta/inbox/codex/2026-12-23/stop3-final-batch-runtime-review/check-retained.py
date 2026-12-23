#!/usr/bin/env python3
"""Read retained evidence and Git objects only. No runtime or trading imports.

Print sanitized checks to stdout. The caller may retain that output in this
review directory. Private inputs are never copied or printed.
"""
from pathlib import Path
from collections import Counter
import csv
import datetime
import gzip
import hashlib
import io
import json
import math
import re
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[5]
HERE = Path(__file__).resolve().parent
PACKET = HERE.parent / 'stop3-final-batch-runtime'
PRIVATE = PACKET / 'private'
PIN = '56f66c27893b2dea3ac6179759d4899beaac22df'
inputs, checks, failures, details = {}, Counter(), [], {}


def sha(body):
    return hashlib.sha256(body).hexdigest()


def body(path):
    if path.exists():
        data = path.read_bytes()
    elif path.is_relative_to(PACKET):
        # Delivered helper and descriptor bytes are retained in this archive.
        with zipfile.ZipFile(PACKET / 'supporting-evidence.zip') as archive:
            data = archive.read(str(path.relative_to(PACKET)))
    else:
        raise FileNotFoundError(path)
    inputs[str(path.relative_to(ROOT))] = sha(data)
    return data


def read(path):
    return json.loads(body(path))


def check(group, label, condition):
    checks[group] += 1
    if not condition:
        failures.append({'group': group, 'check': label})


def near(a, b):
    return math.isclose(a, b, rel_tol=0, abs_tol=1e-8)


def millis(at):
    if isinstance(at, (int, float)):
        return at
    return datetime.datetime.fromisoformat(at.replace('Z', '+00:00')).timestamp() * 1000


def leaf(obj, path):
    for part in path.split('.'):
        obj = obj[int(part)] if isinstance(obj, list) else obj[part]
    return obj


def git_file(path):
    return subprocess.check_output(['git', 'show', PIN + ':' + path], cwd=ROOT)


command = read(PACKET / 'activation-command.json')
receipts = [read(PACKET / ('runtime-' + label + '.json')) for label in ('before', 'after', 'observed')]
window = read(PACKET / 'activated-dashboard-observation.json')
verification = read(PACKET / 'runtime-verification.json')
qualification = read(PACKET / 'source-qualification.json')
natural = read(PACKET / 'natural-observations.json')
manifest_bytes = gzip.decompress(body(PACKET / 'source-manifest.json.gz'))
manifest = json.loads(manifest_bytes)
sources = [read(PRIVATE / (label + '-source.json')) for label in ('before', 'after', 'observed')]
check('source', 'source pin and retained remote equality', command['sourceCommit'] == command['remoteCommit'] == PIN)
check('source', 'all source snapshots equal compressed manifest', all(s == manifest for s in sources))
check('source', 'manifest count', len(manifest) == qualification['sourceCount'] == 679)
check('source', 'activation manifest byte digest', sha(manifest_bytes) == command['sourceManifestSha256'])
for path, digest in manifest.items():
    check('source', path + ' committed bytes', sha(git_file(path)) == digest)
    check('source', path + ' working bytes', sha(body(ROOT / path)) == digest)
for i, label in enumerate(('before', 'after', 'observed')):
    check('source', label + ' manifest receipt', sha(body(PRIVATE / (label + '-source.json'))) == receipts[i]['sourceManifestSha256'])
    check('source', label + ' source count and head', receipts[i]['sourceCount'] == 679 and receipts[i]['head'] == PIN)
check('activation', 'exact successful command', command['argv'] == ['pm2', 'restart', 'ecosystem.config.js', '--update-env'] and command['exitCode'] == 0)
check('activation', 'retained command output hash', sha(body(PRIVATE / 'activation-command.log')) == command['stdoutAndStderrSha256'])
check('activation', 'credential identity stable in three receipts', len({x['credentialFileSha256'] for x in receipts}) == 1)
old, new, final = [{p['name']: p for p in r['processes']} for r in receipts]
expected_roles = {'ogz-supervisor', 'ogz-websocket', 'ogz-stripe', 'ogz-prime-v2'}
check('activation', 'four exact roles at each sample', all(set(p) == expected_roles for p in (old, new, final)))
process_summary = []
for name in sorted(expected_roles):
    check('activation', name + ' online fresh PID and plus one restart', old[name]['pid'] != new[name]['pid'] and new[name]['restartCount'] - old[name]['restartCount'] == 1 and all(p[name]['status'] == 'online' for p in (old, new, final)))
    check('activation', name + ' unchanged PID/start/restarts after observation', all(new[name][key] == final[name][key] for key in ('pid', 'startedAtMs', 'restartCount')))
    check('activation', name + ' start within retained command', millis(command['startedAt']) <= new[name]['startedAtMs'] <= millis(command['completedAt']))
    check('activation', name + ' canonical launch assertion', all(p[name]['canonicalLaunchEnvironmentMatches'] and not p[name]['alternateOverrideKeys'] for p in (old, new, final)))
    process_summary.append({'name': name, 'freshPid': new[name]['pid'], 'restartDelta': new[name]['restartCount'] - old[name]['restartCount'], 'laterRestartDelta': final[name]['restartCount'] - new[name]['restartCount']})
details['processes'] = process_summary

config = {name: read(ROOT / ('config/' + name + '.json')) for name in ('settings', 'internals')}
for name in config:
    path = 'config/' + name + '.json'
    check('configuration', path + ' identical three byte hashes', all(r['configHashes'][path] == sha(body(ROOT / path)) for r in receipts))
# Only Node builtins and JSON file reads. No project helper or module is run.
semantic_script = "const fs=require('node:fs'),c=require('node:crypto'); const sort=x=>Array.isArray(x)?x.map(sort):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sort(x[k])])):x; console.log(JSON.stringify(Object.fromEntries(['settings','internals'].map(n=>[n,c.createHash('sha256').update(JSON.stringify(sort(JSON.parse(fs.readFileSync('config/'+n+'.json','utf8'))))).digest('hex')]))));"
semantic = json.loads(subprocess.check_output(['node', '-e', semantic_script], cwd=ROOT))
view = read(PACKET / 'settings-view.json')
raw_bytes = body(PRIVATE / 'activated-dashboard.jsonl')
raw = [json.loads(line) for line in raw_bytes.splitlines()]
check('wire', 'raw bytes and hash match verification', len(raw_bytes) == verification['rawObservationBytes'] == window['rawBytes'] and sha(raw_bytes) == verification['rawObservationSha256'])
config_replies = [x for x in raw if x.get('type') == 'settings_result']
check('configuration', 'sixteen retained replies', len(config_replies) == window['messageCounts']['settings_result'] == 16)
selected = window['observedControls']
check('configuration', 'twenty selected controls', len(selected) == 20)
for index, reply in enumerate(config_replies):
    cfg = reply['configuration']
    check('configuration', 'reply role/revisions/hashes ' + str(index), cfg['role'] == 'bot' and all(cfg[name] == config[name]['revision'] and cfg[name + 'Hash'] == semantic[name] for name in config))
    check('configuration', 'reply retained fingerprint ' + str(index), cfg in window['settingsFingerprints'])
    check('configuration', 'reply selected descriptor set ' + str(index), set(reply['controls']) == set(selected))
    for name, field in reply['controls'].items():
        check('configuration', 'reply value and descriptor ' + str(index) + ':' + name, field == selected[name] and field['value'] == leaf(config['settings'], name) and field['editable'] is True and all(field[k] == view['fields'][name][k] for k in ('source', 'label', 'unit', 'effect', 'editable')))
check('configuration', 'revisions and disabled learned baseline', config['settings']['revision'] == 31 and config['internals']['revision'] == 18 and config['settings']['positionSizing']['learningSizing']['enabled'] is False)
check('configuration', 'observed normal/aggregate/absolute ceilings', config['settings']['positionSizing']['maxPositionSize'] == .05 and config['settings']['positionSizing']['maxTotalExposure'] == .25 and config['settings']['entryLogic']['sizing']['absoluteCapPercent'] == .075)
details['configuration'] = {'retainedReplies': len(config_replies), 'controlsPerReply': len(selected), 'valueAndDescriptorComparisons': len(config_replies) * len(selected), 'canonicalSemanticHashes': semantic, 'revision': {n: config[n]['revision'] for n in config}}

start = read(PRIVATE / 'activation-start-state.json')
end = read(PRIVATE / 'observed-state.json')
check('state', 'start and observed private byte digests', sha(body(PRIVATE / 'activation-start-state.json')) == command['stateBeforeSha256'] == receipts[0]['stateSha256'] and sha(body(PRIVATE / 'observed-state.json')) == receipts[2]['stateSha256'])
check('state', 'before and activation start same state', body(PRIVATE / 'before-state.json') == body(PRIVATE / 'activation-start-state.json'))
start_trades, end_trades = dict(start['activeTrades']), dict(end['activeTrades'])
check('state', 'exact active identity set unchanged', set(start_trades) == set(end_trades) and len(start_trades) == 1)
check('state', 'all prior completed records equal no additions', end['closedTrades'] == start['closedTrades'] and len(start['closedTrades']) == 2282)
check('state', 'entry counters unchanged', all(start[k] == end[k] for k in ('tradeCount', 'dailyTradeCount')))
immutable = ['symbol', 'direction', 'executionMode', 'brokerId', 'accountId', 'assetClass', 'timeframe', 'entryPrice', 'entryTime', 'entryOrderQuantity', 'entryOrderQuantityUnit', 'entryStrategy', 'entryInstructions', 'exitContract', 'frozenExitPolicy', 'scopeKey']
for key, trade in start_trades.items():
    check('state', 'sixteen saved ownership instruction fields', all(trade[k] == end_trades[key][k] for k in immutable))
    check('state', 'remaining quantity unit and size unchanged', all(trade[k] == end_trades[key][k] for k in ('remainingOrderQuantity', 'remainingOrderQuantityUnit', 'size', 'sizeUsd')))
    check('state', 'retained paper long quantity', trade['executionMode'] == 'paper' and trade['direction'] == 'long' and trade['symbol'] == 'BTC-USD' and trade['remainingOrderQuantity'] == 0.006730660180170272)
for label, expected in [('before', start_trades), ('observed', end_trades)]:
    check('state', label + ' positions match saved state', read(PRIVATE / (label + '-positions.json')) == expected)
check('state', 'session receipt stable and unhalted', all(r['transition'] == {'state': 'TARGET_ACTIVATED', 'freezeNewEntries': False, 'activeSession': 'crypto'} and r['pauseReason'] is None and r['symbolHaltCount'] == 0 for r in receipts))
check('state', 'saved pause and symbol halts clear', all(s['pauseReason'] is None and not s['symbolEntryHalts'] for s in (start, end)))
transition = read(PRIVATE / 'before-transition.json')
check('state', 'before transition private digest and fields', sha(body(PRIVATE / 'before-transition.json')) == receipts[0]['transitionSha256'] and all(transition[k] == v for k, v in receipts[0]['transition'].items()))
details['custody'] = {'activeTrades': len(start_trades), 'immutableFieldsPerTrade': len(immutable), 'completedRecordsCompared': len(start['closedTrades']), 'newCompletedRecords': len(end['closedTrades']) - len(start['closedTrades']), 'activeIdentityChanges': len(set(start_trades) ^ set(end_trades))}

messages = [x for x in raw if 'message' in x]
counts = Counter(x['message']['type'] for x in messages)
check('wire', 'post restart message counts independently recounted', dict(counts) == verification['postRestartMessageCounts'])
check('wire', 'complete observed window and authentication assertions', window['sessionAuthentication'] and window['completedObservationWindow'] and not window['connectionErrors'] and not window['unavailableSettingsResponses'])
for i, item in enumerate(messages):
    check('wire', 'capture timestamp ' + str(i), millis(window['startedAt']) <= millis(item['receivedAt']) <= millis(window['completedAt']) and millis(item['receivedAt']) > new['ogz-prime-v2']['startedAtMs'])
trace = [x for x in messages if x['message']['type'] == 'trace_event']
trace_counts = Counter(x['message']['event'] for x in trace)
check('native', 'raw trace counts match retained summary', dict(trace_counts) == verification['capturedTraceCounts'])
frames, influences = Counter(), Counter()
trade = next(iter(start_trades.values()))
for i, item in enumerate(trace):
    msg = item['message']; f = msg['fields']
    if msg['event'] != 'LAST_PRICE_INFLUENCE':
        continue
    frames[f['timeframe']] += 1
    influences[(f['source'], f['influence'], f['markUpdated'])] += 1
    check('native', 'timestamp and scope join ' + str(i), 0 < f['eventTime'] <= f['observedAtMs'] and new['ogz-prime-v2']['startedAtMs'] <= millis(msg['timestamp']) <= millis(item['receivedAt']) and all(f[k] == msg[k] == trade[k] for k in ('symbol', 'brokerId', 'accountId', 'assetClass', 'executionMode')) and f['timeframe'] == msg['timeframe'])
check('native', 'seven frames 190 observations each', dict(frames) == {tf: 190 for tf in ('1m', '5m', '15m', '30m', '1h', '4h', '1d')})
check('native', '1323 admitted native marks and seven rejected hydration marks', influences == Counter({('sessionRouter:crypto', 'mark_updated', True): 1323, ('boot_rest_hydration', 'mark_rejected', False): 7}))
check('native', 'restore and application counts retained observer only', window['traceEventCounts']['NATIVE_HISTORY_RESTORE'] == 7 and window['traceEventCounts']['CANDLE_HISTORY_APPLIED'] == 14)
details['native'] = {'perFrame': dict(frames), 'influences': [{'source': k[0], 'influence': k[1], 'markUpdated': k[2], 'count': v} for k, v in influences.items()], 'observerOnlyHistoryRestore': 7, 'observerOnlyHistoryApplied': 14}

equities = [x for x in messages if x['message']['type'] == 'state_update']
max_equity_error, max_mark_error, owners = 0, 0, 0
for i, item in enumerate(equities):
    msg = item['message']; state = msg['state']; positions = state['positions']
    check('equity', 'position identities and timestamp ' + str(i), {p['tradeId'] for p in positions} == set(start_trades) and len(positions) == 1 and new['ogz-prime-v2']['startedAtMs'] <= millis(msg['timestamp']) <= millis(item['receivedAt']))
    computed = 0
    for position in positions:
        saved = start_trades.get(position['tradeId'])
        if saved is None:
            continue
        owners += 1
        check('equity', 'saved ownership and financial input join ' + str(i), all(position[k] == saved[k] for k in ('symbol', 'brokerId', 'accountId', 'assetClass', 'executionMode', 'timeframe', 'scopeKey', 'sizeUsd', 'entryPrice')) and position['side'] == saved['direction'] and position['openedAt'] == saved['entryTime'] and position['strategy'] == saved['entryStrategy'] and position['ownerId'] == msg['ownerId'] and bool(msg['ownerId']))
        check('equity', 'saved quantity to notional join ' + str(i), near(position['sizeUsd'] / position['entryPrice'], saved['remainingOrderQuantity']))
        mark = saved['remainingOrderQuantity'] * (position['currentPrice'] - saved['entryPrice']) * (-1 if saved['direction'] == 'short' else 1)
        computed += mark
        max_mark_error = max(max_mark_error, abs(mark - position['unrealizedPnL']))
        check('equity', 'independent quantity times price marked pnl ' + str(i), near(mark, position['unrealizedPnL']))
    expected = start['initialBalance'] + start['realizedPnL'] + computed
    max_equity_error = max(max_equity_error, abs(expected - state['equity']))
    check('equity', 'saved baseline realized and marked equity ' + str(i), state['initialBalance'] == start['initialBalance'] == 10000 and state['realizedPnL'] == start['realizedPnL'] and near(state['unrealizedPnL'], computed) and near(state['equity'], expected) and near(state['totalPnL'], start['realizedPnL'] + computed))
    check('equity', 'envelope and detailed fields ' + str(i), all(msg[k] == state[k] for k in ('initialBalance', 'realizedPnL', 'unrealizedPnL', 'equity', 'totalPnL', 'positions', 'scopedPositionCount')))
    retained = natural['equityObservations'][i]
    check('equity', 'sanitized natural projection ' + str(i), retained['receivedAt'] == item['receivedAt'] and all(retained[k] == state[k] for k in ('initialBalance', 'realizedPnL', 'unrealizedPnL', 'equity')) and retained['integrityStatus'] == state['equityIntegrity']['status'] and retained['strategyOwners'] == [p['strategy'] for p in positions])
check('equity', 'nine equity and mandatory owner joins', len(equities) == owners == len(natural['equityObservations']) == 9)
details['equity'] = {'frames': len(equities), 'mandatorySavedTradeJoins': owners, 'maximumAbsoluteEquityDifference': max_equity_error, 'maximumAbsoluteMarkedPnlDifference': max_mark_error}

signals = [x for x in messages if x['message']['type'] == 'signal_analysis']
candidate_counts, confirmation_checks = [], 0
for i, item in enumerate(signals):
    msg = item['message']; signal = msg['signal']; filtered = signal['filteredResults']; projected = natural['signalMessages'][i]
    candidate_counts.append(len(filtered))
    check('decisions', 'hold and sanitized signal join ' + str(i), signal['direction'] == 'hold' and signal['confidence'] == 0 and msg['modules']['orchestrator']['winner'] is None and projected['receivedAt'] == item['receivedAt'] and projected['direction'] == signal['direction'] and projected['reasons'] == signal['reasons'] and len(projected['filteredCandidates']) == len(filtered))
    for j, candidate in enumerate(filtered):
        tag = str(i) + ':' + str(j); attribution = candidate['decisionAttribution']; confirmation = candidate['entryConfirmation']; score = attribution['selectionScore']
        check('decisions', 'retained original final ranking ' + tag, attribution['strategyName'] == candidate['name'] and score['initial'] == attribution['baseConfidence'] and score['final'] == attribution['finalConfidence'] == candidate['confidence'] and score['scale'] == 'nonnegative_selector')
        policy = config['settings']['strategies'][candidate['name']]['entryConfirmation']
        check('decisions', 'confirmation source policy and counts ' + tag, confirmation['policy'] == policy and attribution['entryConfirmation'] == confirmation and confirmation['confirmedCount'] == sum(c['status'] == 'confirmed' for c in confirmation['checks']) and confirmation['unavailableCount'] == sum(c['status'] == 'unavailable' for c in confirmation['checks']) and [c['timeframe'] for c in confirmation['checks']] == policy['timeframes'])
        for c in confirmation['checks']:
            confirmation_checks += 1
            values = c['values']; aligned = values['smaFast'] > values['smaSlow'] if candidate['direction'] == 'buy' else values['smaFast'] < values['smaSlow']
            check('decisions', 'higher frame comparison and no future candle ' + tag + ':' + c['timeframe'], (c['status'] == 'confirmed') == aligned and c['candleEndTime'] <= confirmation['decisionCandleEndTime'] <= millis(msg['timestamp']))
        contributions = {c['name']: c for c in attribution['contributors']}
        gate = contributions['atr_pre_entry_filter']; confirm = contributions['strategy_entry_confirmation']
        check('decisions', 'ATR refusal matches recorded values and configured global threshold ' + tag, candidate['rejected'] and candidate['rejectedBy'] == 'atr_pre_entry_filter' and gate['passed'] is False and 0 < gate['atrPercent'] < gate['threshold'] == config['settings']['filters']['atrMinPercent'] and gate['thresholdSource'] == 'global' and config['settings']['filters']['atrEnabled'] is True)
        check('decisions', 'zero bonus leaves ranking unchanged ' + tag, confirm['amount'] == policy['scoreBonusPerConfirmation'] * confirmation['confirmedCount'] == 0 and confirm['previousSelectionScore'] == score['initial'] and confirm['nextSelectionScore'] == score['final'] == score['initial'])
        retained = projected['filteredCandidates'][j]
        projected_checks = [{key: c[key] for key in ('timeframe', 'check', 'status', 'candleEndTime')} for c in confirmation['checks']]
        check('decisions', 'sanitized candidate projection ' + tag, retained['strategy'] == candidate['name'] and retained['baseConfidence'] == attribution['baseConfidence'] and retained['finalConfidence'] == attribution['finalConfidence'] and retained['rejectedBy'] == candidate['rejectedBy'] and retained['rejectReason'] == candidate['rejectReason'] and retained['confirmedFrames'] == confirmation['confirmedCount'] and retained['unavailableFrames'] == confirmation['unavailableCount'] and retained['confirmationChecks'] == projected_checks)
check('decisions', 'five signals nine candidates no retained order plan or trade', candidate_counts == [2, 1, 2, 3, 1] and len(signals) == 5 and trace_counts.get('ORDER_PLAN', 0) == window['traceEventCounts'].get('ORDER_PLAN', 0) == counts.get('trade', 0) == 0)
details['decisions'] = {'signals': len(signals), 'filteredCandidatesPerMessage': candidate_counts, 'higherFrameChecks': confirmation_checks, 'orderPlans': trace_counts.get('ORDER_PLAN', 0)}

offsets = [read(PRIVATE / (label + '-log-offsets.json')) for label in ('before', 'after', 'observed')]
log_rows = read(PACKET / 'log-window.json')
first = read(PACKET / 'log-window-first-attempt.json')
for row in log_rows:
    name, stream = row['process'], row['stream']; sample = [o[name][stream] for o in offsets]
    if name == 'ogz-prime-v2' and stream == 'pm_err_log_path':
        sizes = [x['size'] for x in sample]
        initial_row = next(x for x in first if x['process'] == name and x['stream'] == stream)
        check('logs', 'same inode growth then shrink exact samples', sizes == [1417316, 1417391, 1413295] and len({x['inode'] for x in sample}) == 1)
        check('logs', 'final first attempt already unattributed', initial_row['originalOffsetContinuous'] is False and initial_row['observationAnchor'] == 'unattributed_after_rotation')
        excluded = body(PRIVATE / 'unattributed-bot-stderr.log')
        check('logs', 'unattributed retained bytes digest and historical date', sha(excluded) == initial_row['sha256'] and len(excluded) == initial_row['bytes'] and b'2026-12-17' in excluded)
        check('logs', 'stderr excluded from corrected counts', row['originalOffsetContinuous'] is False and row['markerCounts'] is None and row['bytes'] == 0)
        details['stderrFinding'] = {'sampledSizes': sizes, 'observedIncrease': sizes[1] - sizes[0], 'observedDecrease': sizes[2] - sizes[1], 'laterRegrowthEstablished': False, 'firstAttemptAlreadyUnattributed': True, 'correctedStreamExcluded': True}
        continue
    log = body(PRIVATE / (name + '-' + stream + '-window.log')); text = log.decode(errors='replace')
    counted = {pattern: len(re.findall(pattern, text, flags=re.I)) for pattern in row['markerCounts']}
    check('logs', name + ':' + stream + ' retained bytes and counters', len(log) == row['bytes'] and sha(log) == row['sha256'] and counted == row['markerCounts'])
    check('logs', name + ':' + stream + ' nonshrinking sampled inode', len({x['inode'] for x in sample}) == 1 and all(a['size'] <= b['size'] for a, b in zip(sample, sample[1:])) and row['originalOffsetContinuous'])
    check('logs', name + ':' + stream + ' no fatal markers', all(counted[p] == 0 for p in ('uncaughtException', 'unhandledRejection', 'FATAL', 'ConfigLoader.*ERROR')))
    if name == 'ogz-prime-v2' and stream == 'pm_out_log_path':
        check('logs', 'generic stdout tokens only module and milliseconds', counted['error'] == len(re.findall('ErrorHandler', text)) == 1 and counted['429'] == len(re.findall(r'\d{2}:\d{2}:\d{2}\.429', text)) == 1)

inventory = read(PACKET / 'inventory-summary.json')
csv_path = ROOT / 'ogz-meta/inbox/codex/2026-12-10/provisional-values-register/current-numeric-inventory.csv'
csv_bytes = body(csv_path); rows = list(csv.DictReader(io.StringIO(csv_bytes.decode())))
check('inventory', 'retained inventory digest', sha(csv_bytes) == inventory['inventorySha256'])
check('inventory', 'descriptor count and source identity', len(view['fields']) == view['fieldCount'] == 1559 and all(sha(body(ROOT / p)) == h for p, h in view['sources'].items()))
expected_numeric = {}


def numeric_walk(value, parts, provisional):
    if isinstance(value, dict):
        for key, child in value.items():
            yield from numeric_walk(child, parts + [key], provisional or value.get('calibration') == 'provisional')
    elif isinstance(value, list):
        for index, child in enumerate(value):
            yield from numeric_walk(child, parts + [str(index)], provisional)
    elif isinstance(value, (int, float)) and not isinstance(value, bool):
        yield '.'.join(parts), (value, provisional)


for name, doc in config.items():
    expected_numeric.update({('config/' + name + '.json', path): pair for path, pair in numeric_walk(doc, [], False)})
check('inventory', 'exact numeric path set and counts', set(expected_numeric) == {(r['owner_file'], r['owner_path']) for r in rows} and len(rows) == len(expected_numeric) == 3276)
for row in rows:
    value, provisional = expected_numeric[(row['owner_file'], row['owner_path'])]
    check('inventory', 'value and provisional metadata ' + row['owner_file'] + ':' + row['owner_path'], json.loads(row['working_value']) == json.loads(row['committed_value']) == value and row['working_differs'] == 'False' and (row['value_status'] == 'explicit_provisional') == provisional)
check('inventory', 'provisional and file counts', sum(p for _, p in expected_numeric.values()) == inventory['explicitProvisionalRows'] == 104 and dict(Counter(r['owner_file'] for r in rows)) == inventory['rowsByFile'])
details['inventory'] = {'numericPaths': len(rows), 'explicitProvisionalNumericLeaves': sum(p for _, p in expected_numeric.values()), 'descriptors': len(view['fields']), 'committedWorkingValueDifferences': sum(r['working_differs'] != 'False' for r in rows)}

archive_receipt = read(PACKET / 'supporting-evidence-manifest.json')
archive_bytes = body(PACKET / 'supporting-evidence.zip')
check('custody', 'compact archive bytes and digest', len(archive_bytes) == archive_receipt['bytes'] and sha(archive_bytes) == archive_receipt['sha256'])
with zipfile.ZipFile(io.BytesIO(archive_bytes)) as archive:
    check('custody', 'exact ten supporting members', set(archive.namelist()) == set(archive_receipt['members']) and len(archive.namelist()) == 10)
    for name, member in archive_receipt['members'].items():
        data = archive.read(name)
        check('custody', name + ' archive digest and inspected bytes', len(data) == member['bytes'] and sha(data) == member['sha256'] and data == body(PACKET / name))

# Record the reviewed helper bytes without executing their production/runtime calls.
for relative in ['fixtures/activate.py', 'fixtures/capture-runtime.py', 'fixtures/observe-dashboard.cjs', 'fixtures/verify-runtime.py', 'fixtures/capture-log-window.py', 'fixtures/settings-view.cjs', 'fixtures/config-hashes.cjs', 'build-inventory.py', 'README.md', 'log-attribution-limit.json']:
    body(PACKET / relative)
details['initialReportSha256'] = sha(body(HERE / 'initial-README.md'))
details['currentReportSha256'] = sha(body(PACKET / 'README.md'))
details['limits'] = [
    'No new runtime action, production import, broker call, authentication request or process observation was performed.',
    'Four process PID/start/restart counters are retained. Canonical environment and process path checks were asserted by the inspected capture helper; raw /proc environment and PM2 JSON are not retained for independent replay.',
    'Authentication completion and seven history restore/fourteen history application counts are observer-level receipts; the selected raw JSONL omits their individual messages.',
    'The sixteen settings records preserve parsed configuration and selected descriptors, not full wire envelopes, request IDs or per-reply timestamps.',
    'Observed transition fields/digest are retained assertions; only the before transition file is retained. Credential equality compares recorded hashes and never reads a credential file.',
    'No complete startup stderr, blanket zero-error claim, every conditional behavior, browser Save/rendering, new outcome, profitability or live broker fill is established.',
]
print(json.dumps({'kind': 'independent_retained_evidence_review', 'sourceCommit': PIN, 'checksByGroup': dict(checks), 'checkCount': sum(checks.values()), 'failureCount': len(failures), 'failures': failures, 'details': details, 'inputSha256': dict(sorted(inputs.items()))}, indent=2))
raise SystemExit(1 if failures else 0)
