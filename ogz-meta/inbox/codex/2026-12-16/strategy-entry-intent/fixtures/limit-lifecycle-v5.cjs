'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
fs.writeFileSync(__dirname + '/synthetic.env', 'ALPACA_API_KEY=fixture\nALPACA_API_SECRET=fixture\nKRAKEN_API_KEY=fixture\nKRAKEN_API_SECRET=fixture\nWEBSOCKET_AUTH_TOKEN=fixture\n');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = __dirname + '/synthetic.env';
const Config = require(root + '/foundation/ConfigLoader');
Config.load({ role: 'bot', silent: true });
const Executor = require(root + '/core/OrderExecutor');
const OrderRouter = require(root + '/core/OrderRouter');
const AlpacaAdapter = require(root + '/brokers/AlpacaAdapter');
const limitOwner = {
  _normalizeBrokerName: OrderRouter.prototype._normalizeBrokerName,
  getBrokerForSymbol: () => ({ getBrokerName: () => 'alpaca',
    getLimitPriceRules: (symbol, price) => AlpacaAdapter.prototype.getLimitPriceRules.call(
      { toBrokerSymbol: asset => asset }, symbol, price) }),
};
const state = require(root + '/core/StateManager').getInstance();
const ecm = require(root + '/core/ExitContractManager').getInstance();
const PolicyBuilder = require(root + '/core/PolicyBuilder');
const { TradeJournalBridge } = require(root + '/core/TradeJournalBridge');
const { positionEffectFromAction } = require(root + '/core/PositionEffect');
const now = Date.UTC(2026, 11, 16, 15);
let sends = 0;
const scope = { symbol: 'TSLA', brokerId: 'alpaca', accountId: 'synthetic-limit',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper', timeframe: '5m' };
const bridge = new TradeJournalBridge({ readState: () => state.getState(),
  readReplayHistory: () => ({ ok: true, priceHistory: [] }), readRuntimeScope: () => scope,
  send: () => {}, emitTrace: () => {}, readDashboardSocket: () => null }, {
  journalRoot: root + '/data/limit-fixture-journals', startingBalance: 10000,
  maxInMemoryTrades: 100, maxEquityPoints: 100, replayCandlesBefore: 3,
  replayCandlesAfter: 0, maxPendingVisibilityErrors: 20,
});
const ctx = { config: { tradingMode: 'PAPER' }, paperTrading: true, backtestMode: true,
  backtestFast: true, runner: { journalBridge: bridge },
  orderRouter: { normalizeSymbol: symbol => symbol,
    sendOrder: async () => { sends++; assert.fail('simulation sent a broker order'); },
    getExecutionOrder: async () => assert.fail('simulation queried a broker order'),
    cancelExecutionOrder: async () => assert.fail('simulation canceled a broker order') },
  logTrade: () => {}, notifyTrade: async () => {}, notifyTradeClose: async () => {},
  discordNotifier: { notifyTrade: () => {} }, performanceAnalyzer: { processTrade: () => {} },
  safetyNet: { updateTradeResult: () => {} },
};
let executor = new Executor(ctx);
function makeContext(action, limitPrice, id) {
  const exitContract = ecm.createExitContract('OpeningRangeBreakout', { confidence: 0.8 },
    { timeframe: '5m', volatility: 0.5 });
  const frozenExitPolicy = PolicyBuilder.buildForTrade({ strategyName: 'OpeningRangeBreakout',
    configuration: Config.getReceipt(), exitContract, nowMs: now, volatility: 0.5,
    confidence: 0.8, marketCondition: 'trending', entryDirection: action === 'BUY' ? 'long' : 'short' });
  const decision = { action, confidence: 80, decisionId: id, traceId: id, signalId: id };
  const price = action === 'BUY' ? limitPrice + 5 : limitPrice - 5;
  const plan = { ...scope, side: action === 'BUY' ? 'buy' : 'sell', entryStrategy: 'OpeningRangeBreakout',
    sizingMultiplier: 1, exitContract, frozenExitPolicy, orderQuantity: 2, quantityUnit: 'shares',
    sizeUsd: 2 * limitPrice, currentEquity: 10000, configuredBasePercent: 0.05,
    orderType: 'limit', limitPrice,
    limitPriceResolution: OrderRouter.prototype.resolveLimitPrice.call(limitOwner, {
      symbol: scope.symbol, side: action === 'BUY' ? 'buy' : 'sell',
      requestedLimitPrice: limitPrice, brokerId: scope.brokerId }) };
  return { replayTimestamp: now, decision, symbol: scope.symbol, entryPlan: plan,
    exitPlan: null, exitIntent: null, executionScope: scope, positionEffect: positionEffectFromAction(action),
    traceId: id, signalId: id, price, positionSize: plan.sizeUsd, patterns: [],
    indicators: { rsi: 50, trend: action === 'BUY' ? 'up' : 'down' }, traiDecision: null,
    currentBalance: 10000, tradeConfidence: 0.8, confidenceMultiplier: 1, orchResult: null,
    executionRoute: 'paper', executionVenue: 'paper', marketDataBrokerId: scope.brokerId,
    isWebhookExecutionRoute: false };
}
function candle(o, h, l, c, changes = {}) {
  return { ...scope, t: now, etime: now + 300000, o, h, l, c, v: 100,
    historyComplete: true, ...changes };
}
const observations = [];
(async () => {
  for (const action of ['BUY', 'SELL_SHORT']) {
    assert.equal(state.initializeFreshState(10000, { source: 'synthetic-limit' }).success, true);
    const context = makeContext(action, 100, 'fixture-' + action);
    const accepted = await executor._submitSimulatedLimit(context, context.entryPlan);
    assert.equal(accepted.pending, true);
    assert.equal(state.get('activeTrades').size, 0);
    assert.equal(state.getAvailableCapital(100), 9800);
    assert.deepEqual([...executor.getOccupiedEntrySymbols()], ['TSLA']);
    const hit = action === 'BUY' ? candle(102, 103, 99, 101) : candle(98, 101, 97, 99);
    for (const invalid of [{ ...hit, t: now - 300000 }, { ...hit, symbol: 'NVDA' },
      { ...hit, brokerId: 'kraken' }]) {
      await executor.reconcileBrokerOrders({ symbol: 'TSLA', candle: invalid });
      assert.equal(state.get('activeTrades').size, 0);
    }
    const untouched = action === 'BUY' ? candle(105, 106, 102, 103) : candle(95, 98, 94, 97);
    await executor.reconcileBrokerOrders({ symbol: 'TSLA', candle: untouched });
    assert.equal(state.get('activeTrades').size, 0);
    state.load(); executor = new Executor(ctx);
    assert.equal(state.getBrokerOrders().filter(order => !order.settled).length, 1);
    const results = await executor.reconcileBrokerOrders({ symbol: 'TSLA', candle: hit });
    assert.notEqual(results[0]?.reason, 'broker_execution_processing_failed', JSON.stringify(results));
    const trade = state.get('activeTrades').get(accepted.orderId);
    assert.ok(trade, JSON.stringify(results));
    assert.equal(trade.entryPrice, 100);
    assert.equal(trade.entryOrderQuantity, 2);
    assert.equal(trade.entryTime, now + 300000);
    assert.equal(trade.entryStrategy, 'OpeningRangeBreakout');
    assert.equal(trade.frozenExitPolicy.policyHash, context.entryPlan.frozenExitPolicy.policyHash);
    assert.equal(state.getBrokerOrders().filter(order => !order.settled).length, 0);
    const count = state.get('tradeCount');
    await executor.reconcileBrokerOrders({ symbol: 'TSLA', candle: hit });
    assert.equal(state.get('tradeCount'), count);
    observations.push({ action, acceptedPending: true, reservedCapital: 200, fillPrice: trade.entryPrice,
      fillTime: trade.entryTime, shares: trade.entryOrderQuantity, strategy: trade.entryStrategy,
      repeatedObservationDidNotDuplicate: true, reloadPreservedOrder: true });
  }
  assert.equal(state.initializeFreshState(10000, { source: 'synthetic-limit-cancel' }).success, true);
  const cancel = makeContext('BUY', 100, 'fixture-cancel');
  await executor._submitSimulatedLimit(cancel, cancel.entryPlan);
  await executor.reconcileBrokerOrders({ symbol: 'TSLA', cancelEntry: true });
  assert.equal(state.get('activeTrades').size, 0);
  assert.equal(state.getBrokerOrders().length, 0);
  assert.equal(state.getAvailableCapital(100), 10000);
  const immediate = makeContext('BUY', 100, 'fixture-immediate'); immediate.price = 99;
  const filled = await executor._submitSimulatedLimit(immediate, immediate.entryPlan);
  assert.equal(filled.success, true, JSON.stringify(filled));
  assert.equal([...state.get('activeTrades').values()][0].entryPrice, 99);
  assert.equal(sends, 0);
  const source = Object.fromEntries(['core/OrderExecutor.js', 'core/StateManager.js', 'core/TradeJournalBridge.js']
    .map(file => [file, crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')]));
  console.log('LIMIT_LIFECYCLE_RECEIPT ' + JSON.stringify({ source, observations,
    cancellationReleasedReservation: true, marketableLimitReceivedPriceImprovement: true,
    brokerCalls: sends, limits: ['Synthetic native OHLC. Bar-based simulation is not exchange queue or intrabar fill evidence.',
      'Actual executor, state, policy and journal methods; no full running bot activation.'] }));
  process.exit(0);
})().catch(error => { console.error(error.stack); process.exit(1); });
