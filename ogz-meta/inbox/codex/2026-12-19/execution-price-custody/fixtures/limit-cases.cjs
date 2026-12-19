'use strict';

// Synthetic observations in mandatory isolation; imports the current source unchanged.
const fs = require('node:fs');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
process.env.PROFILE = 'paper';
for (const name of ['ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY',
  'KRAKEN_API_SECRET', 'WEBSOCKET_AUTH_TOKEN']) process.env[name] = 'synthetic-budget-verification';
const Config = require(root + '/foundation/ConfigLoader');
Config.load({ role: 'bot', silent: true, loadDotenv: false });
const Executor = require(root + '/core/OrderExecutor');
const Router = require(root + '/core/OrderRouter');
const Alpaca = require(root + '/brokers/AlpacaAdapter');
const state = require(root + '/core/StateManager').getInstance();
const exits = require(root + '/core/ExitContractManager').getInstance();
const { TradeJournalBridge } = require(root + '/core/TradeJournalBridge');
const { positionEffectFromAction } = require(root + '/core/PositionEffect');
const scope = { symbol: 'TSLA', brokerId: 'alpaca', accountId: 'synthetic-budget',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper', timeframe: '5m' };
let now = Date.UTC(2026, 11, 16, 15);
const baseSaveOrder = state.saveBrokerOrder.bind(state);
// The paper path uses wall time; supply the synthetic session clock explicitly.
Date.now = () => now;
const history = Array.from({ length: 80 }, (_, i) => ({ ...scope,
  t: now - (80 - i) * 300000, etime: now - (79 - i) * 300000,
  o: 100, h: 101, l: 99, c: 100, v: 100, historyComplete: true }));
const ruleOwner = {
  _normalizeBrokerName: Router.prototype._normalizeBrokerName,
  getBrokerForSymbol: () => ({ getBrokerName: () => 'alpaca',
    getLimitPriceRules: (symbol, price) => Alpaca.prototype.getLimitPriceRules.call(
      { toBrokerSymbol: asset => asset }, symbol, price) }),
};
const bridge = new TradeJournalBridge({ readState: () => state.getState(),
  readReplayHistory: () => ({ ok: true, priceHistory: [] }), readRuntimeScope: () => scope,
  send: () => {}, emitTrace: () => {}, readDashboardSocket: () => null }, {
  journalRoot: root + '/data/current-budget-journals', startingBalance: 10000,
  maxInMemoryTrades: 100, maxEquityPoints: 100, replayCandlesBefore: 3,
  replayCandlesAfter: 0, maxPendingVisibilityErrors: 20,
});
const ctx = { config: { ...scope, tradingMode: 'PAPER' }, paperTrading: true,
  backtestMode: false, runner: { journalBridge: bridge },
  orderRouter: { normalizeSymbol: symbol => symbol,
    resolveLimitPrice: input => Router.prototype.resolveLimitPrice.call(ruleOwner, input),
    sendOrder: async () => assert.fail('unexpected real order boundary'),
    getExecutionOrder: async () => assert.fail('unexpected broker query'),
    cancelExecutionOrder: async () => assert.fail('unexpected broker cancellation') },
  logTrade: () => {}, notifyTrade: async () => {}, notifyTradeClose: async () => {},
  discordNotifier: { notifyTrade: () => {} }, performanceAnalyzer: { processTrade: () => {} },
  safetyNet: { updateTradeResult: () => {} },
};
const observations = [];
const source = Object.fromEntries(['core/OrderExecutor.js', 'core/StateManager.js',
  'core/OrderRouter.js', 'core/PolicyBuilder.js', 'core/TradeJournalBridge.js',
  'foundation/ConfigLoader.js', 'config/settings.json', 'config/internals.json']
  .map(name => [name, crypto.createHash('sha256').update(fs.readFileSync(name)).digest('hex')]));
console.log('CURRENT_SOURCE ' + JSON.stringify(source));

(async () => {
  for (const action of ['BUY', 'SELL_SHORT']) for (const scenario of ['resting', 'immediate', 'delayed']) {
    now = Date.UTC(2026, 11, 16, 15);
    state.saveBrokerOrder = baseSaveOrder;
    if (scenario === 'delayed') state.saveBrokerOrder = async (...args) => {
      const saved = await baseSaveOrder(...args); now += 121000; return saved;
    };
    assert.equal(state.initializeFreshState(10000, { source: 'synthetic-current-budget' }).success, true);
    let executor = new Executor(ctx);
    const decision = { action, confidence: 80, decisionId: 'price-' + action + '-' + scenario,
      traceId: 'price-' + action + '-' + scenario, signalId: 'price-' + action + '-' + scenario };
    const price = scenario === 'resting' ? (action === 'BUY' ? 130 : 70) : (action === 'BUY' ? 99 : 101);
    const exitContract = exits.createExitContract('OpeningRangeBreakout', { confidence: 0.8 },
      { timeframe: '5m', volatility: 0.5 });
    const orchResult = { winnerStrategy: 'OpeningRangeBreakout', sizingMultiplier: 1,
      exitContract, marketCondition: 'trending', orderTypeHint: 'LIMIT', limitPrice: 100 };
    const plan = executor._buildEntryPlan({ decision, symbol: scope.symbol, timeframe: scope.timeframe,
      price, priceHistory: history, positionSize: 500, currentBalance: 10000,
      currentEquity: 10000, tradeConfidence: 0.8, confidenceMultiplier: 1,
      orchResult, entryVolatility: 0.01 });
    assert.equal(plan.limitPrice, 100);
    assert.ok(plan.orderQuantity > 0);
    const context = { executionPriceEvidence: { symbol: scope.symbol, price, eventTimeMs: now - 1000, source: 'synthetic_broker_mark' }, replayTimestamp: now, decision, symbol: scope.symbol, entryPlan: plan,
      exitPlan: null, exitIntent: null, executionScope: scope,
      positionEffect: positionEffectFromAction(action), traceId: decision.traceId,
      signalId: decision.signalId, price, positionSize: 500, patterns: [],
      indicators: { rsi: 50, trend: action === 'BUY' ? 'up' : 'down' }, traiDecision: null,
      currentBalance: 10000, tradeConfidence: 0.8, confidenceMultiplier: 1, orchResult,
      executionRoute: 'paper', executionVenue: 'paper', marketDataBrokerId: scope.brokerId,
      isWebhookExecutionRoute: false };
    let submission;
    const nativeEvidence = executor._simulatedLimitEvidence.bind(executor);
    executor._simulatedLimitEvidence = (...args) => {
      const result = nativeEvidence(...args);
      if (args[2]) submission = { createdAtMs: args[0].createdAtMs, evidence: structuredClone(result) };
      return result;
    };
    const accepted = await executor._submitSimulatedLimit(context, plan);
    assert.equal(accepted.pending === true, scenario !== 'immediate');
    assert.equal(submission.evidence.submissionPriceEvidence.eventTimeMs, context.executionPriceEvidence.eventTimeMs);
    assert.equal(submission.evidence.submissionPriceEvidence.current, scenario !== 'delayed');
    if (scenario === 'delayed') assert.equal(submission.evidence.submissionPriceEvidence.reason, 'execution_price_stale');
    if (scenario === 'immediate') {
      const trade = state.get('activeTrades').get(accepted.orderId);
      assert.ok(trade); assert.equal(trade.entryPrice, price);
      state.load(); assert.equal(state.get('activeTrades').get(accepted.orderId).entryPrice, price);
      assert.equal(submission.evidence.eventTimeMs, now);
      assert.ok(submission.evidence.eventTimeMs >= submission.createdAtMs);
      observations.push({action, scenario, source: context.executionPriceEvidence, submissionEvidence: submission.evidence, actualEntryPrice: trade.entryPrice, persistedReloadVerified: true});
      continue;
    }
    assert.equal(state.get('activeTrades').size, 0);
    assert.ok(state.getAvailableCapital(100) < 10000);
    state.load();
    executor = new Executor(ctx);
    assert.ok(state.getAvailableCapital(100) < 10000);
    const hit = { ...scope, t: now, etime: now + 300000, v: 100, historyComplete: true,
      ...(action === 'BUY' ? { o: 102, h: 103, l: 99, c: 101 } : { o: 98, h: 101, l: 97, c: 99 }) };
    const result = await executor.reconcileBrokerOrders({ symbol: scope.symbol, candle: hit });
    const trade = state.get('activeTrades').get(accepted.orderId);
    assert.ok(trade, JSON.stringify(result));
    assert.equal(trade.entryOrderQuantity, plan.orderQuantity);
    assert.equal(trade.entryPrice, 100);
    assert.equal(trade.entryStrategy, plan.entryStrategy);
    assert.equal(trade.frozenExitPolicy.policyHash, plan.frozenExitPolicy.policyHash);
    assert.equal(state.getBrokerOrders().filter(order => !order.settled).length, 0);
    const count = state.get('tradeCount');
    await executor.reconcileBrokerOrders({ symbol: scope.symbol, candle: hit });
    assert.equal(state.get('tradeCount'), count);
    assert.equal(state.get('activeTrades').size, 1);
    state.load();
    assert.equal(state.get('activeTrades').get(accepted.orderId).entryOrderQuantity, plan.orderQuantity);
    observations.push({ action, scenario, source: context.executionPriceEvidence, submissionEvidence: submission.evidence, quotedPrice: price, requestedBudget: 500,
      executableLimitPrice: plan.limitPrice, plannedQuantity: plan.orderQuantity,
      plannedNotional: plan.sizeUsd, savedQuantity: trade.entryOrderQuantity,
      savedEntryPrice: trade.entryPrice, owner: trade.entryStrategy,
      policyHash: trade.frozenExitPolicy.policyHash, reloadVerified: true, duplicateFill: false });
  }
  console.log('LIMIT_PRICE_CUSTODY_RECEIPT ' + JSON.stringify({ source, observations,
    configured: { maxPositionSize: Config.get('positionSizing.maxPositionSize'),
      absoluteCapPercent: Config.get('entryLogic.sizing.absoluteCapPercent'),
      maxTotalExposure: Config.get('positionSizing.maxTotalExposure') },
    limits: ['Synthetic paper stock inputs and wall clock; real planner, simulated order owner, state, policy and journal.',
      'No full runner, real broker, natural trigger, customer browser or universal aggregate-exposure proof.'] }));
  process.exit(0);
})().catch(error => { console.error(error.stack); process.exit(1); });
