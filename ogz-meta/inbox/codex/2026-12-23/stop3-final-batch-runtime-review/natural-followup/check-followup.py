#!/usr/bin/env python3
"""Independent checks of the named retained follow-up files; no live reads."""
from pathlib import Path
import datetime
import hashlib
import json
import math
import subprocess

ROOT = Path(__file__).resolve().parents[6]
PACKET = ROOT / 'ogz-meta/inbox/codex/2026-12-23/stop3-final-batch-runtime'
PRIVATE = PACKET / 'private'
PIN = '56f66c27893b2dea3ac6179759d4899beaac22df'
inputs, checks = {}, []


def read(path):
    data = path.read_bytes()
    inputs[str(path.relative_to(ROOT))] = hashlib.sha256(data).hexdigest()
    return json.loads(data)


def check(name, condition):
    checks.append({'check': name, 'matches': bool(condition)})


def near(a, b):
    return math.isclose(a, b, rel_tol=0, abs_tol=1e-8)


def iso(ms):
    return datetime.datetime.fromtimestamp(ms / 1000, datetime.timezone.utc).isoformat()


receipt = read(PACKET / 'natural-followup.json')
before = read(PRIVATE / 'observed-state.json')
after = read(PRIVATE / 'delivery-state.json')
ledger = read(PRIVATE / 'natural-followup-ledger.json')
outcome = read(PRIVATE / 'natural-followup-bank-outcome.json')
replay = read(PRIVATE / 'natural-followup-replay-entry.json')
for name, digest in receipt['privateEvidenceHashes'].items():
    check('retained input digest ' + name, inputs[str((PRIVATE / name).relative_to(ROOT))] == digest)
check('completed count advances by exactly one', len(after['closedTrades']) == len(before['closedTrades']) + 1 == 2283)
check('all earlier completed records preserved', after['closedTrades'][:-1] == before['closedTrades'])
check('one earlier and one successor active position', len(before['activeTrades']) == len(after['activeTrades']) == 1)
old_id, prior = before['activeTrades'][0]
new_id, trade = after['activeTrades'][0]
closed = after['closedTrades'][-1]
check('different successor identity closes the prior identity', old_id != new_id and closed['tradeId'] == old_id)
exit_rows = [r for r in ledger if r['event'] == 'EXIT' and r['orderId'] == old_id]
new_rows = [r for r in ledger if r['event'] == 'ENTRY' and r['orderId'] == new_id]
old_rows = [r for r in ledger if r['event'] == 'ENTRY' and r['orderId'] == old_id]
check('exact retained prior ENTRY EXIT successor ENTRY set', len(ledger) == 3 and len(exit_rows) == len(new_rows) == len(old_rows) == 1)
exit_row, entry, old_entry = exit_rows[0], new_rows[0], old_rows[0]
check('chronology links timestamps through prior entry close and successor', prior['entryTime'] <= old_entry['timestamp'] < closed['closedAt'] == exit_row['timestamp'] < trade['entryTime'] <= entry['timestamp'])
check('receipt close and entry timestamps', receipt['closeTime'] == iso(closed['closedAt']) and receipt['newEntryTime'] == iso(trade['entryTime']))
check('event later than original observation', closed['closedAt'] > datetime.datetime.fromisoformat('2026-12-23T02:51:36.165+00:00').timestamp() * 1000)
check('full simulated paper long close', closed['simulated'] is True and closed['executionMode'] == 'paper' and closed['outcomeStatus'] == 'complete' and closed['lifecycleState'] == 'full_fill' and closed['direction'] == prior['direction'] == 'long' and closed['positionEffect'] == 'close_long' and exit_row['partialExit'] is False and exit_row['remainingSize'] == exit_row['remainingUsdValue'] == 0 and exit_row['exitFraction'] == 1)
check('full prior size and quantity', exit_row['size'] == exit_row['originalOpenSize'] == prior['sizeUsd'] and near(prior['remainingOrderQuantity'] * prior['entryPrice'], exit_row['size']))
check('exit ownership and instructions preserved', closed['strategy'] == prior['entryStrategy'] == exit_row['strategy'] and prior['entryInstructions'] == exit_row['entryInstructions'] and prior['exitContract'] == exit_row['exitContract'])
scope = ('symbol', 'brokerId', 'accountId', 'assetClass', 'executionMode', 'timeframe', 'scopeKey')
check('close ledger and retained outcome join exact original scope', all(exit_row[k] == outcome[k] == prior[k] for k in scope))
check('new entry state ledger replay exact scope', all(entry[k] == trade[k] == replay['scope'][k] for k in scope))
check('new same-symbol position and paper mode', trade['symbol'] == prior['symbol'] == receipt['symbol'] and trade['executionMode'] == entry['executionMode'] == 'paper')
check('entry counters each advance once', after['tradeCount'] - before['tradeCount'] == after['dailyTradeCount'] - before['dailyTradeCount'] == 1)
raw_pnl = prior['remainingOrderQuantity'] * (closed['exitPrice'] - prior['entryPrice'])
net = raw_pnl - closed['entryFeeDollars'] - closed['exitFeeDollars']
check('exit prices and reason agree', exit_row['entryPrice'] == closed['entryPrice'] == prior['entryPrice'] and exit_row['exitPrice'] == closed['exitPrice'] and exit_row['exitReason'] == closed['exitReason'] == receipt['exitReason'] == 'take_profit')
check('gross and net dollars from actual quantity and prices', near(raw_pnl, closed['rawPnlDollars']) and near(raw_pnl, exit_row['grossPnl']) and near(net, closed['netPnlDollars']) and near(net, exit_row['netPnl']) and near(net, receipt['completedNetPnlDollars']))
check('retained zero close fees and successor fee', receipt['entryFees'] == closed['entryFeeDollars'] == exit_row['entryFeesAllocated'] == 0 and receipt['exitFees'] == closed['exitFeeDollars'] == exit_row['exitFees'] == 0 and trade['entryFee'] == entry['fees'] == 0)
check('realized change equals close net less successor fee', near(after['realizedPnL'] - before['realizedPnL'], net - trade['entryFee']))
check('holding duration agrees with each actual producer clock', closed['holdMs'] == outcome['holdTimeMs'] == closed['closedAt'] - prior['entryTime'] and exit_row['holdTimeMs'] == exit_row['timestamp'] - old_entry['timestamp'] and exit_row['entryTime'] == old_entry['timestamp'])
check('retained learned outcome exact completed owner and dollars', outcome['tradeId'] == old_id and outcome['outcomeStatus'] == 'complete' and outcome['strategy'] == prior['entryStrategy'] == closed['strategy'] and outcome['direction'] == closed['direction'] and near(outcome['netPnlDollars'], net) and near(outcome['pnlPercent'], closed['netPnlPercent']) and outcome['isWin'] == (net > 0) and outcome['exitReason'] == closed['exitReason'])
check('completed record declares feature eligibility without claiming recording in its nullable field', closed['learningOutcomeEligibility']['status'] == 'eligible' and closed['learningOutcomeEligibility']['reason'] == 'entry_features_available' and closed['learningOutcomeEligibility']['featureCount'] == 9 and bool(closed['learningOutcomeEligibility']['featureSchema']) and closed['learningOutcomeEligibility']['outcomeRecorded'] is None)
check('sanitized outcome projection', receipt['completedLearningOutcome'] == {k: outcome[k] for k in receipt['completedLearningOutcome']})
check('replay identity timestamp and direction', replay['orderId'] == new_id and replay['direction'] == entry['direction'] == trade['action'] == 'BUY' and trade['direction'] == 'long' and replay['entry']['time'] == entry['timestamp'] >= trade['entryTime'])
check('entry owner all three consumers', trade['entryStrategy'] == entry['strategy'] == replay['entry']['entryStrategy'] == receipt['strategy'] == 'EMASMACrossover')
check('entry instructions all three consumers and receipt', trade['entryInstructions'] == entry['entryInstructions'] == replay['entry']['entryInstructions'] == receipt['entryInstructions'])
check('market entry without deferred request', trade['entryInstructions']['requestedTiming'] is None and trade['entryInstructions']['resolvedOrderType'] == 'market')
for key in ('exitContract', 'decisionLedger'):
    check('full new ' + key + ' state ledger replay equality', trade[key] == entry[key] == replay['entry'][key])
sizing = trade['decisionLedger']['positionSizing']
check('sizing retained identically by journal and replay', sizing == entry['positionSizing'] == replay['entry']['positionSizing'])
check('filled quantity price size and journal replay inputs', near(trade['entryOrderQuantity'], trade['remainingOrderQuantity']) and trade['entryPrice'] == entry['entryPrice'] == replay['entry']['price'] and near(trade['sizeUsd'], entry['size']) and near(trade['remainingOrderQuantity'] * trade['entryPrice'], sizing['finalSizeUsd']))
settings = read(ROOT / 'config/settings.json')
internals = read(ROOT / 'config/internals.json')
for name in ('settings', 'internals'):
    path = 'config/' + name + '.json'
    check('current canonical bytes match pinned commit ' + name, hashlib.sha256(subprocess.check_output(['git', 'show', PIN + ':' + path], cwd=ROOT)).hexdigest() == inputs[path])
semantic_script = "const fs=require('node:fs'),c=require('node:crypto');const s=x=>Array.isArray(x)?x.map(s):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,s(x[k])])):x;console.log(JSON.stringify(Object.fromEntries(['settings','internals'].map(n=>[n,c.createHash('sha256').update(JSON.stringify(s(JSON.parse(fs.readFileSync('config/'+n+'.json','utf8'))))).digest('hex')]))));"
semantic = json.loads(subprocess.check_output(['node', '-e', semantic_script], cwd=ROOT))
configuration = trade['decisionLedger']['entryConfiguration']
check('canonical configuration identity and frozen policy join', configuration == receipt['entryConfiguration'] == trade['frozenExitPolicy']['configuration'] and configuration['role'] == 'bot' and configuration['settings'] == settings['revision'] == 31 and configuration['internals'] == internals['revision'] == 18 and all(configuration[k + 'Hash'] == v for k, v in semantic.items()))
curve = settings['positionSizing']['confidenceSizing']
expected_multiplier = min(curve['maxMultiplier'], max(curve['minMultiplier'], curve['baseMultiplier'] + (trade['confidence'] / 100 - curve['confidencePivot']) * curve['multiplierSlope']))
check('confidence curve recomputed from actual saved confidence', near(sizing['confidenceMultiplier'], expected_multiplier) and receipt['confidenceMultiplier'] == sizing['confidenceMultiplier'] and receipt['entryConfidenceScorePercent'] == trade['confidence'])
check('confidence percentage from base and multiplier', near(sizing['confidencePercent'], sizing['basePercent'] * expected_multiplier))
contributors = sizing['sizingContributors']; budget = sizing['sizingBudget']
check('combined size multiplier product', near(contributors['combinedMultiplier'], math.prod(contributors[k] for k in ('strategyEntryMultiplier', 'sameDirectionMultiplier', 'regimeMultiplier', 'learningMultiplier'))) and sizing['confluenceMultiplier'] == contributors['combinedMultiplier'])
check('base equity and requested size arithmetic', near(budget['accountEquity'], after['initialBalance'] + after['realizedPnL']) and near(budget['baseSizeUsd'], budget['accountEquity'] * sizing['confidencePercent']) and near(budget['requestedSizeUsd'], budget['baseSizeUsd'] * contributors['combinedMultiplier']))
limits = budget['limits']
check('normal absolute aggregate and available limits', near(limits['configuredPositionMaximumUsd'], budget['accountEquity'] * settings['positionSizing']['maxPositionSize']) and near(limits['absolutePositionCapUsd'], budget['accountEquity'] * settings['entryLogic']['sizing']['absoluteCapPercent']) and near(limits['aggregateRemainingUsd'], budget['accountEquity'] * settings['positionSizing']['maxTotalExposure']) and near(limits['availableCapitalUsd'], budget['accountEquity']))
check('limited planned and simulated fill dollars', near(budget['limitedSizeUsd'], min(budget['requestedSizeUsd'], *limits.values())) and near(budget['orderQuantity'] * budget['budgetPrice'], budget['plannedSizeUsd']) and near(budget['plannedSizeUsd'], sizing['finalSizeUsd']) and near(budget['budgetPrice'], trade['entryPrice']) and near(budget['orderQuantity'], trade['remainingOrderQuantity']) and budget['quantityUnit'] == trade['remainingOrderQuantityUnit'] == 'base')
check('actual size percentage and receipt budget', near(sizing['finalPercent'], sizing['finalSizeUsd'] / budget['accountEquity']) and receipt['sizingBudget'] == budget)
learning = contributors['learnedSizing']
check('disabled learned adjustment preserves multiplier one', learning['configuration'] == settings['positionSizing']['learningSizing'] and learning['configuration']['enabled'] is False and learning['reason'] == receipt['learningSizingReason'] == 'disabled_by_customer_setting' and learning['multiplier'] == contributors['learningMultiplier'] == receipt['learningSizingMultiplier'] == 1 and learning['directionAuthority'] == learning['rankingImpact'] == 'none')
check('entry confirmation receipt', receipt['entryConfirmationCount'] == sizing['entryConfirmation']['confirmedCount'] == sum(c['status'] == 'confirmed' for c in sizing['entryConfirmation']['checks']))
definition = trade['exitContract']['emaCrossReversal']['definition']
check('EMA owner exit definition canonical 9/20', definition['fastPeriod'] == settings['strategies']['EMASMACrossover']['fastPeriod'] == receipt['entryExitOwnerPeriods']['fast'] == 9 and definition['slowPeriod'] == settings['strategies']['EMASMACrossover']['slowPeriod'] == receipt['entryExitOwnerPeriods']['slow'] == 20)
helper_path = PACKET / 'fixtures/verify-natural-followup.py'
inputs[str(helper_path.relative_to(ROOT))] = hashlib.sha256(helper_path.read_bytes()).hexdigest()
for path in ('core/StateManager.js', 'core/OrderExecutor.js', 'core/TradeJournal.js'):
    data = (ROOT / path).read_bytes(); inputs[path] = hashlib.sha256(data).hexdigest()
    check('inspected source matches pinned commit ' + path, data == subprocess.check_output(['git', 'show', PIN + ':' + path], cwd=ROOT))
failures = [x['check'] for x in checks if not x['matches']]
result = {'scope': 'Retained later natural close and successor entry only', 'sourceCommit': PIN, 'checkCount': len(checks), 'failureCount': len(failures), 'failures': failures, 'checks': checks, 'facts': {'priorCompletedRecords': len(before['closedTrades']), 'newCompletedRecords': len(after['closedTrades']) - len(before['closedTrades']), 'successorActivePositions': len(after['activeTrades']), 'closeAt': iso(closed['closedAt']), 'successorEntryAt': iso(trade['entryTime']), 'closeToEntryMilliseconds': trade['entryTime'] - closed['closedAt'], 'entryToJournalMilliseconds': entry['timestamp'] - trade['entryTime'], 'closedVersusJournalHoldMilliseconds': closed['holdMs'] - exit_row['holdTimeMs'], 'savedEligibilityOutcomeRecorded': closed['learningOutcomeEligibility']['outcomeRecorded'], 'grossNetArithmeticDifference': closed['netPnlDollars'] - net, 'realizedDeltaDifference': (after['realizedPnL'] - before['realizedPnL']) - net, 'confidenceMultiplier': expected_multiplier, 'combinedSizingMultiplier': contributors['combinedMultiplier'], 'finalAccountFraction': sizing['finalPercent'], 'canonicalSemanticHashes': semantic, 'retainedBankOutcomeMatches': True, 'fullBankMultiplicityIndependentlyRecounted': False}, 'limits': ['Only the selected bank outcome and full-bank read digest are retained; exactly-once in the whole bank is the inspected author helper assertion, not independently recountable from these inputs.', 'No new runtime observation, broker/provider call or trading import. No real fill, profitability, enabled learned-sizing benefit or deferred LiquiditySweep execution is established.', 'Accounting joins concern quantity/price gross and net P&L, fees, realized change and entry sizing equity. Legacy raw state balance/totalBalance and the journal-local balanceAfter are not interchangeable account-equity measures. No broad balance equality is claimed.', 'Private evidence remains external to this packet; output has no trade identifiers, account values or account-bearing learned signatures.'], 'inputSha256': inputs}
print(json.dumps(result, indent=2))
raise SystemExit(1 if failures else 0)
