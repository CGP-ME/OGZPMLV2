"""Join one naturally completed paper trade and its successor; no trading imports."""
from pathlib import Path
import datetime
import hashlib
import json
import math

root = Path('/opt/ogzprime/OGZPMLV2')
packet = Path(__file__).resolve().parents[1]
private = packet / 'private'
before = json.loads((private / 'observed-state.json').read_text())
after = json.loads((private / 'delivery-state.json').read_text())
rows = json.loads((private / 'natural-followup-ledger.json').read_text())
assert after['closedTrades'][:-1] == before['closedTrades']
closed = after['closedTrades'][-1]
prior = dict(before['activeTrades'])[closed['tradeId']]
assert len(after['activeTrades']) == 1
new_id, trade = after['activeTrades'][0]
assert new_id != closed['tradeId']
exit_row = next(row for row in rows if row['event'] == 'EXIT' and row['orderId'] == closed['tradeId'])
entry_row = next(row for row in rows if row['event'] == 'ENTRY' and row['orderId'] == new_id)
assert closed['closedAt'] < trade['entryTime'] <= entry_row['timestamp']
assert exit_row['partialExit'] is False and exit_row['remainingSize'] == 0
assert closed['outcomeStatus'] == 'complete' and closed['executionMode'] == 'paper'
assert trade['executionMode'] == entry_row['executionMode'] == 'paper'

def close(a, b):
    assert math.isclose(a, b, rel_tol=1e-10, abs_tol=1e-8), (a, b)

net = closed['netPnlDollars']
close(net, (closed['exitPrice'] - closed['entryPrice']) * prior['remainingOrderQuantity']
      - closed['entryFeeDollars'] - closed['exitFeeDollars'])
close(exit_row['netPnl'], net)
close(after['realizedPnL'] - before['realizedPnL'], net)
bank_bytes = (root / 'data/unified-patterns.paper.crypto.json').read_bytes()
bank = json.loads(bank_bytes)
outcomes = []

def visit(value):
    if isinstance(value, dict):
        if value.get('tradeId') == closed['tradeId']:
            outcomes.append(value)
        for item in value.values():
            visit(item)
    elif isinstance(value, list):
        for item in value:
            visit(item)

visit(bank)
assert len(outcomes) == 1
outcome = outcomes[0]
assert outcome['outcomeStatus'] == 'complete'
assert outcome['strategy'] == closed['strategy'] == prior['entryStrategy']
assert outcome['direction'] == closed['direction'] == 'long'
close(outcome['netPnlDollars'], net)
assert closed['learningOutcomeEligibility']['status'] == 'eligible'

replays = list((root / 'data/journal').rglob(new_id + '.entry.json'))
assert len(replays) == 1
replay_bytes = replays[0].read_bytes()
replay = json.loads(replay_bytes)['entry']
assert trade['entryStrategy'] == entry_row['strategy'] == replay['entryStrategy']
assert trade['entryInstructions'] == entry_row['entryInstructions'] == replay['entryInstructions']
sizing = trade['decisionLedger']['positionSizing']
assert sizing == entry_row['positionSizing'] == replay['positionSizing']
assert trade['exitContract'] == entry_row['exitContract'] == replay['exitContract']
settings = json.loads((root / 'config/settings.json').read_text())
curve = settings['positionSizing']['confidenceSizing']
expected_multiplier = min(curve['maxMultiplier'], max(curve['minMultiplier'],
    curve['baseMultiplier'] + (trade['confidence'] / 100 - curve['confidencePivot']) * curve['multiplierSlope']))
close(sizing['confidenceMultiplier'], expected_multiplier)
budget = sizing['sizingBudget']
close(budget['accountEquity'], after['initialBalance'] + after['realizedPnL'])
close(budget['baseSizeUsd'], budget['accountEquity'] * sizing['confidencePercent'])
close(budget['requestedSizeUsd'], budget['baseSizeUsd'] * sizing['sizingContributors']['combinedMultiplier'])
close(budget['limits']['absolutePositionCapUsd'], budget['accountEquity'] * settings['entryLogic']['sizing']['absoluteCapPercent'])
close(budget['limits']['configuredPositionMaximumUsd'], budget['accountEquity'] * settings['positionSizing']['maxPositionSize'])
close(budget['limits']['aggregateRemainingUsd'], budget['accountEquity'] * settings['positionSizing']['maxTotalExposure'])
close(budget['limitedSizeUsd'], min(budget['requestedSizeUsd'], *budget['limits'].values()))
close(trade['remainingOrderQuantity'] * trade['entryPrice'], sizing['finalSizeUsd'])
learned = sizing['sizingContributors']['learnedSizing']
assert learned['reason'] == 'disabled_by_customer_setting' and learned['multiplier'] == 1
assert trade['exitContract']['emaCrossReversal']['definition']['fastPeriod'] == settings['strategies']['EMASMACrossover']['fastPeriod']
assert trade['exitContract']['emaCrossReversal']['definition']['slowPeriod'] == settings['strategies']['EMASMACrossover']['slowPeriod']

for name, body in [('natural-followup-bank-outcome.json', json.dumps(outcome, indent=2).encode()),
                   ('natural-followup-replay-entry.json', replay_bytes)]:
    target = private / name
    assert not target.exists(), 'Do not overwrite retained evidence'
    target.write_bytes(body)
    target.chmod(0o600)

receipt = {
    'verifiedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'window': 'Later than the 02:47:36-02:51:36 authenticated observation; no forced order',
    'closeTime': datetime.datetime.fromtimestamp(closed['closedAt'] / 1000, datetime.timezone.utc).isoformat(),
    'newEntryTime': datetime.datetime.fromtimestamp(trade['entryTime'] / 1000, datetime.timezone.utc).isoformat(),
    'symbol': closed['symbol'], 'executionMode': 'paper', 'strategy': trade['entryStrategy'],
    'priorClosedRecordsPreserved': len(before['closedTrades']),
    'completedCount': len(after['closedTrades']), 'newPositionCount': len(after['activeTrades']),
    'closedBeforeNextSameSymbolEntry': True, 'exitReason': closed['exitReason'],
    'completedNetPnlDollars': net, 'entryFees': closed['entryFeeDollars'], 'exitFees': closed['exitFeeDollars'],
    'stateJournalAndRealizedChangeAgree': True,
    'completedLearningOutcome': {key: outcome[key] for key in
        ['outcomeStatus', 'strategy', 'direction', 'symbol', 'netPnlDollars', 'isWin']},
    'completedLearningOutcomeStoredExactlyOnceInObservedBank': True,
    'entryStateJournalReplayAgree': True, 'entryInstructions': trade['entryInstructions'],
    'entryConfiguration': trade['decisionLedger']['entryConfiguration'],
    'entryConfidenceScorePercent': trade['confidence'], 'confidenceMultiplier': sizing['confidenceMultiplier'],
    'entryConfirmationCount': sizing['entryConfirmation']['confirmedCount'],
    'sizingBudget': budget, 'learningSizingReason': learned['reason'],
    'learningSizingMultiplier': learned['multiplier'],
    'entryExitOwnerPeriods': {'fast': 9, 'slow': 20},
    'privateEvidenceHashes': {name: hashlib.sha256((private / name).read_bytes()).hexdigest() for name in
        ['delivery-state.json', 'natural-followup-ledger.json', 'natural-followup-bank-outcome.json', 'natural-followup-replay-entry.json']},
    'bankFileAtReadSha256': hashlib.sha256(bank_bytes).hexdigest(),
    'limits': ['Natural simulated paper execution, not real broker fills or profitability.',
               'The new trade selected EMA; no deferred LiquiditySweep or enabled learned-size qualification is claimed.',
               'File/state/journal/replay/bank joins, not a browser or another authenticated message capture.'],
}
(packet / 'natural-followup.json').write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps(receipt, indent=2))
