'use strict';

// Synthetic method diagnostic. Execute only through scripts/test-isolated.py.
// Broker reads, external notifications, learning sinks and dashboard delivery
// are mocked below. StateManager and OrderExecutor accounting methods are real.
const path = require('path');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const assert = require('assert/strict');
for (const key of ['WEBSOCKET_AUTH_TOKEN', 'ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET']) {
  process.env[key] = 'synthetic-isolated-diagnostic-only';
}
const Config = require(path.join(root, 'foundation/ConfigLoader'));
Config.load({ loadDotenv: false, silent: true });
const { getInstance } = require(path.join(root, 'core/StateManager'));
const OrderExecutor = require(path.join(root, 'core/OrderExecutor'));
const PolicyBuilder = require(path.join(root, 'core/PolicyBuilder'));
const ProfitPlanner = require(path.join(root, 'core/ProfitExitPlanner'));
const { ExitContractManager } = require(path.join(root, 'core/ExitContractManager'));
const FeeModel = require(path.join(root, 'core/FeeModel'));
const settings = require(path.join(root, 'config/settings.json'));
const sm = getInstance();
const results = [];
const epoch = Date.parse('2026-12-11T15:00:00Z');

function policy({ tiers = false, atrTarget = false, trail = false } = {}) {
  const contract = structuredClone(settings.exitContracts.default);
  contract.tpMode = atrTarget ? 'atrMultiple' : 'off';
  contract.tpAtrMultiple = atrTarget ? 2 : null;
  contract.takeProfitPercent = atrTarget ? 2 : null;
  contract.maxHoldMode = 'off';
  contract.timeframe = '15m';
  contract.profitManagement.trail.enabled = trail;
  contract.profitManagement.breakEvenStop.enabled = false;
  contract.profitManagement.beScaleOut.enabled = false;
  const tier = contract.profitManagement.tieredExit;
  Object.assign(tier, { enabled: tiers, enableMarketAdaptation: false,
    tier1ExitFraction: 0.3, tier2ExitFraction: 0.3, tier3ExitFraction: 0.2,
    highConfidenceMultiplier: 1, lowConfidenceMultiplier: 1,
    profitTiers: { tier1: 0.01, tier2: 0.02, tier3: 0.03, final: 0.04 } });
  const frozen = PolicyBuilder.buildForTrade({ strategyName: 'ProbeStrategy',
    exitContract: contract, nowMs: epoch, volatility: 0.01,
    confidence: 0.8, marketCondition: 'normal', entryDirection: 'long' });
  return { contract, frozen };
}

async function seed(name, opts = {}) {
  assert.equal(sm.initializeFreshState(10000).success, true);
  const p = policy(opts);
  const direction = opts.direction || 'long';
  const tradeId = `OPEN_${name}`;
  const opened = await sm.openPosition(1000, 100, {
    orderId: tradeId, action: direction === 'short' ? 'SELL_SHORT' : 'BUY', direction,
    entryStrategy: 'ProbeStrategy', symbol: 'TSLA', brokerId: 'alpaca',
    accountId: 'fixture-account', accountIdSource: 'broker', assetClass: 'stocks',
    executionMode: 'live', executionRoute: 'broker', timeframe: '15m',
    entryTime: epoch, timestamp: epoch, entryOrderQuantity: 10,
    remainingOrderQuantity: 10, entryOrderQuantityUnit: 'shares',
    remainingOrderQuantityUnit: 'shares', exitContract: p.contract,
    frozenExitPolicy: p.frozen, confidence: 80,
    patterns: [{ name: 'fixture', features: [1, 2, 3], featureSchema: 'synthetic', featureDefinition: 'synthetic' }],
    entryIndicators: { rsi: 50, macd: 0, volatility: 1, trend: 'neutral' },
  });
  assert.equal(opened.success, true, opened.error);
  const sinks = { trai: [], pattern: [], journal: [], performance: [], risk: [], dashboard: [], logs: [] };
  const ctx = { backtestMode: false, paperTrading: false, backtestFast: true,
    config: { tradingMode: 'RESEARCH' },
    pendingTraiDecisions: new Map([[tradeId, { decisionId: 'fixture-trai', traiConfidence: 80, originalConfidence: 80 }]]),
    trai: { recordTradeOutcome: x => { sinks.trai.push(x); return true; } },
    patternChecker: { recordPatternResult: (features, x) => { sinks.pattern.push(x); return true; } },
    performanceAnalyzer: { processTrade: x => sinks.performance.push(x), getWinRate: () => 0 },
    riskManager: { recordTradeResult: x => sinks.risk.push(x) },
    logTrade: x => sinks.logs.push(x),
    runner: { journalBridge: { recordExit: x => { sinks.journal.push(x); return true; }, recordEntry: () => ({ journalRecorded: true }) } },
    orderRouter: { normalizeSymbol: x => x },
  };
  const oe = new OrderExecutor(ctx);
  oe._broadcastDashboardTrade = (x, t) => { sinks.dashboard.push(oe._dashboardTradePayload(x, t)); return false; };
  oe._checkPatternOutcomeHealth = () => {};
  return { tradeId, sinks, oe, ctx, p };
}

function plannerSnapshot(trade, price) {
  return { ...trade, tradeId: trade.orderId, intentId: 'next-intent', currentPrice: price,
    pendingExitIntent: trade.pendingExitIntent || null };
}

async function ownExit(env, suffix, quantity, { tierIndex = null } = {}) {
  const trade = sm.getActiveTrade(env.tradeId);
  const cid = `${suffix}-client`, bid = `${suffix}-broker`, iid = `${suffix}-intent`;
  const fraction = quantity / trade.remainingOrderQuantity;
  const reserved = await sm.reserveExitSlot(env.tradeId, iid, {
    submittedAtMs: epoch + 1000, sourceEventId: `${suffix}-decision`, exitFraction: fraction,
    expectedRemainingQuantity: trade.remainingOrderQuantity - quantity,
    targetQuantity: quantity, stateKey: tierIndex === null ? null : 'tierStates', tierIndex,
  });
  assert.equal(reserved.reserved, true);
  const action = trade.direction === 'short' ? 'COVER' : 'SELL';
  const exitPlan = { action, symbol: 'TSLA', tradeId: env.tradeId, side: action === 'SELL' ? 'sell' : 'buy',
    brokerId: 'alpaca', accountId: 'fixture-account', assetClass: 'stocks', executionMode: 'live', timeframe: '15m',
    quantityUnit: 'shares', orderQuantity: quantity, remainingOrderQuantity: trade.remainingOrderQuantity,
    sizeUsd: trade.sizeUsd * fraction, stateExitFraction: fraction, exitFraction: fraction,
    exitReason: tierIndex === null ? 'diagnostic_exit' : 'profit_tier_1' };
  const context = { decision: { action, tradeId: env.tradeId, decisionId: `${suffix}-decision`, confidence: 100,
      exitReason: exitPlan.exitReason }, symbol: 'TSLA', exitPlan,
    positionEffect: action === 'SELL' ? 'reduce_long' : 'reduce_short', traceId: 'fixture-trace', signalId: suffix,
    price: 101.5, positionSize: exitPlan.sizeUsd, patterns: [], indicators: {},
    executionRoute: 'broker', executionVenue: 'alpaca', marketDataBrokerId: 'alpaca',
    isWebhookExecutionRoute: false, exitIntent: reserved.pendingExitIntent,
    executionScope: { brokerId: 'alpaca', accountId: 'fixture-account', assetClass: 'stocks', executionMode: 'live', timeframe: '15m' } };
  const fee = new FeeModel({ model: 'percent', makerFee: 0, takerFee: 0, totalRoundTrip: 0 });
  assert.equal((await sm.saveBrokerOrder({ clientOrderId: cid, orderId: bid, symbol: 'TSLA', side: exitPlan.side,
    brokerId: 'alpaca', accountId: 'fixture-account', requestedQuantity: quantity, quantityUnit: 'shares',
    context, feeModel: { ...fee }, settled: false, status: 'accepted',
    appliedQuantity: 0, appliedNotional: 0, appliedFee: 0, receipts: [] })).success, true);
  return async function observe(filledAmount, filledNotional, terminal, status) {
    env.ctx.orderRouter.getExecutionOrder = async () => ({ available: true, clientOrderId: cid, orderId: bid,
      brokerId: 'alpaca', accountId: 'fixture-account', symbol: 'TSLA', side: exitPlan.side,
      orderQuantity: quantity, filledAmount, filledNotional, terminal, status,
      eventTimeMs: epoch + 2000 + filledAmount, observedAtMs: epoch + 3000 + filledAmount,
      evidenceSource: 'synthetic-broker-read', feeSource: 'unavailable', brokerFee: null });
    return env.oe._reconcileBrokerExecution(cid);
  };
}

async function main() {
  for (const direction of ['long', 'short']) {
    const env = await seed(`multi_${direction}`, { direction });
    const first = await ownExit(env, `first_${direction}`, 3);
    const result1 = await first(3, direction === 'long' ? 330 : 270, true, 'filled');
    assert.equal(result1.success, true);
    assert.equal(sm.getActiveTrade(env.tradeId).remainingOrderQuantity, 7);
    const second = await ownExit(env, `second_${direction}`, 7);
    const result2 = await second(7, direction === 'long' ? 630 : 770, true, 'filled');
    assert.equal(result2.success, true);
    const completed = sm.getState().closedTrades.at(-1);
    assert.equal(completed.netPnlDollars, -40);
    assert.equal(env.sinks.pattern.length, 1);
    assert.equal(env.sinks.pattern[0].netPnlDollars, -40);
    results.push({ case: `two_exit_position_${direction}`, completed, trai: env.sinks.trai.map(x => ({ profitLoss: x.profitLoss, profitLossPercent: x.profitLossPercent })),
      pattern: env.sinks.pattern.map(x => ({ netPnlDollars: x.netPnlDollars, pnl: x.pnl })),
      journalFillCount: env.sinks.journal.length, performanceCount: env.sinks.performance.length,
      brokerOrdersRemaining: sm.getBrokerOrders().length });
  }
  for (const delayedCancellation of [false, true]) {
    const env = await seed(`cancel_${delayedCancellation}`, { tiers: true });
    const observe = await ownExit(env, `cancel_${delayedCancellation}`, 3, { tierIndex: 0 });
    await observe(1, 101.5, !delayedCancellation, delayedCancellation ? 'partially_filled' : 'canceled');
    if (delayedCancellation) await observe(1, 101.5, true, 'canceled');
    const trade = sm.getActiveTrade(env.tradeId);
    const next = ProfitPlanner.plan(plannerSnapshot(trade, 101.5), { currentPrice: 101.5 });
    results.push({ case: `partial_then_cancel_${delayedCancellation ? 'separate_observations' : 'single_observation'}`,
      remaining: trade.remainingOrderQuantity, pendingExitIntent: trade.pendingExitIntent,
      tierState: trade.tierStates[0], next, nextRequestedQuantity: next.exitFraction === null ? null : next.exitFraction * trade.remainingOrderQuantity });
  }
  const split = await seed('one_order_two_fills');
  const splitObserve = await ownExit(split, 'one_order_two_fills', 10);
  await splitObserve(3, 330, false, 'partially_filled');
  await splitObserve(10, 960, true, 'filled');
  results.push({ case: 'one_full_exit_order_two_broker_fills', completed: sm.getState().closedTrades.at(-1),
    trai: split.sinks.trai.map(x => ({ profitLoss: x.profitLoss, profitLossPercent: x.profitLossPercent })),
    pattern: split.sinks.pattern.map(x => ({ netPnlDollars: x.netPnlDollars, pnl: x.pnl })) });
  const trailing = await seed('trailing_persistence', { trail: true });
  const fs = require('fs');
  const diskBefore = fs.readFileSync(Config.get('paths.stateFile'), 'utf8');
  const activeReference = sm.getTradesBySymbol('TSLA')[0];
  const trailEcm = new ExitContractManager();
  trailEcm.updateMaxProfit(activeReference, 110);
  const trailDecision = trailEcm.checkExitConditions(activeReference, 110, {
    indicators: {}, currentTime: epoch + 5000, currentPrice: 110, nowMs: epoch + 5000,
    priceHistory: [], intentId: 'trail-check', symbol: 'TSLA', timeframe: '15m',
  });
  results.push({ case: 'trailing_persistence_without_later_transaction',
    decision: trailDecision, memory: { currentStop: activeReference.currentStop,
      highWaterMark: activeReference.highWaterMark, maxProfitPercent: activeReference.maxProfitPercent },
    diskUnchanged: diskBefore === fs.readFileSync(Config.get('paths.stateFile'), 'utf8'),
    diskTrade: (() => {
      const row = new Map(JSON.parse(diskBefore).activeTrades).get(trailing.tradeId);
      return { currentStop: row.currentStop, maxProfitPercent: row.maxProfitPercent, trailingActive: row.trailingActive };
    })() });
  const rejected = await seed('rejected_exit');
  const rejectedObserve = await ownExit(rejected, 'rejected_exit', 10);
  const rejectedResult = await rejectedObserve(0, 0, true, 'rejected');
  const rejectedTrade = sm.getActiveTrade(rejected.tradeId);
  results.push({ case: 'rejected_exit_retains_position_releases_order', result: rejectedResult,
    remaining: rejectedTrade.remainingOrderQuantity, pending: rejectedTrade.pendingExitIntent,
    brokerOrdersRemaining: sm.getBrokerOrders().length });
  const unknown = await seed('unknown_exit');
  await ownExit(unknown, 'unknown_exit', 10);
  unknown.ctx.orderRouter.getExecutionOrder = async () => ({ available: false, reason: 'synthetic_timeout' });
  const unknownResult = await unknown.oe._reconcileBrokerExecution('unknown_exit-client');
  results.push({ case: 'unknown_exit_retains_reservation', result: unknownResult,
    remaining: sm.getActiveTrade(unknown.tradeId).remainingOrderQuantity,
    pending: sm.getActiveTrade(unknown.tradeId).pendingExitIntent,
    brokerOrdersRemaining: sm.getBrokerOrders().length });
  const replay = await seed('journal_retry');
  let journalAttempts = 0;
  replay.ctx.runner.journalBridge.recordExit = () => ++journalAttempts > 1;
  const replayObserve = await ownExit(replay, 'journal_retry', 10);
  await replayObserve(10, 1100, true, 'filled');
  const beforeRetry = sm.getState();
  await replayObserve(10, 1100, true, 'filled');
  results.push({ case: 'journal_receipt_retry_does_not_repeat_accounting', journalAttempts,
    beforeClosedCount: beforeRetry.closedTrades.length, afterClosedCount: sm.getState().closedTrades.length,
    beforeBalance: beforeRetry.balance, afterBalance: sm.getState().balance,
    brokerOrdersRemaining: sm.getBrokerOrders().length });
  const fault = await seed('post_fill_consumer_exception');
  fault.ctx.performanceAnalyzer.processTrade = () => { throw new Error('synthetic_ancillary_failure_after_accounting'); };
  const faultObserve = await ownExit(fault, 'post_fill_consumer_exception', 10);
  let faultMessage = null;
  try { await faultObserve(10, 1100, true, 'filled'); } catch (error) { faultMessage = error.message; }
  fault.ctx.performanceAnalyzer.processTrade = x => fault.sinks.performance.push(x);
  await faultObserve(10, 1100, true, 'filled');
  results.push({ case: 'post_fill_consumer_exception_retry', faultMessage,
    completed: sm.getState().closedTrades.at(-1), journalCount: fault.sinks.journal.length,
    patternCount: fault.sinks.pattern.length, performanceCount: fault.sinks.performance.length,
    riskCount: fault.sinks.risk.length, traiCount: fault.sinks.trai.length,
    brokerOrdersRemaining: sm.getBrokerOrders().length });
  const env = await seed('successful_tier', { tiers: true });
  const observe = await ownExit(env, 'successful_tier', 3, { tierIndex: 0 });
  await observe(1, 101.5, false, 'partially_filled');
  await observe(3, 304.5, true, 'filled');
  const remaining = sm.getActiveTrade(env.tradeId);
  assert.equal(remaining.remainingOrderQuantity, 7);
  assert.equal(remaining.tierStates[0].status, 'complete');
  results.push({ case: 'successful_two_fill_tier', remaining: remaining.remainingOrderQuantity,
    tierState: remaining.tierStates[0], pendingExitIntent: remaining.pendingExitIntent });
  const atr = await seed('atr_target', { atrTarget: true });
  const atrTrade = sm.getActiveTrade(atr.tradeId);
  const atrIntent = ProfitPlanner.plan(plannerSnapshot(atrTrade, 120), { currentPrice: 120 });
  results.push({ case: 'atr_multiple_target', frozenContract: atrTrade.frozenExitPolicy.contract, result: atrIntent });
  const ecm = new ExitContractManager();
  results.push({ case: 'optional_sweep_invalidation', result: ecm.checkInvalidationConditions(['sweep_invalidated'],
    { direction: 'long', action: 'BUY', customMetadata: { sweepBox: { low: 100, high: 105 } } }, { price: 90 }) });
  process.stdout.write('EXITS_DIAGNOSTIC_RESULT '+JSON.stringify({ schema: 1, cases: results })+'\n');
}
main().catch(error => { console.error('EXITS_DIAGNOSTIC_FAILURE', error.stack); process.exitCode = 1; });
