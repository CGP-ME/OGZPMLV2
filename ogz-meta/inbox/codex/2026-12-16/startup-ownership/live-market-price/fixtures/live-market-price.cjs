'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const Module = require('node:module');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
require(root + '/test/fixtures/canonical-config-snapshot')();
const pin = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-pin.json'), 'utf8'));
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
assert.equal(sha(pin.baseline), pin.baselineSha256);
assert.equal(sha(fs.readFileSync(root + '/core/SessionRouter.js')), pin.candidateSha256);
for (const [name, expected] of Object.entries(pin.consumerSha256)) {
  assert.equal(sha(fs.readFileSync(root + '/' + name)), expected, name + ' changed after pinning');
}
const baselineModule = new Module(root + '/core/SessionRouter.js', module);
baselineModule.filename = root + '/core/SessionRouter.js';
baselineModule.paths = Module._nodeModulePaths(root + '/core');
baselineModule._compile(pin.baseline, baselineModule.filename);
const BaselineRouter = baselineModule.exports;
const SessionRouter = require(root + '/core/SessionRouter');
const Executor = require(root + '/core/OrderExecutor');
const state = require(root + '/core/StateManager').getInstance();
const Config = require(root + '/foundation/ConfigLoader');
const TransitionStore = require(root + '/core/session-router/TransitionStore');
const ecm = require(root + '/core/ExitContractManager').getInstance();
const PolicyBuilder = require(root + '/core/PolicyBuilder');
const receipts = [];
let activeCapture;
const applyFill = state.applyFill.bind(state);
state.applyFill = async fill => {
  activeCapture.fills.push(structuredClone(fill));
  const result = await applyFill(fill);
  activeCapture.applied.push(structuredClone(result));
  return result;
};

async function runCase({ name, Router = SessionRouter, mode = 'live', action = 'BUY',
  brokerId = 'alpaca', route = mode === 'live' ? 'broker' : 'simulated', stale = true,
  missingPrice = false, executorOverrides = {}, missingExecutorContext = false,
  pending = false, partial = false, thrown = false, recovery = false, expectedClosed = false,
  expectedReason = null, expectedRecovery = false }) {
  assert.equal(state.initializeFreshState(10000, { source: 'isolated_native_exit_price' }).success, true);
  state.state.lastPrices.clear();
  state.state.lastPriceTimes.clear();
  const now = Date.now();
  const stock = brokerId === 'alpaca';
  const scope = { brokerId, accountId: 'fixture-' + brokerId, accountIdSource: 'fixture',
    assetClass: stock ? 'stocks' : 'crypto', executionMode: mode,
    symbol: stock ? 'TSLA' : 'BTC-USD', timeframe: '15m' };
  const quantity = stock ? 2 : 0.02;
  const quantityUnit = stock ? 'shares' : 'base';
  const entryPrice = stock ? 100 : 10000;
  const referencePrice = stock ? 99 : 9900;
  const actualFillPrice = action === 'BUY' ? entryPrice * 1.05 : entryPrice * 0.95;
  const exitContract = ecm.createExitContract('BreakRetest', { confidence: 0.8 },
    { timeframe: scope.timeframe, volatility: 0.5 });
  const frozenExitPolicy = PolicyBuilder.buildForTrade({ strategyName: 'BreakRetest',
    configuration: Config.getReceipt(), exitContract, nowMs: now, volatility: 0.5,
    confidence: 0.8, marketCondition: 'trending', entryDirection: action === 'BUY' ? 'long' : 'short' });
  const opened = await state.openPosition(quantity * entryPrice, entryPrice, {
    ...scope, orderId: name, action, direction: action === 'BUY' ? 'long' : 'short',
    entryStrategy: 'BreakRetest', executionRoute: route, executionVenue: brokerId,
    entryOrderQuantity: quantity, remainingOrderQuantity: quantity,
    entryOrderQuantityUnit: quantityUnit, remainingOrderQuantityUnit: quantityUnit,
    exitContract, frozenExitPolicy });
  assert.equal(opened.success, true, JSON.stringify(opened));
  if (!missingPrice) state.updateLastPrice(scope.symbol, referencePrice, stale ? now - 7200000 : now - 1000);
  const capture = { requests: [], fills: [], applied: [], journal: [], dispatched: 0 };
  activeCapture = capture;
  const executorContext = { executionMode: mode, backtestMode: false,
    paperTrading: mode === 'paper', backtestFast: true,
    config: { executionMode: mode, tradingMode: mode.toUpperCase() },
    webhookAdapter: { enabled: false },
    orderRouter: {
      normalizeSymbol: symbol => symbol,
      executionOrderOwner: () => ({ available: true }),
      sendOrder: async request => {
        capture.requests.push(structuredClone({ ...request, options: { ...request.options, signal: undefined } }));
        return { success: true, orderId: name + '-broker-order' };
      },
      getExecutionOrder: async order => ({ available: true, clientOrderId: order.clientOrderId,
        orderId: name + '-broker-order', brokerId, accountId: scope.accountId,
        symbol: scope.symbol, side: action === 'BUY' ? 'sell' : 'buy',
        orderQuantity: quantity, filledAmount: pending ? 0 : partial ? quantity / 2 : quantity,
        filledNotional: pending ? 0 : (partial ? quantity / 2 : quantity) * actualFillPrice,
        status: pending ? 'open' : partial ? 'partially_filled' : 'filled', terminal: !pending && !partial,
        eventTimeMs: now, observedAtMs: now, evidenceSource: 'synthetic_broker_order' }),
    },
    runner: { journalBridge: { recordExit: record => { capture.journal.push(record); return true; } } },
    logTrade: () => {}, notifyTrade: async () => {}, notifyTradeClose: async () => {},
    discordNotifier: { notifyTrade: () => {} }, performanceAnalyzer: { processTrade: () => {} },
    ...executorOverrides,
  };
  const executor = new Executor(executorContext);
  const store = new TransitionStore({ dir: fs.mkdtempSync(path.join(os.tmpdir(), 'native-price-')),
    clock: () => now, staleLockMs: 60000 });
  store.recordTransitionEvent('SESSION_TARGET_ACTIVATED', { transitionId: name + '-prior',
    epoch: 1, activeSession: stock ? 'stocks' : 'crypto', runtimeScope: scope });
  if (recovery) store.markRecoveryRequired('fixture original recovery');
  const router = new Router({ mode: 'scheduled', stockSymbols: ['TSLA'], cryptoSymbols: ['BTC-USD'],
    checkIntervalMs: 60000, clock: () => now, forceCloseOnSessionEnd: true, transitionStore: store });
  router.stateManager = state;
  router.activeSession = stock ? 'stocks' : 'crypto';
  router.ctx = { config: { executionMode: mode, dataFeed: Config.get('dataFeed') },
    orderExecutor: missingExecutorContext ? {} : executor };
  router.executeTrade = async (...args) => {
    capture.dispatched++;
    if (thrown) throw new Error('fixture unknown execution outcome');
    return executor.executeTrade(...args);
  };
  const result = await router._forceCloseSourceTradesThroughExecution({ transitionId: name,
    epoch: 1, from: router.activeSession, to: stock ? 'crypto' : 'stocks' }, router.activeSession);
  const remaining = state.get('activeTrades').size;
  assert.equal(remaining, expectedClosed ? 0 : 1, JSON.stringify({ name, result, capture }));
  assert.equal(result.closed.length, expectedClosed ? 1 : 0, JSON.stringify(result));
  if (expectedReason) assert.equal(result.failures[0]?.reason, expectedReason, JSON.stringify(result));
  assert.equal(store.readStatus().recoveryRequired, expectedRecovery, JSON.stringify(store.readStatus()));
  if (!expectedClosed && !pending && !partial && !thrown) {
    assert.equal(capture.dispatched, 0, 'price rejection dispatched an execution');
    assert.equal(capture.requests.length, 0);
    assert.equal(capture.fills.length, 0);
    assert.equal(store.readEvents().some(event => event.event === 'SESSION_SOURCE_FLAT_FAILED'), false);
  }
  if (partial) {
    assert.equal(capture.dispatched, 1);
    assert.equal(capture.requests.length, 1);
    assert.equal(capture.requests[0].amount, quantity);
    assert.equal(capture.requests[0].type, 'market');
    assert.equal(capture.requests[0].price, null);
    assert.equal(capture.fills[0].filledQuantity, quantity / 2);
    assert.equal(capture.fills[0].fillPrice, actualFillPrice);
    assert.equal(state.get('activeTrades').get(name).remainingOrderQuantity, quantity / 2);
    assert.equal(result.failures[0].executionAttempted, true);
    assert.equal(result.failures[0].executionResult.success, true);
    assert.equal(result.failures[0].executionResult.price, actualFillPrice);
  }
  if (expectedClosed) {
    assert.equal(capture.dispatched, 1);
    assert.equal(capture.fills.length, 1);
    assert.equal(capture.applied[0].success, true, JSON.stringify(capture.applied));
    assert.equal(capture.fills[0].filledQuantity, quantity);
    assert.equal(result.closed[0].referencePrice, referencePrice);
    assert.equal(result.closed[0].exitPriceEvidence.current, !stale);
    const expectedPrice = mode === 'live' ? actualFillPrice
      : referencePrice * (action === 'BUY' ? 1 - Config.get('fees.slippage') : 1 + Config.get('fees.slippage'));
    assert.equal(capture.fills[0].fillPrice, expectedPrice);
    assert.equal(result.closed[0].executionResult.price, expectedPrice);
    assert.equal(capture.journal[0].exitPrice, expectedPrice);
    if (mode === 'live') {
      assert.equal(capture.requests.length, 1);
      assert.equal(capture.requests[0].type, 'market');
      assert.equal(capture.requests[0].price, null);
      assert.equal(capture.requests[0].amount, quantity);
      assert.equal(result.closed[0].executionResult.brokerFillConfirmed, true);
    } else assert.equal(capture.requests.length, 0);
  }
  receipts.push({ name, result, referencePrice: missingPrice ? null : referencePrice,
    remainingPositions: remaining, dispatched: capture.dispatched, requests: capture.requests,
    fills: capture.fills, applied: capture.applied, journalExitPrices: capture.journal.map(row => row.exitPrice),
    transitionStatus: store.readStatus(), transitionEvents: store.readEvents().map(event => event.event) });
}

(async () => {
  await runCase({ name: 'baseline_live_stale', Router: BaselineRouter, expectedReason: 'current_exit_price_unavailable' });
  for (const brokerId of ['alpaca', 'kraken']) for (const action of ['BUY', 'SELL_SHORT']) {
    await runCase({ name: `${brokerId}_${action}_live_stale`, brokerId, action, expectedClosed: true });
  }
  await runCase({ name: 'paper_stale', mode: 'paper', expectedReason: 'current_exit_price_unavailable' });
  await runCase({ name: 'paper_current', mode: 'paper', stale: false, expectedClosed: true });
  await runCase({ name: 'live_missing_price', missingPrice: true, expectedReason: 'exit_reference_price_unavailable' });
  await runCase({ name: 'live_label_actual_paper', executorOverrides: { paperTrading: true }, expectedReason: 'current_exit_price_unavailable' });
  await runCase({ name: 'live_label_actual_replay', executorOverrides: { backtestMode: true }, expectedReason: 'current_exit_price_unavailable' });
  await runCase({ name: 'live_webhook', executorOverrides: { webhookAdapter: { enabled: true } }, expectedReason: 'current_exit_price_unavailable' });
  await runCase({ name: 'saved_route_unsupported', route: 'unknown', expectedReason: 'current_exit_price_unavailable' });
  await runCase({ name: 'missing_executor_context', missingExecutorContext: true, expectedReason: 'current_exit_price_unavailable' });
  await runCase({ name: 'live_pending_order', pending: true, expectedReason: 'source_exit_not_complete', expectedRecovery: true });
  await runCase({ name: 'live_partial_fill', partial: true, expectedReason: 'source_exit_not_complete', expectedRecovery: true });
  await runCase({ name: 'execution_throw', thrown: true, expectedReason: 'fixture unknown execution outcome', expectedRecovery: true });
  await runCase({ name: 'prior_recovery_paper_stale', mode: 'paper', recovery: true,
    expectedReason: 'current_exit_price_unavailable', expectedRecovery: true });
  const sources = Object.fromEntries(['core/SessionRouter.js', 'core/OrderExecutor.js', 'core/StateManager.js',
    'core/session-router/TransitionStore.js', 'run-empire-v2.js'].map(name => [name, sha(fs.readFileSync(root + '/' + name))]));
  console.log('LIVE_MARKET_PRICE_RESULT ' + JSON.stringify({ assertions: 'passed', baselineTree: pin.baselineTree,
    baselineSha256: pin.baselineSha256, sources, cases: receipts, actualNetworkCalls: 0,
    limits: ['Synthetic broker responses and journal sink; real executor planning, dispatch, reconciliation, completion and StateManager.applyFill/persistence.',
      'No real broker acceptance, operator-state mutation, or runtime activation.'] }));
  process.exit(0);
})().catch(error => { console.error(error.stack); process.exit(1); });
