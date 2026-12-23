"""Read retained activation evidence only; imports no trading modules."""
from pathlib import Path
from collections import Counter
import datetime
import hashlib
import json
import math
import subprocess

root = Path('/opt/ogzprime/OGZPMLV2')
packet = Path(__file__).resolve().parents[1]
private = packet / 'private'
read = lambda p: json.loads(p.read_text())
before, after, observed = [read(packet / f'runtime-{label}.json')
                           for label in ('before', 'after', 'observed')]
command = read(packet / 'activation-command.json')
window = read(packet / 'activated-dashboard-observation.json')
assert command['exitCode'] == 0
assert window['sessionAuthentication'] and window['completedObservationWindow']
assert window['settingsVerified'] and not window['settingsMismatches']
assert not window['connectionErrors']
assert before['configHashes'] == after['configHashes'] == observed['configHashes']
assert before['credentialFileSha256'] == after['credentialFileSha256'] == observed['credentialFileSha256']
sources = [read(private / f'{label}-source.json') for label in ('before', 'after', 'observed')]
assert sources[0] == sources[1] == sources[2]
old, new, final = [{p['name']: p for p in receipt['processes']}
                   for receipt in (before, after, observed)]
for name in old:
    assert old[name]['pid'] != new[name]['pid'], name
    assert new[name]['pid'] == final[name]['pid'], name
    assert new[name]['restartCount'] == final[name]['restartCount'], name
    assert new[name]['restartCount'] - old[name]['restartCount'] == 1, name

config = {name: read(root / f'config/{name}.json') for name in ('settings', 'internals')}
canonical_hashes = json.loads(subprocess.check_output(['node', str(packet / 'fixtures/config-hashes.cjs')], cwd=root))
for receipt in window['settingsFingerprints']:
    assert receipt['role'] == 'bot'
    for name in config:
        assert receipt[name] == config[name]['revision']
        assert receipt[name + 'Hash'] == canonical_hashes[name], name

start_state = read(private / 'activation-start-state.json')
end_state = read(private / 'observed-state.json')
start_trades, end_trades = dict(start_state['activeTrades']), dict(end_state['activeTrades'])
closed_start = start_state['closedTrades']
assert end_state['closedTrades'][:len(closed_start)] == closed_start
new_closed = end_state['closedTrades'][len(closed_start):]
fields = ['symbol', 'direction', 'executionMode', 'brokerId', 'accountId', 'assetClass',
          'timeframe', 'entryPrice', 'entryTime', 'entryOrderQuantity', 'entryOrderQuantityUnit',
          'entryStrategy', 'entryInstructions', 'exitContract', 'frozenExitPolicy', 'scopeKey']
custody = []
for key, trade in start_trades.items():
    if key in end_trades:
        for field in fields:
            assert field in trade and field in end_trades[key], field
            assert trade[field] == end_trades[key][field], (key, field)
        custody.append({'symbol': trade['symbol'], 'status': 'preserved', 'verifiedFields': len(fields),
                        'remainingQuantityBefore': trade['remainingOrderQuantity'],
                        'remainingQuantityAfter': end_trades[key]['remainingOrderQuantity']})
    else:
        closed = [x for x in new_closed if x['tradeId'] == key]
        assert closed and all(x['executionMode'] == 'paper' for x in closed), key
        custody.append({'symbol': trade['symbol'], 'status': 'naturally_closed', 'closeRecords': len(closed)})

counts, trace_counts, frames = Counter(), Counter(), Counter()
equity_checks, owner_checks, filtered, plans = [], [], [], []
marks, missing_equity = 0, 0
known = {**start_trades, **end_trades}
for trade in new_closed:
    known.setdefault(trade['tradeId'], trade)
start_ms = new['ogz-prime-v2']['startedAtMs']
raw = private / 'activated-dashboard.jsonl'
for line in raw.open():
    item = json.loads(line)
    msg = item.get('message')
    if msg is None:
        continue
    at = datetime.datetime.fromisoformat(item['receivedAt'].replace('Z', '+00:00')).timestamp() * 1000
    if at < start_ms:
        continue
    counts[msg['type']] += 1
    if msg['type'] == 'trace_event':
        trace_counts[msg['event']] += 1
        data = msg.get('fields', {})
        if msg['event'] == 'LAST_PRICE_INFLUENCE':
            assert 0 < data['eventTime'] <= data['observedAtMs']
            frames[data['timeframe']] += 1
            marks += int(data['markUpdated'])
        elif msg['event'] == 'ORDER_PLAN':
            plans.append(data)
    elif msg['type'] == 'signal_analysis':
        filtered.append(msg)
    elif msg['type'] == 'state_update':
        state = msg['state']
        if state['equity'] is None:
            assert state['equityIntegrity']['status'] == 'untrusted'
            missing_equity += 1
            continue
        unrealized = sum(position['unrealizedPnL'] for position in state['positions'])
        expected = state['initialBalance'] + state['realizedPnL'] + unrealized
        assert math.isclose(state['equity'], expected, abs_tol=1e-8, rel_tol=0)
        assert math.isclose(state['unrealizedPnL'], unrealized, abs_tol=1e-8, rel_tol=0)
        assert msg['equity'] == state['equity']
        equity_checks.append({'at': item['receivedAt'], 'positions': len(state['positions']),
                              'equityDifference': state['equity'] - expected})
        for position in state['positions']:
            trade = known.get(position['tradeId'])
            if trade is not None:
                assert position['strategy'] == trade['entryStrategy']
                owner_checks.append({'symbol': position['symbol'], 'strategy': position['strategy']})
assert marks and equity_checks
receipt = {'verifiedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
           'sourceCommit': command['sourceCommit'], 'allFourProcessesRestartedOnce': True,
           'noFurtherRestartDuringObservation': True, 'sourceFilesUnchangedDuringObservation': len(sources[2]),
           'configAndCredentialFilesUnchangedDuringActivation': True,
           'authenticatedBotConfigurationMatchesBothCanonicalFiles': True,
           'configurationReceipts': window['settingsFingerprints'], 'controls': window['observedControls'],
           'positionCustody': custody, 'priorClosedRecordsPreserved': len(closed_start),
           'newClosedRecords': len(new_closed), 'symbolHaltCountBefore': len(start_state['symbolEntryHalts']),
           'symbolHaltCountAfter': len(end_state['symbolEntryHalts']),
           'admittedNativeMarks': marks, 'timeframeObservations': dict(frames),
           'equityFramesChecked': len(equity_checks), 'unavailableEquityFrames': missing_equity,
           'ownerFramesCompared': len(owner_checks), 'naturalSignalMessages': len(filtered),
           'naturalOrderPlans': len(plans), 'postRestartMessageCounts': dict(counts),
           'capturedTraceCounts': dict(trace_counts),
           'rawObservationBytes': raw.stat().st_size,
           'rawObservationSha256': hashlib.sha256(raw.read_bytes()).hexdigest(),
           'limits': ['Authenticated bot settings receipt is direct runtime evidence; other roles have source, launch-environment and fresh-process evidence, not exported in-memory snapshots.',
                      'No forced trade, broker outage or malformed input was injected into production.',
                      'No browser rendering or settings Save was exercised in this observation.',
                      'The nine isolated cache contrasts remain separate from naturally occurring startup history.',
                      'Known inherited working differences remain qualified by the source manifest.']}
(packet / 'runtime-verification.json').write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps(receipt, indent=2))
