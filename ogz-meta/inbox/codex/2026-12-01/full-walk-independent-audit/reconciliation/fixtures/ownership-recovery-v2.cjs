'use strict';
// Version 2 corrects synthetic adapter order methods and cancel receipt shape; v1 is retained.
// Independent research fixture. All accounts, trades, transport and clocks are synthetic.
// The only production imports below run behind the required namespace assertion.
const path = require('path');
const fs = require('fs');
const assert = require('assert/strict');
const ROOT = process.cwd();
require(path.join(ROOT, 'test/helpers/require-isolation.cjs'))();
const internals = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/internals.json'), 'utf8'));
const at = (object, key) => key.split('.').reduce((value, part) => value?.[part], object);
const syntheticConfig = { fees: { model: 'percent', makerFee: 0.001, takerFee: 0.001, totalRoundTrip: 0.002, perShare: 0, minOrderFee: 0 } };
function stub(relative, exports) {
  const id = require.resolve(path.join(ROOT, relative));
  require.cache[id] = { id, filename: id, loaded: true, exports };
}
stub('foundation/ConfigLoader.js', {
  getInternalsFileValue: key => at(internals, key),
  get: key => at(syntheticConfig, key),
});
const traces = [];
stub('core/TraceSpine.js', { createTraceId: () => 'synthetic-trace', emitTrace: (_ctx, name, fields) => traces.push({ name, ...fields }) });
let minuteOfDay = 945;
stub('foundation/MarketCalendar.js', {
  getNYTimeParts: () => ({ minuteOfDay }),
  getMarketPhase: () => ({ phase: 'rth', isRTH: true, rthCloseMinute: 960 }),
});
function newState() {
  return {
    state: { activeTrades: new Map(), brokerOrders: [], paused: false, symbolHalts: {} },
    get(key) { return this.state[key]; },
    getState() { return this.state; },
    getLastPrice() { return 100; },
    isPaused() { return this.state.paused; },
    async pauseTrading(reason, options) { this.state.paused = true; this.state.pauseReason = reason; this.state.pauseOptions = options; return { success: true }; },
    async updateState(patch) { Object.assign(this.state, patch); return { success: true }; },
    async haltSymbol(symbol, reason, info) { this.state.symbolHalts[symbol] = { reason, ...info }; return { success: true }; },
    isSymbolHalted(symbol, code) { return this.state.symbolHalts[symbol]?.code === code; },
    async resetSymbolHalt(symbol) { delete this.state.symbolHalts[symbol]; return { success: true }; },
    getBrokerOrders() { return this.state.brokerOrders; },
    async saveBrokerOrder(order) { this.state.brokerOrders.push(order); return { success: true }; },
    async updateBrokerOrder(id, patch) { const order = this.state.brokerOrders.find(item => item.clientOrderId === id); if (!order) return { success: false }; Object.assign(order, patch); return { success: true }; },
  };
}
let currentState = newState();
stub('core/StateManager.js', { getInstance: () => currentState });
const SessionRouter = require(path.join(ROOT, 'core/SessionRouter.js'));
const TransitionStore = require(path.join(ROOT, 'core/session-router/TransitionStore.js'));
const TtpCutoffEnforcer = require(path.join(ROOT, 'core/TtpCutoffEnforcer.js'));
const OrderRouter = require(path.join(ROOT, 'core/OrderRouter.js'));
const { buildBotStateFrame } = require(path.join(ROOT, 'core/BotStateFrame.js'));
const NOW = Date.parse('2026-12-01T20:50:00Z');
let storeSequence = 0;
const trade = () => ({ orderId: 'synthetic-trade-1', symbol: 'TSLA', timeframe: '1m', action: 'BUY', direction: 'long', assetClass: 'stocks', brokerId: 'alpaca', accountId: 'synthetic-paper-account', executionMode: 'paper', executionRoute: 'simulated', entryPrice: 100, entryTime: NOW - 600000, remainingOrderQuantity: 2, remainingOrderQuantityUnit: 'shares', sizeUsd: 200 });
function broker(brokerId = 'alpaca') {
  return { id: brokerId, config: { mode: 'paper' }, executionEvidenceVersion: 1,
    getBrokerName: () => brokerId,
    getAccountIdentity: () => ({ brokerId, accountId: 'synthetic-paper-account', accountIdSource: 'broker:synthetic' }),
    getPositions: async () => [], getOpenOrders: async () => [], getBalance: async () => ({ USD: 5000 }),
  };
}
function router(state, extra = {}) {
  currentState = state;
  const store = new TransitionStore({ dir: path.join('/tmp', `independent-transition-${++storeSequence}`), staleLockMs: 60000, clock: () => NOW, ownerId: 'synthetic-owner' });
  const instance = new SessionRouter({ mode: 'static', staticSession: 'stocks', checkIntervalMs: 1000, forceCloseOnSessionEnd: true, stockSymbols: ['TSLA'], cryptoSymbols: ['BTC-USD'], clock: () => NOW, transitionStore: store, ...extra });
  instance.wire(broker('kraken'), broker('alpaca'), null, () => {}, { candleTimeframe: '1m', observationTimeframes: [], evaluationTimeframes: ['1m'], config: { executionMode: 'paper' }, riskManager: { reportExternalLedgerDelta: () => ({ comparable: false, reason: 'synthetic-paper' }) } });
  return instance;
}
const cutoffState = { enabled: true, liquidationEnabled: true, currentDateET: '2026-12-01', currentMinuteET: 950, cutoffMinute: 950, phase: 'rth', blocksNewEntries: true, inLiquidationWindow: true };
const logger = { log: (...args) => console.log(...args), warn: (...args) => console.warn(...args), error: (...args) => console.error(...args) };
const results = [];
async function run(name, fn) {
  try { const receipt = await fn(); results.push({ name, status: 'observed', receipt }); console.log('RECEIPT ' + JSON.stringify(results.at(-1))); }
  catch (error) { results.push({ name, status: 'fixture_failed', error: error.stack }); console.error('FIXTURE_FAILURE ' + JSON.stringify(results.at(-1))); }
}
(async () => {
  await run('wind_down_15_versus_5_minutes', async () => {
    const state = newState(); state.state.activeTrades.set('synthetic-trade-1', trade());
    const actions = [];
    const instance = router(state, { getExitPrice: () => 100, executeTrade: async decision => { actions.push(decision); state.state.activeTrades.delete(decision.tradeId); } });
    instance.activeSession = 'stocks'; instance.activeBroker = instance.alpacaAdapter;
    minuteOfDay = 945;
    await instance._handleWindDownCountdown(new Date(NOW), { isRTH: true, rthCloseMinute: 960 });
    const fifteen = { phase: instance.windDownPhase, actions: actions.length, activeTrades: state.state.activeTrades.size, paused: state.isPaused() };
    assert.equal(fifteen.phase, 'warn'); assert.equal(fifteen.actions, 0);
    minuteOfDay = 955;
    await instance._handleWindDownCountdown(new Date(NOW + 300000), { isRTH: true, rthCloseMinute: 960 });
    const five = { phase: instance.windDownPhase, actions: actions.length, activeTrades: state.state.activeTrades.size, flattened: instance.windDownFlattenComplete };
    assert.equal(five.actions, 1); assert.equal(five.activeTrades, 0);
    return { fifteen, five, actions };
  });
  await run('paper_restore_scope_and_pending_exit', async () => {
    const state = newState(); const instance = router(state); const item = trade();
    instance.transitionStore.recordTransitionEvent('SESSION_TARGET_ACTIVATED', { from: 'startup', to: 'stocks', activeSession: 'stocks', epoch: 1, runtimeScope: { brokerId: 'alpaca', accountId: item.accountId, executionMode: 'paper', assetClass: 'stocks' } });
    const context = { from: 'startup', to: 'stocks', timeframe: '1m' };
    const normal = instance._paperStartupRestoreCheck(context, { accountId: item.accountId }, [[item.orderId, item]]);
    const pendingExit = instance._paperStartupRestoreCheck(context, { accountId: item.accountId }, [[item.orderId, { ...item, pendingExitIntent: { intentId: 'synthetic-pending-exit' } }]]);
    const wrongAccount = instance._paperStartupRestoreCheck(context, { accountId: 'synthetic-other-account' }, [[item.orderId, item]]);
    assert.equal(normal.eligible, true); assert.equal(pendingExit.eligible, false); assert.equal(wrongAccount.eligible, false);
    return { normal, pendingExit, wrongAccount };
  });
  await run('startup_open_order_hold_before_execution_recovery', async () => {
    const state = newState(); state.state.brokerOrders.push({ clientOrderId: 'synthetic-pending-broker-order' });
    const instance = router(state);
    instance.alpacaAdapter.getOpenOrders = async () => [{ orderId: 'synthetic-accepted-order', symbol: 'TSLA', side: 'buy', amount: 2, status: 'open' }];
    const outcome = await instance.start();
    assert.equal(outcome.started, false); assert.equal(instance.failedSafeMode, true);
    assert.match(outcome.reason, /open orders=1/);
    return { outcome, paused: state.isPaused(), storeStatus: instance.transitionStore.readStatus(), durablePendingOrders: state.state.brokerOrders.length };
  });
  await run('paper_startup_accepts_real_positions_when_local_flat', async () => {
    const state = newState(); const instance = router(state);
    instance.alpacaAdapter.getPositions = async () => [{ symbol: 'MSFT', size: 7, side: 'long' }];
    const snapshots = await instance._reconcileBrokerRestBeforeActivation(null, instance.alpacaAdapter, { transitionId: 'synthetic-startup', epoch: 1, from: 'startup', to: 'stocks', timeframe: '1m' });
    assert.equal(snapshots.target.openPositions.length, 1);
    assert.equal(instance.transitionStore.readStatus().state, 'BROKER_RECONCILED');
    return { acceptedExternalPositionCount: snapshots.target.openPositions.length, brokerOrders: snapshots.target.openOrders, sourceMethodOnly: true };
  });
  await run('paper_cutoff_compares_simulation_with_broker_book', async () => {
    const state = newState(); state.state.activeTrades.set('synthetic-trade-1', trade()); const calls = [];
    const enforcer = new TtpCutoffEnforcer({ evalRuleEngine: { getTtpMarketTimeState: () => cutoffState }, stateManager: state, orderRouter: { getAllPositions: async () => ({ positions: [], complete: true }) }, executeTrade: async (...args) => calls.push(args), getExitPrice: () => 100, assetClass: 'stocks', symbols: ['TSLA'], brokerNames: ['alpaca'], brokerPositionReadEnabled: true, brokerOrderManagementEnabled: false, now: () => NOW, logger });
    const first = await enforcer.enforce(); assert.equal(calls.length, 0); assert.equal(first.requiresManualReconciliation, true);
    assert.equal(first.failures[0].reason, 'state_trade_open_without_broker_position');
    state.state.activeTrades.clear();
    const afterLocalFlat = await enforcer.enforce();
    assert.equal(afterLocalFlat.alreadyUnverified, true); assert.equal(state.state.ttpCutoffQuarantine.entryBlocking, true);
    return { first, executeCalls: calls.length, afterLocalFlat, retainedHalt: state.state.symbolHalts.TSLA };
  });
  await run('conditional_live_cutoff_can_cancel_and_close_unowned_registered_stock', async () => {
    const state = newState(); const calls = []; const cancels = []; let positions = [{ symbol: 'MSFT', size: 7, side: 'long' }];
    const adapter = broker();
    adapter.getPositions = async () => positions;
    adapter.getOpenOrders = async () => [{ orderId: 'synthetic-manual-order', symbol: 'MSFT', side: 'buy' }];
    adapter.cancelOrder = async orderId => { cancels.push(orderId); return true; };
    adapter.placeSellOrder = async (...args) => { calls.push(args); positions = []; return { success: true, orderId: 'synthetic-orphan-close' }; };
    const orderRouter = new OrderRouter(); orderRouter.registerBroker(adapter, ['TSLA', 'MSFT']);
    const enforcer = new TtpCutoffEnforcer({ evalRuleEngine: { getTtpMarketTimeState: () => cutoffState }, stateManager: state, orderRouter, executeTrade: async () => { throw new Error('no owned trades expected'); }, getExitPrice: () => 100, assetClass: 'stocks', symbols: ['TSLA'], brokerNames: ['alpaca'], brokerPositionReadEnabled: true, brokerOrderManagementEnabled: true, now: () => NOW, logger });
    const result = await enforcer.enforce();
    assert.deepEqual(cancels, ['synthetic-manual-order']); assert.equal(calls.length, 1);
    assert.equal(calls[0][0], 'MSFT'); assert.equal(result.brokerFlatVerified, true);
    return { currentLaunchRoute: 'inactive; brokerOrderManagementEnabled is false in current paper profiles', result, cancels, calls, durableBrokerOrdersCreated: state.state.brokerOrders.length };
  });
  await run('malformed_broker_position_row_counted_as_flat', async () => {
    const state = newState(); const adapter = broker(); adapter.getPositions = async () => [{ symbol: 'TSLA', size: NaN, side: 'long' }];
    const orderRouter = new OrderRouter(); orderRouter.registerBroker(adapter, ['TSLA']);
    const read = await orderRouter.getAllPositions({ brokerNames: ['alpaca'] });
    const enforcer = new TtpCutoffEnforcer({ evalRuleEngine: { getTtpMarketTimeState: () => cutoffState }, stateManager: state, orderRouter, assetClass: 'stocks', symbols: ['TSLA'], brokerNames: ['alpaca'], brokerPositionReadEnabled: true, brokerOrderManagementEnabled: false, now: () => NOW, logger });
    const result = await enforcer.enforce();
    assert.equal(read.complete, true); assert.equal(read.positions.length, 1); assert.equal(result.brokerFlatVerified, true);
    return { aggregateComplete: read.complete, inputRows: read.positions, result };
  });
  await run('malformed_kraken_open_orders_is_empty_but_specific_evidence_unavailable', async () => {
    stub('server/kraken-depth-adapter.js', class {});
    stub('core/AssetRegistry.js', { ASSET_REGISTRY: {}, normalizeAssetSymbol: value => value });
    stub('core/AuthFailureGuard.js', { recordFailure: () => {}, recordSuccess: () => {} });
    const Kraken = require(path.join(ROOT, 'kraken_adapter_simple.js'));
    const adapter = Object.create(Kraken.prototype);
    const requests = [];
    adapter.makePrivateRequest = async endpoint => { requests.push(endpoint); return { error: [], result: {} }; };
    const openOrders = await adapter.getOpenOrders();
    const executionEvidence = await adapter.getOrderStatus(null, { clientOrderId: 'synthetic-client-ref' });
    assert.deepEqual(openOrders, []); assert.equal(executionEvidence.available, false);
    return { payload: { error: [], result: {} }, openOrders, executionEvidence, requests };
  });
  await run('bot_state_frame_omits_failed_safe_and_symbol_halt', async () => {
    const state = newState(); state.state.symbolHalts.TSLA = { code: 'data_unavailable' };
    const ctx = { config: { executionMode: 'paper' }, stateManager: state, sessionRouter: { activeSession: 'stocks', failedSafeMode: true, failedSafeEntryBlockReason: 'synthetic unresolved recovery' } };
    const frame = buildBotStateFrame(ctx, { now: new Date('2026-12-01T18:00:00Z') });
    assert.equal(frame.mode, 'eval_active');
    await state.pauseTrading('SessionRouter recovery hold');
    const paused = buildBotStateFrame(ctx, { now: new Date('2026-12-01T18:00:00Z') });
    assert.equal(paused.reason, 'manual_pause');
    return { independentHaltPresent: true, unpausedFrame: frame, automaticallyPausedFrame: paused };
  });
  await run('durable_unknown_order_no_resubmit_and_cross_mode_recovery_dispatch', async () => {
    currentState = newState(); const state = currentState;
    for (const relative of ['core/ExitContractManager.js', 'brokers/BrokerRegistry.js', 'ogz-meta/claudito-logger.js', 'core/UnifiedPatternMemory.js', 'core/TradeNarrator.js', 'core/PolicyBuilder.js', 'core/IndicatorCalculator.js']) stub(relative, {});
    const OrderExecutor = require(path.join(ROOT, 'core/OrderExecutor.js'));
    const orderRouter = new OrderRouter(); const adapter = broker('kraken'); let accountId = 'synthetic-paper-account';
    adapter.getAccountIdentity = () => ({ brokerId: 'kraken', accountId, accountIdSource: 'broker:synthetic' });
    let sends = 0; let reads = 0; let durableBeforeSend = false; let returnFill = false;
    adapter.placeBuyOrder = async (_symbol, _amount, _price, options) => { sends++; durableBeforeSend = state.getBrokerOrders().some(order => order.clientOrderId === options.clientOrderId); throw new Error('synthetic connection lost after send'); };
    adapter.getOrderStatus = async (_id, options) => {
      reads++; if (!returnFill) return { available: false, reason: 'synthetic_unknown_order' };
      return { available: true, orderId: 'synthetic-filled-order', clientOrderId: options.clientOrderId, symbol: 'BTC-USD', side: 'buy', status: 'filled', terminal: true, orderQuantity: 0.1, filledAmount: 0.1, filledNotional: 100, eventTimeMs: NOW, observedAtMs: NOW };
    };
    orderRouter.registerBroker(adapter, ['BTC-USD']);
    const ctx = { orderRouter, paperTrading: true, config: { executionMode: 'paper' } };
    const executor = new OrderExecutor(ctx);
    const context = { symbol: 'BTC-USD', executionScope: { brokerId: 'kraken', accountId, executionMode: 'live', assetClass: 'crypto', timeframe: '1m' }, decision: { action: 'BUY', decisionId: 'synthetic-decision' }, traceId: 'synthetic-trace', positionEffect: 'OPEN_LONG' };
    const first = await executor._submitBrokerExecution(context, { side: 'buy', orderQuantity: 0.1, quantityUnit: 'base', sizeUsd: 100 });
    await executor.reconcileBrokerOrders();
    const unknown = { sends, reads, durableBeforeSend, pendingOrders: state.getBrokerOrders().length, first };
    assert.equal(sends, 1); assert.equal(durableBeforeSend, true); assert.equal(first.pending, true);
    accountId = 'synthetic-different-account'; const readsBeforeMismatch = reads; await executor.reconcileBrokerOrders();
    const wrongAccountPreventedQuery = reads === readsBeforeMismatch; assert.equal(wrongAccountPreventedQuery, true);
    accountId = 'synthetic-paper-account'; returnFill = true;
    let dispatch = null;
    // Capture completion seam only: this does not claim actual StateManager fill accounting.
    executor._completeTradeExecution = async (savedContext, fill) => {
      dispatch = { savedExecutionMode: savedContext.executionScope.executionMode, runtimePaperTrading: ctx.paperTrading, brokerFillConfirmed: fill.brokerFillConfirmed };
      await state.updateBrokerOrder(fill.brokerExecution.clientOrderId, { appliedQuantity: fill.brokerExecution.cumulativeQuantity, appliedNotional: fill.brokerExecution.cumulativeNotional, appliedFee: fill.brokerExecution.cumulativeFee });
      return { success: true };
    };
    await executor.reconcileBrokerOrders();
    assert.equal(dispatch.savedExecutionMode, 'live'); assert.equal(dispatch.runtimePaperTrading, true);
    return { unknown, wrongAccountPreventedQuery, crossModeCompletionDispatch: dispatch, completionSeamStubbed: true, realFillAccountingExecuted: false };
  });
  console.log('FINAL_RESULTS ' + JSON.stringify({ cases: results.length, observed: results.filter(result => result.status === 'observed').length, fixtureFailures: results.filter(result => result.status !== 'observed').length, results, traceEvents: traces }));
  process.exitCode = results.some(result => result.status !== 'observed') ? 1 : 0;
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
