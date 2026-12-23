"""Reconcile authorized runtime receipts; no trading modules are imported."""
from pathlib import Path
from collections import Counter
import datetime
import hashlib
import json
import math

root = Path('/opt/ogzprime/OGZPMLV2')
packet = Path(__file__).resolve().parents[1]
private = packet / 'private'
read = lambda path: json.loads(path.read_text())
instant = lambda value: datetime.datetime.fromisoformat(value.replace('Z', '+00:00'))
before, after, observed = [read(packet / ('runtime-' + name + '.json'))
                           for name in ('before', 'after', 'observed')]
command = read(packet / 'activation-command.json')
window = read(packet / 'activated-dashboard-observation.json')
assert command['exitCode'] == 0
assert window['sessionAuthentication'] and window['completedObservationWindow']
assert window['settingsVerified'] and not window['connectionErrors']
assert before['configHashes'] == after['configHashes'] == observed['configHashes']
assert before['credentialFileSha256'] == after['credentialFileSha256'] == observed['credentialFileSha256']
sources = [read(private / (name + '-source.json')) for name in ('before', 'after', 'observed')]
assert sources[0] == sources[1] == sources[2]
previous = read(root / 'ogz-meta/inbox/codex/2026-12-22/price-time-contract/private/observed-source.json')
changed = sorted(name for name, value in sources[2].items() if previous[name] != value)
assert changed == ['core/StateManager.js', 'core/StrategyOrchestrator.js']
old, new, final = [{p['name']: p for p in receipt['processes']} for receipt in (before, after, observed)]
for name in old:
    assert new[name]['pid'] == final[name]['pid']
    assert new[name]['restartCount'] == final[name]['restartCount']
    assert (old[name]['pid'] != new[name]['pid']) == (name == 'ogz-prime-v2')
    assert new[name]['restartCount'] - old[name]['restartCount'] == (1 if name == 'ogz-prime-v2' else 0)

start_state = read(private / 'activation-start-state.json')
end_state = read(private / 'observed-state.json')
start_trades, end_trades = dict(start_state['activeTrades']), dict(end_state['activeTrades'])
fields = ['symbol', 'direction', 'executionMode', 'brokerId', 'accountId', 'assetClass',
          'timeframe', 'entryPrice', 'entryTime', 'entryOrderQuantity', 'entryOrderQuantityUnit',
          'remainingOrderQuantity', 'remainingOrderQuantityUnit', 'entryStrategy',
          'entryInstructions', 'exitContract', 'frozenExitPolicy', 'scopeKey']
custody = []
new_closed = end_state['closedTrades'][len(start_state['closedTrades']):]
assert end_state['closedTrades'][:len(start_state['closedTrades'])] == start_state['closedTrades']
for key, trade in start_trades.items():
    if key in end_trades:
        for field in fields:
            assert field in trade and field in end_trades[key], field
            assert trade[field] == end_trades[key][field], (key, field)
        custody.append({'symbol': trade['symbol'], 'status': 'preserved', 'verifiedFields': len(fields)})
    else:
        closes = [record for record in new_closed if record['tradeId'] == key]
        assert closes and all(record['executionMode'] == 'paper' for record in closes), key
        custody.append({'symbol': trade['symbol'], 'status': 'naturally_closed', 'closeRecords': len(closes)})
assert start_state['symbolEntryHalts'] == end_state['symbolEntryHalts']

counts, sources_seen, frames_seen = Counter(), Counter(), Counter()
state_checks, mark_checks, rejected_marks, unavailable_states = [], 0, 0, 0
owner_checks = []
price_packets, market_only_price_packets = 0, 0
latest_admitted = dict(start_state['lastPriceTimes'])
older_rest_marks = 0
known_trades = {**start_trades, **end_trades}
start = datetime.datetime.fromtimestamp(new['ogz-prime-v2']['startedAtMs'] / 1000, datetime.timezone.utc)
raw = private / 'activated-dashboard.jsonl'
for line in raw.read_text().splitlines():
    item = json.loads(line)
    if 'message' not in item or instant(item['receivedAt']) < start:
        continue
    msg = item['message']; counts[msg['type']] += 1
    if msg['type'] == 'trace_event' and msg['event'] == 'LAST_PRICE_INFLUENCE':
        data = msg['fields']
        assert isinstance(data['observedAtMs'], (int, float)) and data['observedAtMs'] > 0
        assert isinstance(data['eventTime'], (int, float))
        assert 0 < data['eventTime'] <= data['observedAtMs'], data
        sources_seen[data['source']] += 1
        frames_seen[data['timeframe']] += 1
        if data['markUpdated']:
            latest_admitted[data['symbol']] = data['eventTime']
            mark_checks += 1
        else:
            rejected_marks += 1
            if data['source'] == 'boot_rest_hydration':
                assert data['eventTime'] < latest_admitted[data['symbol']]
                older_rest_marks += 1
    elif msg['type'] == 'state_update':
        state = msg['state']
        if state['equity'] is None:
            assert state['equityIntegrity']['status'] == 'untrusted'
            unavailable_states += 1
            continue
        unrealized = 0
        for position in state['positions']:
            trade = known_trades[position['tradeId']]
            assert position['strategy'] == trade['entryStrategy']
            assert position['strategy']
            owner_checks.append({'receivedAt': item['receivedAt'], 'symbol': position['symbol'], 'strategy': position['strategy'], 'savedOwnerMatches': True})
            sign = 1 if trade['direction'] == 'long' else -1
            pnl = sign * trade['remainingOrderQuantity'] * (position['currentPrice'] - trade['entryPrice'])
            assert math.isclose(pnl, position['unrealizedPnL'], rel_tol=0, abs_tol=1e-8)
            unrealized += pnl
        expected = state['initialBalance'] + state['realizedPnL'] + unrealized
        assert math.isclose(expected, state['equity'], rel_tol=0, abs_tol=1e-8)
        assert math.isclose(unrealized, state['unrealizedPnL'], rel_tol=0, abs_tol=1e-8)
        assert msg['equity'] == state['equity']
        state_checks.append({'receivedAt': item['receivedAt'], 'positions': len(state['positions']),
                             'equityDifference': state['equity'] - expected})
    elif msg['type'] == 'price':
        valuation_keys = ('equity', 'totalPnL', 'equityIntegrity')
        if not any(key in msg or key in msg['data'] for key in valuation_keys):
            market_only_price_packets += 1
            continue
        for key in ('equity', 'totalPnL', 'equityIntegrity'):
            assert msg[key] == msg['data'][key], key
        if msg['equity'] is not None:
            assert math.isclose(msg['equity'] - start_state['initialBalance'], msg['totalPnL'], rel_tol=0, abs_tol=1e-8)
        price_packets += 1
assert mark_checks and state_checks and price_packets and owner_checks
assert sources_seen['sessionRouter:crypto'] + sources_seen['sessionRouter:stocks'] > 0
receipt = {'verifiedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
           'sourceCommit': command['sourceCommit'], 'onlyBotRestarted': True,
           'noFurtherRestartDuringObservation': True, 'canonicalConfigAndCredentialsUnchanged': True,
           'productionSourceFilesMatched': len(sources[2]), 'changedSincePriorActivation': changed,
           'positionCustody': custody, 'preservedPositionFields': fields,
           'priorClosedRecordsPreserved': len(start_state['closedTrades']),
           'newClosedRecords': len(new_closed), 'existingSymbolHaltsPreserved': len(start_state['symbolEntryHalts']),
           'admittedPriceClocksVerified': mark_checks, 'unchangedOrRejectedMarks': rejected_marks,
           'olderRestMarksDidNotRewindNativePrice': older_rest_marks,
           'priceObservationSources': dict(sources_seen), 'observedTimeframes': dict(frames_seen),
           'canonicalOwnerFramesVerified': len(owner_checks), 'ownerChecks': owner_checks,
           'stateFramesReconciled': len(state_checks), 'stateChecks': state_checks,
           'unavailableStateFrames': unavailable_states, 'priceValuationPacketsChecked': price_packets,
           'marketOnlyPricePackets': market_only_price_packets,
           'postRestartMessageCounts': dict(counts),
           'rawObservationBytes': raw.stat().st_size,
           'rawObservationSha256': hashlib.sha256(raw.read_bytes()).hexdigest(),
           'limits': ['No malformed timestamp or forced trade injected into runtime.',
                      'MarketRegime remains disabled by the existing operator profile; its enabled-path proof is isolated.',
                      'Correct ownership reached authenticated dashboard packets; the current row template does not render its strategy label.',
                      'Authenticated dashboard transport observed; no browser-rendering claim.',
                      'Inherited working source remains qualified by its recorded manifest.']}
(packet / 'runtime-verification.json').write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps({key: value for key, value in receipt.items() if key != 'stateChecks'}, indent=2))
