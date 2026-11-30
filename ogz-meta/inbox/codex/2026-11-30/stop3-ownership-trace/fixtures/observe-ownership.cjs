'use strict';

// Audit diagnostic: actual production methods, synthetic facts, isolated storage.
// No model/broker requests, host state, runtime changes, or production overrides.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
const envPath = path.join(__dirname, 'synthetic.env');
fs.writeFileSync(envPath, 'ALPACA_API_KEY=fixture\nALPACA_API_SECRET=fixture\nKRAKEN_API_KEY=fixture\nKRAKEN_API_SECRET=fixture\nWEBSOCKET_AUTH_TOKEN=fixture\n');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = envPath;
const ConfigLoader = require(root + '/foundation/ConfigLoader');
ConfigLoader.load({ role: 'bot', silent: true });
const state = require(root + '/core/StateManager').getInstance();
const ecm = require(root + '/core/ExitContractManager').getInstance();
const PolicyBuilder = require(root + '/core/PolicyBuilder');
const OrderExecutor = require(root + '/core/OrderExecutor');
const TradeJournal = require(root + '/core/TradeJournal');
const { EnhancedPatternChecker } = require(root + '/core/EnhancedPatternRecognition');
const checker = new EnhancedPatternChecker();
const executor = new OrderExecutor({ config: { tradingMode: 'PAPER' }, patternChecker: checker });
const scope = { symbol: 'TSLA', brokerId: 'alpaca', accountId: 'synthetic-audit',
  accountIdSource: 'config', assetClass: 'stocks', executionMode: 'paper', timeframe: '1h' };
const now = Date.now();
const features = [0.11, 0.24, 0.37, 0.46, 0.58, 0.69, 0.73, 0.86, 0.97];
const journal = new TradeJournal({ scope, dataDir: path.join(root, 'data', 'ownership-audit-journal'),
  startingBalance: ConfigLoader.get('startingBalance'), maxInMemoryTrades: 100, maxEquityPoints: 100 });

async function open(id, patternFeatures = features) {
  const exitContract = ecm.createExitContract('EMASMACrossover', { confidence: 0.8 },
    { timeframe: '1h', volatility: 0.5 });
  const frozenExitPolicy = PolicyBuilder.buildForTrade({ strategyName: 'EMASMACrossover',
    configuration: ConfigLoader.getReceipt(), exitContract, nowMs: now, volatility: 0.5,
    confidence: 0.8, marketCondition: 'trending', entryDirection: 'long' });
  const result = await state.openPosition(1000, 100, { ...scope, orderId: id,
    action: 'BUY', direction: 'long', entryStrategy: 'EMASMACrossover',
    confidence: 80, entryTime: now - 120000, exitContract, frozenExitPolicy,
    entryOrderQuantity: 10, entryOrderQuantityUnit: 'shares',
    remainingOrderQuantity: 10, remainingOrderQuantityUnit: 'shares',
    patterns: [{ name: 'synthetic-entry-features', features: patternFeatures }] });
  assert.equal(result.success, true, JSON.stringify(result));
  const trade = state.get('activeTrades').get(id);
  assert.ok(journal.recordEntry({ ...trade, size: 1000, usdValue: 1000,
    fees: trade.entryFee, timestamp: trade.entryTime }));
  return trade;
}

async function fill(id, label, quantity, price, fee) {
  const trade = state.get('activeTrades').get(id);
  const remaining = trade.remainingOrderQuantity - quantity;
  const intentId = `${id}:${label}`;
  const reserved = await state.reserveExitSlot(id, intentId, {
    submittedAtMs: now, sourceEventId: label,
    exitFraction: quantity / trade.remainingOrderQuantity,
    expectedRemainingQuantity: remaining });
  assert.equal(reserved.reserved, true, JSON.stringify(reserved));
  const result = await state.applyFill({ fillId: `${id}:fill:${label}`,
    brokerOrderId: `${id}:broker:${label}`, tradeId: id, intentId, sourceEventId: label,
    lifecycleState: 'full_fill', filledQuantity: quantity, filledQuantityUnit: 'shares',
    filledSizeUsd: quantity * price, fillPrice: price, fee, expectedQuantity: quantity,
    remainingQuantity: remaining, submittedAtMs: now, confirmedAtMs: now + 1000,
    eventTimeMs: now + 1000, expectedTradeRevision: reserved.pendingExitIntent.tradeRevision,
    executionMode: 'paper', simulated: true, exitReason: label });
  assert.equal(result.applied, true, JSON.stringify(result));
  const journalRow = journal.recordExit({ orderId: id, exitPrice: price,
    reason: label, pnl: result.pnl, fees: fee, exitTimestamp: now + 1000,
    fillId: result.fillId, size: quantity * trade.entryPrice });
  assert.ok(journalRow);
  const learningRecorded = executor._recordClosedTradePatternOutcome(trade,
    { exitReason: label }, (price - trade.entryPrice) / trade.entryPrice * 100, 121000);
  return { result, learningRecorded, journalRow };
}

async function main() {
  assert.equal(state.get('activeTrades').size, 0, 'isolation must start without operator trades');
  const id = 'SYNTHETIC_TWO_LEG_TRADE';
  const entry = await open(id);
  const savedPolicyHash = entry.frozenExitPolicy.policyHash;
  state.load();
  const restored = state.get('activeTrades').get(id);
  assert.equal(restored.entryStrategy, entry.entryStrategy);
  assert.equal(restored.frozenExitPolicy.policyHash, savedPolicyHash);
  const ownership = { entryStrategy: entry.entryStrategy, contractStrategy: entry.exitContract.strategyName,
    policyStrategy: entry.frozenExitPolicy.strategyName, direction: restored.direction,
    timeframe: restored.timeframe, reloadPreservedPolicyHash: restored.frozenExitPolicy.policyHash === savedPolicyHash };
  const first = await fill(id, 'partial_profit', 5, 110, 1);
  const afterPartial = { positionStillOpen: state.get('activeTrades').has(id),
    remainingQuantity: state.get('activeTrades').get(id).remainingOrderQuantity,
    learning: checker.memory.getPatternStats(features, scope) };
  const last = await fill(id, 'final_exit', 5, 98, 1);
  const wholeTradeNet = first.result.pnl + last.result.pnl - entry.entryFee - 2;
  const closed = state.get('closedTrades').find(t => t.tradeId === id);
  const journalNet = journal.readClosedTrades().filter(t => t.orderId === id).reduce((n, t) => n + t.netPnl, 0);
  assert.ok(wholeTradeNet > 0);
  assert.equal(closed.pnl, -10);
  assert.ok(Math.abs(journalNet - wholeTradeNet) < 1e-9);
  const learned = checker.memory.getPatternStats(features, scope);
  assert.equal(learned.wins + learned.losses, 2);
  const twoLeg = { entryFee: entry.entryFee, firstGross: first.result.pnl, finalGross: last.result.pnl,
    wholeTradeNet, journalNet, stateClosedPnl: closed.pnl, afterPartial,
    stateOwner: closed.strategy, learned, stateRealizedPnl: state.get('realizedPnL') };

  const feeFeatures = [0.15, 0.26, 0.38, 0.49, 0.51, 0.62, 0.74, 0.85, 0.96];
  const feeEntry = await open('SYNTHETIC_FEE_LOSS', feeFeatures);
  const feeExit = await fill('SYNTHETIC_FEE_LOSS', 'fee_loss', 10, 100.01, 1);
  const grossVsNet = { gross: feeExit.result.pnl, net: feeExit.journalRow.netPnl,
    entryFee: feeEntry.entryFee, exitFee: 1, learned: checker.memory.getPatternStats(feeFeatures, scope) };
  assert.ok(grossVsNet.net < 0 && grossVsNet.learned.wins === 1);

  const shortFeatures = [0.91, 0.82, 0.73, 0.64, 0.55, 0.46, 0.37, 0.28, 0.19];
  for (let n = 0; n < ConfigLoader.get('patternMemory.minSamples'); n++) {
    const shortTrade = { ...scope, orderId: `SYNTHETIC_SHORT_${n}`, direction: 'short', action: 'SELL_SHORT',
      entryStrategy: 'EMASMACrossover', patterns: [{ name: 'synthetic-short-features', features: shortFeatures }] };
    assert.equal(executor._recordClosedTradePatternOutcome(shortTrade, { exitReason: 'short_profit' }, 2, 121000), true);
  }
  const shortPrediction = checker.evaluatePattern(shortFeatures, scope);
  assert.equal(shortPrediction.direction, 'buy');
  const patternSnapshot = checker.memory._buildSnapshotData();
  const shortPattern = Object.values(patternSnapshot.patterns).find(p => p.features[0] === shortFeatures[0]);
  const learnedDirection = { suppliedTradeDirection: 'short', suppliedStrategy: 'EMASMACrossover',
    samples: shortPattern.outcomes.length, predictedDirection: shortPrediction.direction,
    confidence: shortPrediction.confidence, outcomeFields: Object.keys(shortPattern.outcomes[0]) };

  const rid = 'SYNTHETIC_RECONCILE_TRADE';
  await open(rid);
  const reserved = await state.reserveExitSlot(rid, 'SYNTHETIC_PENDING_EXIT', {
    submittedAtMs: now - 10000, sourceEventId: 'synthetic_lost_response', exitFraction: 1,
    expectedRemainingQuantity: 0 });
  assert.equal(reserved.reserved, true);
  const accepted = await state.markExitSlotAccepted(rid, 'SYNTHETIC_PENDING_EXIT', {
    brokerOrderId: 'SYNTHETIC_ACCEPTED_ORDER', acceptedAtMs: now - 9000 });
  assert.equal(accepted.accepted, true);
  let orderReads = 0, positionReads = 0;
  // Only the external broker boundary is synthetic. Production reconciliation is unchanged.
  const reconcileExecutor = new OrderExecutor({ config: { brokerId: 'alpaca', tradingMode: 'PAPER' },
    orderRouter: { adapters: new Map([['alpaca', {
      getOpenOrders: async () => { orderReads++; return []; },
      getPositions: async () => { positionReads++; return []; },
    }]]) } });
  const pendingTrade = state.get('activeTrades').get(rid);
  const exitPlan = reconcileExecutor._exitPlanFromActiveTrade(pendingTrade, rid);
  const released = await reconcileExecutor._reconcilePendingExitIntentForReservation({
    exitPlan, pendingExitIntent: pendingTrade.pendingExitIntent, traceId: 'synthetic-reconciliation',
    signalId: 'synthetic-signal', decisionId: 'synthetic-decision', symbol: scope.symbol, action: 'SELL' });
  assert.equal(released.released, true);
  const reservationRecovery = { released, orderReads, positionReads,
    positionStillOpen: state.get('activeTrades').has(rid),
    remainingQuantity: state.get('activeTrades').get(rid).remainingOrderQuantity };
  const replacement = await state.reserveExitSlot(rid, 'SYNTHETIC_REPLACEMENT_EXIT', {
    submittedAtMs: now, sourceEventId: 'synthetic_retry', exitFraction: 1,
    expectedRemainingQuantity: 0 });
  reservationRecovery.replacementReserved = replacement.reserved;
  assert.equal(replacement.reserved, true);
  const reconciled = await state.reconcileBrokerFlat(rid, { reason: 'synthetic_broker_flat',
    symbol: scope.symbol, action: 'SELL', traceId: 'synthetic-reconciliation' });
  assert.equal(reconciled.success, true);
  const flatReconciliation = { record: reconciled.reconciliation,
    recordFields: Object.keys(reconciled.reconciliation), stateStillOpen: state.get('activeTrades').has(rid),
    journalStillOpen: journal.openTrades.has(rid),
    note: 'State reconciliation only; separate journal startup reconciliation was not invoked.' };
  const files = ['core/StateManager.js', 'core/OrderExecutor.js', 'core/TradeJournal.js',
    'core/TradeJournalBridge.js', 'core/EnhancedPatternRecognition.js', 'core/UnifiedPatternMemory.js',
    'core/PatternScope.js', 'core/PolicyBuilder.js', 'core/ExitContractManager.js',
    'foundation/ConfigLoader.js', 'config/settings.json', 'config/internals.json'];
  console.log('OWNERSHIP_OBSERVATION_JSON=' + JSON.stringify({ observedAtUtc: new Date().toISOString(),
    scope: 'Real state/open/reload/fill/journal/learning/reconciliation methods with synthetic facts; not the complete trading loop or a broker integration.',
    sourceHashes: Object.fromEntries(files.map(f => [f, crypto.createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex')])),
    ownership, twoLeg, grossVsNet, learnedDirection, reservationRecovery, flatReconciliation }));
  clearInterval(checker.memory._saveTimer);
}

main().catch(error => { console.error(error.stack); process.exitCode = 1; clearInterval(checker.memory._saveTimer); });
