"""Reconcile read-only runtime receipts; imports no trading modules."""
from pathlib import Path
from collections import Counter
import datetime
import hashlib
import json
import math

root = Path('/opt/ogzprime/OGZPMLV2')
packet = Path(__file__).resolve().parent.parent
private = packet / 'private'


def read(path):
    return json.loads(path.read_text())


def digest(body):
    return hashlib.sha256(body).hexdigest()


def instant(value):
    return datetime.datetime.fromisoformat(value.replace('Z', '+00:00'))


before, after, observed = [read(packet / ('runtime-' + label + '.json'))
                           for label in ('before', 'after', 'observed')]
command = read(packet / 'activation-command.json')
window = read(packet / 'activation-dashboard-observation.json')
assert window['sessionAuthentication'] and window['completedObservationWindow']
assert window['settingsVerified'] and not window['connectionErrors']
assert command['exitCode'] == 0
assert before['configHashes'] == after['configHashes'] == observed['configHashes']
assert before['credentialFileSha256'] == after['credentialFileSha256'] == observed['credentialFileSha256']
source = [read(private / (label + '-source.json')) for label in ('before', 'after', 'observed')]
assert source[0] == source[1] == source[2]
old = {x['name']: x for x in before['processes']}
new = {x['name']: x for x in after['processes']}
last = {x['name']: x for x in observed['processes']}
for name in old:
    assert new[name]['pid'] == last[name]['pid']
    assert new[name]['restartCount'] == last[name]['restartCount']
    assert (old[name]['pid'] != new[name]['pid']) == (name == 'ogz-prime-v2')

start_state = read(private / 'activation-start-state.json')
end_state = read(root / 'data/state-paper.json')
start_trades, end_trades = dict(start_state['activeTrades']), dict(end_state['activeTrades'])
assert set(start_trades) == set(end_trades)
fields = ['symbol', 'direction', 'executionMode', 'brokerId', 'accountId', 'assetClass',
          'timeframe', 'entryPrice', 'entryTime', 'entryOrderQuantity', 'entryOrderQuantityUnit',
          'remainingOrderQuantity', 'remainingOrderQuantityUnit', 'entryStrategy',
          'entryInstructions', 'exitContract', 'frozenExitPolicy', 'scopeKey']
for key, trade in start_trades.items():
    for field in fields:
        assert field in trade and field in end_trades[key], field
        assert trade[field] == end_trades[key][field], field
assert start_state['symbolEntryHalts'] == end_state['symbolEntryHalts']

counts, statuses = Counter(), Counter()
state_checks, price_checks, state_nulls = [], 0, 0
start = instant(command['completedAt'])
raw = private / 'activation-dashboard.jsonl'
for line in raw.read_text().splitlines():
    item = json.loads(line)
    if 'message' not in item or instant(item['receivedAt']) <= start:
        continue
    msg = item['message']
    counts[msg['type']] += 1
    if msg['type'] == 'state_update':
        state = msg['state']
        statuses[state['pnlStatus']] += 1
        if state['equity'] is None:
            state_nulls += 1
            assert state['equityIntegrity']['status'] == 'untrusted'
            continue
        expected_unrealized = 0
        for position in state['positions']:
            trade = start_trades[position['tradeId']]
            sign = 1 if trade['direction'] == 'long' else -1
            pnl = sign * trade['remainingOrderQuantity'] * (position['currentPrice'] - trade['entryPrice'])
            assert math.isclose(pnl, position['unrealizedPnL'], rel_tol=0, abs_tol=1e-8)
            expected_unrealized += pnl
        expected = state['initialBalance'] + state['realizedPnL'] + expected_unrealized
        assert math.isclose(expected, state['equity'], rel_tol=0, abs_tol=1e-8)
        assert math.isclose(expected_unrealized, state['unrealizedPnL'], rel_tol=0, abs_tol=1e-8)
        assert msg['equity'] == state['equity']
        state_checks.append({'receivedAt': item['receivedAt'], 'positionCount': len(state['positions']),
                             'equityDifference': state['equity'] - expected,
                             'unrealizedDifference': state['unrealizedPnL'] - expected_unrealized})
    elif msg['type'] == 'price' and 'equity' in msg.get('data', {}):
        for key in ('equity', 'totalPnL', 'pnlStatus', 'pnlMissingPriceSymbols', 'equityIntegrity'):
            assert key in msg and msg[key] == msg['data'][key], key
        if msg['equity'] is not None:
            assert math.isclose(msg['equity'] - start_state['initialBalance'], msg['totalPnL'], rel_tol=0, abs_tol=1e-8)
        else:
            assert msg['totalPnL'] is None
        price_checks += 1
assert state_checks and price_checks
previous = read(root / 'ogz-meta/inbox/codex/2026-12-19/liquidity-entry-custody/private/observed-source.json')
changed = sorted(path for path, value in source[2].items() if previous[path] != value)
assert changed == sorted(read(packet / 'review-source-v2.json')['paths'])
receipt = {'verifiedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
           'sourceCommit': command['sourceCommit'], 'onlyBotRestarted': True,
           'noFurtherRestartDuringObservation': True, 'canonicalConfigAndCredentialsUnchanged': True,
           'productionSourceFilesMatched': len(source[2]), 'changedSincePriorActivation': changed,
           'savedPositionsPreserved': len(start_trades), 'preservedPositionFields': fields,
           'existingSymbolHaltsPreserved': len(start_state['symbolEntryHalts']),
           'stateFramesReconciled': len(state_checks), 'unavailableStateFramesObserved': state_nulls,
           'stateChecks': state_checks, 'priceValuationPacketsChecked': price_checks,
           'postRestartMessageCounts': dict(counts), 'pricingStatusCounts': dict(statuses),
           'rawObservationBytes': raw.stat().st_size, 'rawObservationSha256': digest(raw.read_bytes()),
           'limits': ['No forced runtime missing-price fault or forced trade.',
                      'Authenticated transport and served panel bytes; no real browser rendering.',
                      'Existing future-mark eligibility defect is not repaired.',
                      'Inherited working source remains qualified by the recorded manifest.']}
(packet / 'runtime-verification.json').write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps({k: v for k, v in receipt.items() if k != 'stateChecks'}, indent=2))
