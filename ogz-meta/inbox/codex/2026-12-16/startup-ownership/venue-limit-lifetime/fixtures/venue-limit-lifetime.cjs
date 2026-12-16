'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const Module = require('node:module');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
require(root + '/test/fixtures/canonical-config-snapshot')();
const pin = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-pin.json'), 'utf8'));
const hash = input => crypto.createHash('sha256').update(input).digest('hex');
assert.equal(hash(pin.baselineExecutor), pin.baselineExecutorSha256);
for (const [name, expected] of Object.entries(pin.candidateSha256)) {
  assert.equal(hash(fs.readFileSync(root + '/' + name)), expected, name + ' source changed');
}
const Config = require(root + '/foundation/ConfigLoader');
const Executor = require(root + '/core/OrderExecutor');
const baselineModule = new Module(root + '/core/OrderExecutor.js', module);
baselineModule.filename = root + '/core/OrderExecutor.js';
baselineModule.paths = Module._nodeModulePaths(root + '/core');
baselineModule._compile(pin.baselineExecutor, baselineModule.filename);
const BaselineExecutor = baselineModule.exports;
const state = require(root + '/core/StateManager').getInstance();
const Router = require(root + '/core/OrderRouter');
const Alpaca = require(root + '/brokers/AlpacaAdapter');
const Kraken = require(root + '/brokers/KrakenIBrokerAdapter');
const Simple = require(root + '/kraken_adapter_simple');
const ecm = require(root + '/core/ExitContractManager').getInstance();
const PolicyBuilder = require(root + '/core/PolicyBuilder');
const { TradeJournalBridge } = require(root + '/core/TradeJournalBridge');
const { positionEffectFromAction } = require(root + '/core/PositionEffect');
const axios = require('axios');
const requests = [];
const receipts = [];
let activeCase = null;
let fixtureNow = Date.parse('2026-12-16T15:00:00Z');
Date.now = () => fixtureNow;
const alpaca = Object.create(Alpaca.prototype);
Object.assign(alpaca, { accountId: 'fixture-alpaca', accountIdSource: 'fixture', executionEvidenceVersion: 1,
  baseUrl: 'https://fixture.invalid', apiKey: 'synthetic', apiSecret: 'synthetic' });
const simple = Object.create(Simple.prototype);
simple.capabilities = { orderTypes: ['market', 'limit'] };
simple.assetPairs = new Map([['XXBTZUSD', { tick_size: '0.1', pair_decimals: 1,
  lot_decimals: 8, ordermin: '0.0001' }]]);
const kraken = Object.create(Kraken.prototype);
Object.assign(kraken, { kraken: simple, accountId: 'fixture-kraken', accountIdSource: 'fixture', executionEvidenceVersion: 1 });
const router = new Router();
router.registerBroker(alpaca, ['TSLA']);
router.registerBroker(kraken, ['BTC-USD']);
const internals = Config.getInternalsFileValue;
function setSyntheticTif(value) {
  Config.getInternalsFileValue = value === null ? internals
    : key => key === 'broker.alpacaOrder.timeInForce' ? value : internals(key);
}

function candle(start, end, touch = true, scope = {}) {
  return { symbol: 'TSLA', brokerId: 'alpaca', timeframe: '5m',
    t: Date.parse(start), etime: Date.parse(end), o: touch ? 100 : 105,
    h: 106, l: touch ? 99 : 103, c: 105, v: 100, historyComplete: true, ...scope };
}
function contextFor(name, created, brokerId = 'alpaca', action = 'BUY') {
  const scope = { symbol: brokerId === 'alpaca' ? 'TSLA' : 'BTC-USD', brokerId,
    accountId: 'fixture-' + brokerId, accountIdSource: 'fixture',
    assetClass: brokerId === 'alpaca' ? 'stocks' : 'crypto', executionMode: 'paper', timeframe: '5m' };
  const exitContract = ecm.createExitContract('OpeningRangeBreakout', { confidence: 0.8 },
    { timeframe: '5m', volatility: 0.5 });
  const frozenExitPolicy = PolicyBuilder.buildForTrade({ strategyName: 'OpeningRangeBreakout',
    configuration: Config.getReceipt(), exitContract, nowMs: created, volatility: 0.5,
    confidence: 0.8, marketCondition: 'trending', entryDirection: action === 'BUY' ? 'long' : 'short' });
  const decision = { action, confidence: 80, decisionId: name, traceId: name, signalId: name };
  const resolution = router.resolveLimitPrice({ symbol: scope.symbol, brokerId,
    side: action === 'BUY' ? 'buy' : 'sell', requestedLimitPrice: 100 });
  assert.equal(resolution.available, true, JSON.stringify(resolution));
  const plan = { ...scope, side: action === 'BUY' ? 'buy' : 'sell', entryStrategy: 'OpeningRangeBreakout',
    sizingMultiplier: 1, exitContract, frozenExitPolicy, orderQuantity: 2,
    quantityUnit: brokerId === 'alpaca' ? 'shares' : 'base', sizeUsd: 200,
    currentEquity: 10000, configuredBasePercent: 0.05, orderType: 'limit',
    limitPrice: resolution.limitPrice, limitPriceResolution: resolution };
  return { replayTimestamp: created, decision, symbol: scope.symbol, entryPlan: plan,
    exitPlan: null, exitIntent: null, executionScope: scope, positionEffect: positionEffectFromAction(action),
    traceId: name, signalId: name, price: action === 'BUY' ? 105 : 95, positionSize: 200, patterns: [],
    indicators: { rsi: 50, trend: action === 'BUY' ? 'up' : 'down' }, traiDecision: null,
    currentBalance: 10000, tradeConfidence: 0.8, confidenceMultiplier: 1, orchResult: null,
    executionRoute: 'simulated', executionVenue: brokerId, marketDataBrokerId: brokerId,
    isWebhookExecutionRoute: false };
}
function executorContext(name, context, paper = false) {
  const bridge = new TradeJournalBridge({ readState: () => state.getState(),
    readReplayHistory: () => ({ ok: true, priceHistory: [] }), readRuntimeScope: () => context.executionScope,
    send: () => {}, emitTrace: () => {}, readDashboardSocket: () => null }, {
    journalRoot: root + '/data/lifetime-journals/' + name, startingBalance: 10000,
    maxInMemoryTrades: 100, maxEquityPoints: 100, replayCandlesBefore: 3,
    replayCandlesAfter: 0, maxPendingVisibilityErrors: 20,
  });
  return { config: { tradingMode: 'PAPER' }, paperTrading: true, backtestMode: !paper,
    backtestFast: true, runner: { journalBridge: bridge }, orderRouter: router,
    logTrade: () => {}, notifyTrade: async () => {}, notifyTradeClose: async () => {},
    discordNotifier: { notifyTrade: () => {} }, performanceAnalyzer: { processTrade: () => {} },
    safetyNet: { updateTradeResult: () => {} } };
}
async function runCase({ name, created = '2026-12-16T15:00:00Z', brokerId = 'alpaca',
  action = 'BUY', Class = Executor, paper = false, marketable = false, tif = null,
  missingRules = false, expectedRejection = null, sessionDate, closeMinute, steps = [] }) {
  assert.equal(state.initializeFreshState(10000, { source: 'lifetime:' + name }).success, true);
  fixtureNow = Date.parse(created);
  setSyntheticTif(tif);
  const context = contextFor(name, fixtureNow, brokerId, action);
  if (marketable) context.price = action === 'BUY' ? 99 : 101;
  if (missingRules) delete context.entryPlan.limitPriceResolution.orderLifetime;
  const ctx = executorContext(name, context, paper);
  let executor = new Class(ctx);
  const accepted = await executor._submitSimulatedLimit(context, context.entryPlan);
  setSyntheticTif(null);
  const observations = [];
  activeCase = { name, accepted, observations, savedOrders: structuredClone(state.getBrokerOrders()) };
  if (expectedRejection) {
    assert.equal(accepted.reason, expectedRejection, JSON.stringify(accepted));
    assert.equal(accepted.orderAccepted, false);
    assert.equal(state.getBrokerOrders().length, 0);
    assert.equal(state.get('activeTrades').size, 0);
    assert.equal(state.getAvailableCapital(100), 10000);
    receipts.push({ name, accepted, observations });
    return;
  }
  assert.equal(accepted.pending, true, name + ': ' + JSON.stringify(accepted));
  assert.equal(state.get('activeTrades').size, 0);
  assert.equal(state.getAvailableCapital(100), 9800);
  const saved = structuredClone(state.getBrokerOrders()[0]);
  if (sessionDate) assert.equal(saved.lifetime.sessionDate, sessionDate, JSON.stringify(saved.lifetime));
  if (closeMinute) assert.equal(saved.lifetime.regularCloseMinute, closeMinute);
  if (Class === Executor) assert.equal(saved.lifetime.timeInForce, brokerId === 'alpaca' ? 'day' : 'GTC');
  for (const step of steps) {
    if (step.now) fixtureNow = Date.parse(step.now);
    if (step.reload) { state.load(); executor = new Executor(ctx); }
    if (step.upgrade) executor = new Executor(ctx);
    if (step.configTif) setSyntheticTif(step.configTif);
    const bar = step.candle ? { ...step.candle, symbol: context.symbol, brokerId } : null;
    const results = await executor.reconcileBrokerOrders({ symbol: context.symbol,
      ...(bar ? { candle: bar } : {}), ...(step.cancel ? { cancelEntry: true } : {}) });
    setSyntheticTif(null);
    const orders = state.getBrokerOrders().filter(order => !order.settled);
    const trades = [...state.get('activeTrades').values()];
    if (step.expect === 'pending') {
      assert.equal(trades.length, 0, name + ': ' + JSON.stringify(results));
      assert.equal(orders.length, 1);
      assert.equal(state.getAvailableCapital(100), 9800);
    } else if (step.expect === 'filled') {
      assert.equal(trades.length, 1, name + ': ' + JSON.stringify(results));
      assert.equal(trades[0].entryPrice, step.fillPrice ?? 100);
      assert.equal(trades[0].entryOrderQuantity, 2);
      assert.equal(trades[0].entryTime, bar.etime);
      assert.equal(orders.length, 0);
    } else {
      assert.equal(step.expect, step.cancel ? 'canceled' : 'expired');
      assert.equal(trades.length, 0, name + ': ' + JSON.stringify(results));
      assert.equal(orders.length, 0, name + ': ' + JSON.stringify(results));
      assert.equal(state.getAvailableCapital(100), 10000);
      assert.deepEqual([...executor.getOccupiedEntrySymbols()], []);
      assert.equal(results[0].reason, 'broker_order_' + step.expect);
    }
    if (step.reason) assert.equal(results[0].reason, step.reason);
    observations.push({ step, results, openOrders: orders.length, positions: trades.length,
      availableCapital: state.getAvailableCapital(100),
      trades: trades.map(trade => ({ entryPrice: trade.entryPrice, quantity: trade.entryOrderQuantity,
        entryTime: trade.entryTime, executionMode: trade.executionMode })) });
  }
  receipts.push({ name, accepted, lifetime: saved.lifetime || null, createdAtMs: saved.createdAtMs, observations });
}

async function nativeWireCases() {
  const payloads = new Map();
  axios.post = async (url, body) => {
    assert.equal(url, 'https://fixture.invalid/v2/orders');
    const data = { ...body, id: 'native-alpaca', status: 'new', filled_qty: '0', filled_avg_price: null,
      updated_at: new Date(fixtureNow).toISOString() };
    requests.push({ broker: 'alpaca', body }); payloads.set(data.id, data);
    return { data };
  };
  axios.get = async url => {
    assert.equal(url, 'https://fixture.invalid/v2/orders/native-alpaca');
    return { data: payloads.get('native-alpaca') };
  };
  simple.makePrivateRequest = async (endpoint, body) => {
    assert.equal(endpoint, '/0/private/AddOrder');
    requests.push({ broker: 'kraken', body }); payloads.set('native-kraken', body);
    return { error: [], result: { txid: ['native-kraken'] } };
  };
  kraken.getOrderStatus = async (_orderId, options) => ({ available: true, orderId: 'native-kraken',
    clientOrderId: options.clientOrderId, symbol: 'BTC-USD', side: 'buy', orderQuantity: 2,
    filledAmount: 0, filledNotional: 0, status: 'open', terminal: false,
    eventTimeMs: fixtureNow, observedAtMs: fixtureNow, evidenceSource: 'synthetic_order_response' });
  for (const brokerId of ['alpaca', 'kraken']) {
    assert.equal(state.initializeFreshState(10000, { source: 'lifetime-native-wire' }).success, true);
    const context = contextFor('native-' + brokerId, Date.parse('2026-12-16T15:00:00Z'), brokerId);
    context.executionScope.executionMode = 'live'; context.entryPlan.executionMode = 'live';
    context.executionRoute = 'broker';
    const ctx = executorContext('native-' + brokerId, context);
    Object.assign(ctx, { executionMode: 'live', paperTrading: false, backtestMode: false });
    const executor = new Executor(ctx);
    // The planned native DAY value must survive a later configuration read.
    setSyntheticTif('gtc');
    const result = await executor._submitBrokerExecution(context, context.entryPlan);
    setSyntheticTif(null);
    assert.equal(result.pending, true, JSON.stringify(result));
    const order = state.getBrokerOrders()[0];
    assert.equal(order.lifetime.timeInForce, brokerId === 'alpaca' ? 'day' : 'GTC');
    if (brokerId === 'alpaca') {
      assert.equal(requests.at(-1).body.time_in_force, 'day');
      assert.equal(Object.hasOwn(requests.at(-1).body, 'extended_hours'), false);
    } else assert.equal(Object.hasOwn(requests.at(-1).body, 'timeinforce'), false);
    receipts.push({ name: 'native_wire_' + brokerId, result, lifetime: order.lifetime, request: requests.at(-1) });
  }
}

(async () => {
  const calendar = require(root + '/foundation/MarketCalendar').getInstance();
  console.log('VENUE_LIMIT_CALENDAR_DIAGNOSTIC ' + JSON.stringify({
    environmentTimeZone: process.env.TZ, options: Config.getInternalsFileValue('marketCalendar'),
    holidays: calendar.getHolidays(2026).filter(item => ['Thanksgiving Day', 'Black Friday'].includes(item.name)),
    november27: { holiday: calendar.checkHoliday(new Date('2026-11-27T12:00:00Z')),
      phase: calendar.getMarketPhase(new Date('2026-11-27T12:00:00Z')) } }));
  const overnight = candle('2026-12-17T14:30:00Z', '2026-12-17T14:35:00Z');
  await runCase({ name: 'baseline_next_day_fill', Class: BaselineExecutor,
    steps: [{ candle: overnight, expect: 'filled' }] });
  for (const action of ['BUY', 'SELL_SHORT']) await runCase({ name: 'day_no_overnight_' + action,
    action, sessionDate: '2026-12-16', closeMinute: 960,
    steps: [{ reload: true, candle: overnight, expect: 'expired' }] });
  for (const action of ['BUY', 'SELL_SHORT']) await runCase({ name: 'closing_bar_fill_' + action,
    action, created: '2026-12-16T20:55:00Z',
    steps: [{ candle: candle('2026-12-16T20:55:00Z', '2026-12-16T21:00:00Z'), expect: 'filled' }] });
  await runCase({ name: 'closing_bar_no_touch', created: '2026-12-16T20:55:00Z',
    steps: [{ candle: candle('2026-12-16T20:55:00Z', '2026-12-16T21:00:00Z', false), expect: 'expired' }] });
  await runCase({ name: 'afterhours_touch_expired',
    steps: [{ candle: candle('2026-12-16T21:00:00Z', '2026-12-16T21:05:00Z'), expect: 'expired' }] });
  await runCase({ name: 'cross_close_candle_not_fill_evidence',
    steps: [{ candle: candle('2026-12-16T20:55:00Z', '2026-12-16T21:05:00Z'), expect: 'expired' }] });
  await runCase({ name: 'premarket_queued', created: '2026-12-16T13:00:00Z', marketable: true,
    sessionDate: '2026-12-16', steps: [
      { candle: candle('2026-12-16T13:00:00Z', '2026-12-16T13:05:00Z'), expect: 'pending' },
      { candle: candle('2026-12-16T14:30:00Z', '2026-12-16T14:35:00Z'), expect: 'filled' }] });
  await runCase({ name: 'after_close_queued', created: '2026-12-16T21:00:00Z', marketable: true,
    sessionDate: '2026-12-17', steps: [
      { candle: candle('2026-12-16T21:00:00Z', '2026-12-16T21:05:00Z'), expect: 'pending' },
      { candle: overnight, expect: 'filled' }] });
  await runCase({ name: 'holiday_then_half_day', created: '2026-11-25T22:00:00Z', marketable: true,
    sessionDate: '2026-11-27', closeMinute: 780, steps: [
      { candle: candle('2026-11-26T15:00:00Z', '2026-11-26T15:05:00Z'), expect: 'pending' },
      { candle: candle('2026-11-27T17:55:00Z', '2026-11-27T18:00:00Z'), expect: 'filled' }] });
  await runCase({ name: 'half_day_after_close', created: '2026-11-27T15:00:00Z',
    sessionDate: '2026-11-27', closeMinute: 780,
    steps: [{ candle: candle('2026-11-27T18:00:00Z', '2026-11-27T18:05:00Z'), expect: 'expired' }] });
  await runCase({ name: 'summer_dst_close', created: '2026-07-07T19:55:00Z',
    sessionDate: '2026-07-07', closeMinute: 960,
    steps: [{ candle: candle('2026-07-07T19:55:00Z', '2026-07-07T20:00:00Z'), expect: 'filled' }] });
  await runCase({ name: 'spring_dst_weekend_queue', created: '2026-03-06T22:00:00Z', marketable: true,
    sessionDate: '2026-03-09', steps: [
      { candle: candle('2026-03-09T13:25:00Z', '2026-03-09T13:30:00Z'), expect: 'pending' },
      { candle: candle('2026-03-09T13:30:00Z', '2026-03-09T13:35:00Z'), expect: 'filled' }] });
  await runCase({ name: 'delayed_final_paper_bar', paper: true, created: '2026-12-16T20:55:00Z', steps: [
    { now: '2026-12-16T21:05:00Z', expect: 'pending' },
    { candle: candle('2026-12-16T20:55:00Z', '2026-12-16T21:00:00Z'), expect: 'filled' }] });
  await runCase({ name: 'replay_ignores_wall_clock', created: '2025-12-16T15:00:00Z', steps: [
    { now: '2026-12-16T23:00:00Z', expect: 'pending' },
    { candle: candle('2025-12-16T20:55:00Z', '2025-12-16T21:00:00Z', false), expect: 'expired' }] });
  await runCase({ name: 'frozen_day_after_config_change', steps: [
    { configTif: 'gtc', candle: overnight, expect: 'expired' }] });
  await runCase({ name: 'kraken_continuous_weekend', brokerId: 'kraken', created: '2026-12-18T21:00:00Z',
    steps: [{ candle: candle('2026-12-19T04:00:00Z', '2026-12-19T04:05:00Z'), expect: 'filled' }] });
  await runCase({ name: 'unsupported_configured_tif', tif: 'gtc', expectedRejection: 'simulated_limit_lifetime_unsupported' });
  await runCase({ name: 'missing_venue_contract', missingRules: true, expectedRejection: 'simulated_limit_lifetime_unavailable' });
  await runCase({ name: 'legacy_order_without_lifetime', Class: BaselineExecutor, steps: [
    { upgrade: true, candle: overnight, expect: 'pending', reason: 'simulated_limit_lifetime_unavailable' },
    { cancel: true, expect: 'canceled' }] });
  await nativeWireCases();
  console.log('VENUE_LIMIT_LIFETIME_RESULT ' + JSON.stringify({ assertions: 'passed',
    baselineTree: pin.baselineTree, baselineExecutorSha256: pin.baselineExecutorSha256,
    sources: pin.candidateSha256, cases: receipts, requests, actualNetworkCalls: 0,
    limits: ['Real owner methods, StateManager persistence/accounting and TradeJournalBridge; synthetic OHLC and provider responses.',
      'DAY expiry follows ordered candle evidence; absent final feed evidence retains a visible reservation.',
      'Bar simulation is not exchange queue, intra-bar execution, actual provider acceptance or bot activation proof.',
      'Working Executor includes inherited sizing edits; fixture plans use explicit synthetic quantity and do not certify sizing.'] }));
  process.exit(0);
})().catch(error => {
  console.error('VENUE_LIMIT_LIFETIME_PARTIAL_RESULT ' + JSON.stringify({
    assertions: 'failed', error: error.message, sources: pin.candidateSha256, cases: receipts, activeCase }));
  console.error(error.stack); process.exit(1);
});
