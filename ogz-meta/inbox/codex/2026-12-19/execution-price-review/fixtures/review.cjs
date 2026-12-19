'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const source = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-pin.json')));
const sourceMode = process.argv[2] || 'candidate';
assert(['candidate', 'working'].includes(sourceMode));
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
for (const [name, identity] of Object.entries(source.manifest)) {
  assert.equal(sha(fs.readFileSync(path.join(root, name))), identity.workingSha256, `working source drift: ${name}`);
}
// This workspace is the launcher's disposable source copy, verified above.
// No host source, state, credentials, process sockets or network are mounted.
if (sourceMode === 'candidate') {
  for (const [name, encoded] of Object.entries(source.overrides)) {
    fs.writeFileSync(path.join(root, name), Buffer.from(encoded, 'base64'));
  }
  for (const [name, identity] of Object.entries(source.manifest)) {
    assert.equal(sha(fs.readFileSync(path.join(root, name))), identity.candidateSha256, `candidate source mismatch: ${name}`);
  }
}
console.log('SOURCE_IDENTITY ' + JSON.stringify({ tree: source.tree, base: source.base, sourceMode,
  eligibleSourceFilesVerified: Object.keys(source.manifest).length, sandboxRestoredPaths: sourceMode === 'candidate' ? Object.keys(source.overrides) : [] }));

process.env.PROFILE = 'paper';
// Explicit synthetic strings satisfy configuration shape only. The namespace
// has no host network or operator credentials, and no adapters are connected.
for (const name of ['WEBSOCKET_AUTH_TOKEN', 'ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET']) {
  process.env[name] = 'independent-review-synthetic-not-a-credential';
}
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
const loaded = ConfigLoader.load({ loadDotenv: false, silent: true });
const state = require(path.join(root, 'core/StateManager')).getInstance();
const OrderExecutor = require(path.join(root, 'core/OrderExecutor'));
const exitContracts = require(path.join(root, 'core/ExitContractManager')).getInstance();
const makeContract = () => exitContracts.createExitContract('RSI', { confidence: 0.75 }, { timeframe: '1m', volatility: 1 });
const { subscribeTrace } = require(path.join(root, 'core/TraceSpine'));
const cases = [];
const traces = [];
const journal = [];
const performance = [];
subscribeTrace(event => traces.push(event));
const originalNow = Date.now;
let now = Date.parse('2026-12-18T15:00:00.000Z');
Date.now = () => now;
const maxAge = ConfigLoader.get('dataFeed.staleDataMaxAgeMs');
const makeExecutor = mode => new OrderExecutor({
  config: { ...loaded.config, brokerId: 'alpaca', accountId: 'review-account', accountIdSource: 'broker',
    assetClass: 'stocks', executionMode: mode, timeframe: '1m', enableBacktestMode: mode === 'backtest' },
  executionMode: mode, backtestMode: mode === 'backtest', paperTrading: mode === 'paper', backtestFast: true,
  orderRouter: { normalizeSymbol: symbol => symbol },
  runner: { journalBridge: { recordEntry: trade => { journal.push({ type: 'entry', trade }); return { journalRecorded: true }; },
    recordExit: trade => { journal.push({ type: 'exit', trade }); return true; } } },
  performanceAnalyzer: { processTrade: trade => performance.push(trade) },
  logTrade: trade => journal.push({ type: 'log', trade }),
});
const executor = makeExecutor('paper');
const observation = (age = 0, extra = {}) => ({ symbol: 'TSLA', price: 102,
  eventTimeMs: now - age, source: 'synthetic_broker_observation', ...extra });
const outcome = (name, result) => { cases.push({ name, ...result }); console.log('CASE ' + JSON.stringify(cases.at(-1))); };
const must = (condition, detail) => assert(condition, detail);
async function seeded(direction = 'long', mode = 'paper', entryTime = now - 300000) {
  state.initializeFreshState(10000, { source: 'independent_price_review' });
  state.state.brokerOrders = {};
  state.state.lastPrices = new Map();
  state.state.lastPriceTimes = new Map();
  const contract = makeContract();
  const context = { orderId: `review-${direction}`, action: direction === 'long' ? 'BUY' : 'SELL_SHORT', direction,
    symbol: 'TSLA', brokerId: 'alpaca', accountId: 'review-account', accountIdSource: 'broker',
    assetClass: 'stocks', executionMode: mode, executionRoute: mode === 'live' ? 'broker' : 'simulated', timeframe: '1m',
    entryStrategy: 'RSI', entryOrderQuantity: 10, remainingOrderQuantity: 10,
    entryOrderQuantityUnit: 'shares', remainingOrderQuantityUnit: 'shares', confidence: 75,
    entryTime, exitContract: contract, patterns: [] };
  const result = await state.openPosition(1000, 100, context);
  must(result.success, `fixture openPosition failed: ${JSON.stringify(result)}`);
  state.updateLastPrice('TSLA', 102, now);
  return context;
}
async function close(ex, trade, evidence, options = {}) {
  return ex.executeTrade({ action: trade.direction === 'long' ? 'SELL' : 'COVER', tradeId: trade.orderId,
    confidence: 100, exitReason: 'independent_review_close' }, { totalConfidence: 100 }, options.price ?? evidence?.price ?? 102,
    {}, [], null, null, 'TSLA', '1m', { executionPriceEvidence: evidence, ...(options.executionEventTimeMs === undefined ? {} : { executionEventTimeMs: options.executionEventTimeMs }) });
}

async function main() {
  outcome('configuration', { maxAge, slippage: ConfigLoader.get('fees.slippage'), configuration: ConfigLoader.getReceipt() });
  for (const [name, evidence, price, clock, reason] of [
    ['fresh', observation(), 102, now, null],
    ['age_boundary', observation(maxAge), 102, now, null],
    ['past_boundary', observation(maxAge + 1), 102, now, 'execution_price_stale'],
    ['future', observation(-1), 102, now, 'execution_price_in_future'],
    ['symbol_mismatch', observation(0, { symbol: 'NVDA' }), 102, now, 'execution_price_symbol_mismatch'],
    ['price_mismatch', observation(0, { price: 103 }), 102, now, 'execution_price_observation_mismatch'],
    ['missing_time', observation(0, { eventTimeMs: null }), 102, now, 'execution_price_time_unavailable'],
    ['missing_observation', null, 102, now, 'execution_price_symbol_mismatch'],
    ['invalid_price', observation(), NaN, now, 'execution_price_unavailable'],
    ['missing_clock', observation(), 102, undefined, 'execution_price_clock_unavailable'],
  ]) {
    const result = executor._simulatedPriceEvidence(evidence, 'TSLA', price, clock);
    assert.equal(result.reason, reason);
    outcome(`eligibility_${name}`, { reason: result.reason, current: result.current, evidence: result });
  }

  for (const direction of ['long', 'short']) {
    const trade = await seeded(direction);
    const before = { balance: state.get('balance'), quantity: state.get('activeTrades').get(trade.orderId).remainingOrderQuantity };
    const result = await close(executor, trade, observation(maxAge + 1));
    assert.equal(result.reason, 'execution_price_stale');
    assert.equal(state.get('balance'), before.balance);
    assert.equal(state.get('activeTrades').get(trade.orderId).remainingOrderQuantity, before.quantity);
    must(!state.get('activeTrades').get(trade.orderId).pendingExitIntent, 'early refusal reserved an exit');
    outcome(`stale_${direction}_exit`, { result, activeCount: state.get('activeTrades').size, balance: state.get('balance') });
  }
  for (const direction of ['long', 'short']) {
    const trade = await seeded(direction);
    const result = await close(executor, trade, observation());
    assert.equal(result.success, true);
    assert.equal(state.get('activeTrades').size, 0);
    outcome(`fresh_${direction}_exit`, { result, closedTrades: state.get('closedTrades'), journalReceipt: journal.at(-1), balance: state.get('balance') });
  }
  {
    const trade = await seeded();
    const evidence = observation(maxAge - 1);
    const originalReserve = state.reserveExitSlot;
    state.reserveExitSlot = async (...args) => {
      const result = await originalReserve(...args);
      now += 2;
      evidence.eventTimeMs = now; // A caller mutation must not renew the executor's captured observation.
      return result;
    };
    let result;
    try { result = await close(executor, trade, evidence); } finally { state.reserveExitSlot = originalReserve; }
    assert.equal(result.reason, 'execution_price_stale');
    must(!state.get('activeTrades').get(trade.orderId).pendingExitIntent, 'expired-price reservation was not released');
    assert.equal(state.get('activeTrades').size, 1);
    outcome('reservation_delay_and_caller_mutation', { result, activeCount: state.get('activeTrades').size,
      callerObservationTime: evidence.eventTimeMs, preservedObservationTime: result.executionPriceEvidence.eventTimeMs });
  }
  {
    const event = Date.parse('2020-06-01T14:00:00Z');
    const trade = await seeded('long', 'backtest', event - 300000);
    const ex = makeExecutor('backtest');
    const result = await close(ex, trade, observation(0, { eventTimeMs: event }), { executionEventTimeMs: event });
    assert.equal(result.success, true);
    assert.equal(state.get('activeTrades').size, 0);
    outcome('replay_clock_not_wall_clock', { result, event, closedTrades: state.get('closedTrades') });
  }
  {
    const oldTime = now - 10000;
    state.updateLastPrice('NVDA', 400, oldTime);
    const copied = state.getLastPriceObservation('NVDA');
    state.updateLastPrice('NVDA', 401, now);
    assert.equal(copied.price, 400);
    assert.equal(copied.eventTimeMs, oldTime);
    assert.equal(state.updateLastPrice('NVDA', 399, oldTime - 1), false);
    outcome('producer_snapshot_and_monotonicity', { copied, current: state.getLastPriceObservation('NVDA'),
      missing: state.getLastPriceObservation('MISSING') });
  }
  const order = { clientOrderId: 'review-limit', orderId: 'SIM_review-limit', symbol: 'TSLA', side: 'buy',
    brokerId: 'alpaca', accountId: 'review-account', requestedQuantity: 10, createdAtMs: now,
    context: { price: 102, entryPlan: { limitPrice: 103 } },
    lifetime: { timeInForce: 'GTC', sessionPolicy: 'continuous' } };
  {
    const result = executor._simulatedLimitEvidence(order, null, observation(1000));
    assert.equal(result.status, 'filled');
    assert.equal(result.eventTimeMs, now);
    assert.equal(result.submissionPriceEvidence.eventTimeMs, now - 1000);
    outcome('immediate_limit_observation_and_fill_clocks', { result, createdAtMs: order.createdAtMs });
  }
  {
    const result = executor._simulatedLimitEvidence(order, null, observation(maxAge + 1));
    assert.equal(result.status, 'open');
    assert.equal(result.filledAmount, 0);
    outcome('stale_limit_submission', { result });
  }
  {
    const candle = { symbol: 'TSLA', brokerId: 'alpaca', timeframe: '1m', t: now + 60000,
      etime: now + 120000, o: 101, h: 105, l: 100, c: 104 };
    now = candle.etime + 1;
    const result = executor._simulatedLimitEvidence(order, candle, null);
    assert.equal(result.status, 'filled');
    assert.equal(result.eventTimeMs, candle.etime);
    assert.equal(result.filledNotional / result.filledAmount, 101);
    outcome('subsequent_native_candle_limit', { result });
    const prior = executor._simulatedLimitEvidence(order, { ...candle, t: order.createdAtMs - 1 }, null);
    assert.equal(prior.status, 'open');
    outcome('limit_rejects_pre_submission_range', { result: prior });
  }
  await extended();
  console.log('REVIEW_COMPLETE ' + JSON.stringify({ sourceMode, tree: source.tree, caseCount: cases.length,
    traceCount: traces.length, journalSinkCount: journal.length, performanceSinkCount: performance.length,
    limits: ['synthetic inputs and clock', 'performance and journal collaborators are recording sinks', 'no broker network or paper runtime exercised'] }));
}

async function extended() {
  const SessionRouter = require(path.join(root, 'core/SessionRouter'));
  for (const stale of [true, false]) {
    const trade = await seeded();
    state.state.lastPriceTimes.set('TSLA', now - (stale ? maxAge + 1 : 1000));
    const router = new SessionRouter({ mode: 'static', staticSession: 'stocks', stockSymbols: ['TSLA'],
      transitionStoreOptions: { dir: '/tmp/review-transition-store', staleLockMs: 60000 },
      clock: () => now, executeTrade: executor.executeTrade.bind(executor) });
    router.ctx = { config: loaded.config, orderExecutor: executor };
    const result = await router._closeSourceTradeThroughExecution(trade.orderId, state.get('activeTrades').get(trade.orderId));
    assert.equal(result.closed, !stale);
    assert.equal(state.get('activeTrades').size, stale ? 1 : 0);
    outcome(`session_router_${stale ? 'stale' : 'fresh'}`, { result });
  }
  {
    const trade = await seeded('long', 'live');
    state.state.lastPriceTimes.set('TSLA', now - maxAge - 1);
    const ex = makeExecutor('live');
    const sends = [];
    ex.ctx.orderRouter.executionOrderOwner = () => ({ available: true });
    ex.ctx.orderRouter.sendOrder = async request => { sends.push(request); return { success: true, orderId: 'synthetic-native-broker-fill' }; };
    ex.ctx.orderRouter.getExecutionOrder = async order => ({ available: true, orderId: 'synthetic-native-broker-fill',
      clientOrderId: order.clientOrderId, brokerId: 'alpaca', accountId: 'review-account', symbol: 'TSLA', side: 'sell',
      orderQuantity: 10, filledAmount: 10, filledNotional: 1050, status: 'filled', terminal: true,
      eventTimeMs: now, observedAtMs: now, evidenceSource: 'synthetic_native_order_response' });
    const router = new SessionRouter({ mode: 'static', staticSession: 'stocks', stockSymbols: ['TSLA'],
      transitionStoreOptions: { dir: '/tmp/review-transition-store', staleLockMs: 60000 },
      clock: () => now, executeTrade: ex.executeTrade.bind(ex) });
    router.ctx = { config: loaded.config, orderExecutor: ex };
    const result = await router._closeSourceTradeThroughExecution(trade.orderId, state.get('activeTrades').get(trade.orderId));
    assert.equal(result.closed, true);
    assert.equal(result.executionResult.price, 105);
    assert.equal(result.executionResult.brokerFillConfirmed, true);
    assert.equal(sends.length, 1);
    assert.equal(state.get('closedTrades').at(-1).exitPrice, 105);
    outcome('native_broker_fill_owns_execution_despite_old_reference', { result, sends, closedTrade: state.get('closedTrades').at(-1) });
  }
  const history = Array.from({ length: 80 }, (_, index) => ({ t: now - (81 - index) * 60000,
    etime: now - (80 - index) * 60000, o: 100 + (index % 3), h: 104, l: 99,
    c: 100 + (index % 3), v: 1000, symbol: 'TSLA', brokerId: 'alpaca', timeframe: '1m', historyComplete: true }));
  const makeOrch = (limit = null) => ({ winnerStrategy: 'RSI', sizingMultiplier: 1,
    exitContract: makeContract(), marketCondition: 'ranging', sizingContributors: [],
    ...(limit === null ? {} : { orderTypeHint: 'LIMIT', limitPrice: limit }) });
  async function entry(ex, action, orch, evidence = observation()) {
    return ex.executeTrade({ action, confidence: 75 }, { totalConfidence: 75 }, evidence.price,
      { volatility: 1 }, [], null, orch, 'TSLA', '1m', { priceHistory: history, executionPriceEvidence: evidence });
  }
  const clear = () => {
    // $20,000 provides a feasible stock-share range under both pinned and
    // inherited working sizing settings; those controls are outside this review.
    state.initializeFreshState(20000, { source: 'independent_price_review_entry_account' });
    state.state.brokerOrders = {};
    state.state.lastPrices = new Map(); state.state.lastPriceTimes = new Map();
  };
  for (const action of ['BUY', 'SELL_SHORT']) {
    clear();
    const result = await entry(executor, action, makeOrch());
    assert.equal(result.success, true);
    assert.equal(state.get('activeTrades').size, 1);
    outcome(`fresh_${action.toLowerCase()}_market_entry`, { result,
      trade: [...state.get('activeTrades').values()][0] });
  }
  {
    clear();
    const result = await entry(executor, 'BUY', makeOrch(), observation(maxAge + 1));
    assert.equal(result.reason, 'execution_price_stale');
    assert.equal(state.get('activeTrades').size, 0);
    assert.equal(executor.pendingEntries.size, 0);
    outcome('stale_entry_no_reservation_leak', { result, pendingEntries: executor.pendingEntries.size });
  }
  {
    clear();
    const ex = makeExecutor('paper');
    ex.ctx.preOrderEntryGate = async () => { now += maxAge + 1; return { allowed: true }; };
    const result = await entry(ex, 'BUY', makeOrch());
    assert.equal(result.reason, 'execution_price_stale');
    assert.equal(ex.pendingEntries.size, 0);
    assert.equal(state.get('activeTrades').size, 0);
    outcome('entry_gate_latency', { result, pendingEntries: ex.pendingEntries.size });
  }
  {
    clear();
    const ex = makeExecutor('paper');
    ex.ctx.orderRouter.resolveLimitPrice = ({ requestedLimitPrice }) => ({ available: true,
      limitPrice: requestedLimitPrice, limitPriceText: String(requestedLimitPrice),
      orderLifetime: { timeInForce: 'day', sessionPolicy: 'regular', extendedHours: false } });
    const captured = observation(1000);
    const result = await entry(ex, 'BUY', makeOrch(103), captured);
    assert.equal(result.success, true);
    const trade = [...state.get('activeTrades').values()][0];
    assert.equal(trade.entryTime, now);
    assert.equal(result.executionPriceEvidence.eventTimeMs, captured.eventTimeMs);
    outcome('immediate_limit_full_accounting', { result, trade, orders: state.getBrokerOrders() });
  }
  {
    clear();
    const ex = makeExecutor('paper');
    ex.ctx.orderRouter.resolveLimitPrice = ({ requestedLimitPrice }) => ({ available: true,
      limitPrice: requestedLimitPrice, limitPriceText: String(requestedLimitPrice),
      orderLifetime: { timeInForce: 'day', sessionPolicy: 'regular', extendedHours: false } });
    const submit = await entry(ex, 'BUY', makeOrch(101));
    assert.equal(submit.pending, true);
    assert.equal(state.get('activeTrades').size, 0);
    const createdAt = state.getBrokerOrders()[0].createdAtMs;
    const candle = { symbol: 'TSLA', brokerId: 'alpaca', timeframe: '1m', t: createdAt + 60000,
      etime: createdAt + 120000, o: 100, h: 103, l: 99, c: 102 };
    now = candle.etime + 1000;
    const result = await ex.reconcileBrokerOrders({ symbol: 'TSLA', candle });
    assert.equal(state.get('activeTrades').size, 1);
    const trade = [...state.get('activeTrades').values()][0];
    assert.equal(trade.entryPrice, 100);
    assert.equal(trade.entryTime, candle.etime);
    outcome('resting_limit_full_accounting', { submit, result, trade, orders: state.getBrokerOrders() });
  }
  {
    clear();
    const ex = makeExecutor('paper');
    ex.ctx.orderRouter.resolveLimitPrice = ({ requestedLimitPrice }) => ({ available: true,
      limitPrice: requestedLimitPrice, limitPriceText: String(requestedLimitPrice),
      orderLifetime: { timeInForce: 'day', sessionPolicy: 'regular', extendedHours: false } });
    const originalSave = state.saveBrokerOrder.bind(state);
    state.saveBrokerOrder = async order => { const result = await originalSave(order); now += maxAge + 1; return result; };
    let result;
    try { result = await entry(ex, 'BUY', makeOrch(103)); } finally { state.saveBrokerOrder = originalSave; }
    assert.equal(result.pending, true);
    assert.equal(state.get('activeTrades').size, 0);
    const pending = state.getBrokerOrders()[0];
    assert.equal(pending.evidence.submissionPriceEvidence.reason, 'execution_price_stale');
    outcome('limit_save_latency_preserves_pending_order', { result, pending });
  }
  {
    const TradingLoop = require(path.join(root, 'core/TradingLoop'));
    const indicators = { rsi: 50, atr: 1, adx: 20, superTrendDirection: 'neutral' };
    const frame = { timeframe: '1m', priceHistory: history, marketData: { symbol: 'TSLA', price: 200,
      eventTimeMs: now, receivedAtMs: now }, indicatorEngine: { config: { atrPeriod: 14 },
      getSnapshot: () => ({ indicators: { ...indicators } }), getRawState: () => ({ sr: {} }) } };
    const handoffs = [];
    const loop = new TradingLoop({ config: executor.ctx.config, regimeDetection: ConfigLoader.get('regimeDetection'),
      backtestMode: false, paperTrading: true, getSymbolTimeframeContext: () => frame,
      executeTrade: async (...args) => { handoffs.push(args); return executor.executeTrade(...args); } });
    for (const stale of [true, false]) {
      const trade = await seeded();
      state.state.lastPrices.set('TSLA', 95);
      state.state.lastPriceTimes.set('TSLA', now - (stale ? maxAge + 1 : 1000));
      const context = loop._getTradeExitContext('TSLA', state.get('activeTrades').get(trade.orderId));
      assert.equal(context.price, 95);
      assert.equal(context.executionPriceEvidence.eventTimeMs, now - (stale ? maxAge + 1 : 1000));
      await loop.checkExitsOnly('TSLA');
      assert.equal(state.get('activeTrades').size, stale ? 1 : 0);
      const handoff = handoffs.at(-1);
      assert.equal(handoff[2], 95);
      outcome(`trading_loop_exit_monitor_${stale ? 'stale' : 'fresh'}`, { observation: context.executionPriceEvidence,
        handedObservation: handoff[9].executionPriceEvidence, activeCount: state.get('activeTrades').size,
        closedTrade: state.get('closedTrades').at(-1) || null });
    }
    const trade = await seeded();
    state.state.lastPrices.delete('TSLA'); state.state.lastPriceTimes.delete('TSLA');
    const before = handoffs.length;
    await loop.checkExitsOnly('TSLA');
    assert.equal(handoffs.length, before);
    assert.equal(state.get('activeTrades').size, 1);
    outcome('exit_monitor_missing_observation_no_market_data_fallback', { marketDataPrice: frame.marketData.price,
      observation: state.getLastPriceObservation('TSLA'), handedOff: false, activeTradeId: trade.orderId });
  }
  {
    const TtpCutoffEnforcer = require(path.join(root, 'core/TtpCutoffEnforcer'));
    for (const stale of [true, false]) {
      await seeded();
      state.state.lastPriceTimes.set('TSLA', now - (stale ? maxAge + 1 : 1000));
      const handoffs = [];
      const enforcer = new TtpCutoffEnforcer({ stateManager: state, assetClass: 'stocks', symbols: ['TSLA'],
        brokerReconciliationEnabled: false, brokerPositionReadEnabled: false, brokerOrderManagementEnabled: false,
        now: () => now, getExitPrice: () => 999,
        evalRuleEngine: { getTtpMarketTimeState: () => ({ enabled: true, liquidationEnabled: true,
          currentDateET: '2026-12-18', cutoffMinute: 950, currentMinuteET: 950, phase: 'regular',
          inLiquidationWindow: true, blocksNewEntries: true }) },
        executeTrade: async (...args) => { handoffs.push(args); return executor.executeTrade(...args); } });
      const result = await enforcer.enforce();
      assert.equal(handoffs.length, 1);
      assert.equal(handoffs[0][2], 102);
      assert.equal(handoffs[0][9].executionPriceEvidence.eventTimeMs, now - (stale ? maxAge + 1 : 1000));
      assert.equal(state.get('activeTrades').size, stale ? 1 : 0);
      assert.equal(result.brokerFlatVerified, false);
      outcome(`ttp_cutoff_${stale ? 'stale' : 'fresh'}`, { result, suppliedObservation: handoffs[0][9].executionPriceEvidence,
        ignoredAlternativePrice: 999, activeCount: state.get('activeTrades').size });
    }
  }
  {
    const BacktestRunner = require(path.join(root, 'core/BacktestRunner'));
    const BacktestRecorder = require(path.join(root, 'core/BacktestRecorder'));
    const start = Date.parse('2020-06-01T14:00:00Z');
    const data = [0, 1].map(index => ({ t: start + index * 60000, etime: start + (index + 1) * 60000,
      o: 101, h: 105, l: 100, c: 103 + index, v: 1000, symbol: 'TSLA', timeframe: '1m' }));
    const candleFile = '/tmp/review-TSLA-1m.json';
    fs.writeFileSync(candleFile, JSON.stringify(data));
    await seeded('long', 'backtest', start - 300000);
    state.state.lastPrices = new Map(); state.state.lastPriceTimes = new Map();
    const ex = makeExecutor('backtest');
    const recorder = new BacktestRecorder({ startingBalance: 10000 });
    ex.ctx.backtestRecorder = recorder;
    const frame = { priceHistory: [], lastDecisionCandle: null };
    const supplied = [];
    const runner = new BacktestRunner({ symbol: 'TSLA', timeframe: '1m', __dirname: '/tmp',
      runtimeConfig: { ...loaded.config, execution: { ...loaded.config.execution, symbols: ['TSLA'], broker: 'alpaca', assetClass: 'stocks' },
        mode: { ...loaded.config.mode, execution: 'backtest' },
        backtest: { candleStreams: [{ candleFile, symbol: 'TSLA', timeframe: '1m', provider: 'alpaca' }], evaluationWindow: null },
        paths: { ...loaded.config.paths, backtestOutputDir: null },
        orchestrator: { ...loaded.config.orchestrator, mtfTimeframes: ['1m'], entryTimeframes: ['1m'] } },
      normalizeSymbol: symbol => symbol, backtestRecorder: recorder,
      handleMarketData: wrapper => {
        const row = wrapper.data;
        frame.priceHistory.push({ symbol: wrapper.symbol, timeframe: wrapper.timeframe,
          brokerId: wrapper.brokerId, accountId: wrapper.accountId, assetClass: wrapper.assetClass,
          executionMode: wrapper.executionMode, t: Date.parse(row[0]), etime: Date.parse(row[1]),
          o: row[2], h: row[3], l: row[4], c: row[5], v: row[7], historyComplete: true });
        return { acceptedAsNew: true };
      },
      getSymbolTimeframeContext: () => frame,
      captureDecisionInput: () => ({ priceHistory: structuredClone(frame.priceHistory), marketData: {
        ...frame.priceHistory.at(-1), timestamp: frame.priceHistory.at(-1).t, price: frame.priceHistory.at(-1).c } }),
      runTradingCycle: async () => {},
      checkExitsOnly: async () => {},
      reconcileBrokerOrders: ex.reconcileBrokerOrders.bind(ex),
      executeTrade: async (...args) => { supplied.push(args); return ex.executeTrade(...args); } });
    const result = await runner.loadHistoricalDataAndBacktest();
    assert.equal(result.success, true);
    assert.equal(supplied.length, 1);
    assert.equal(supplied[0][9].executionPriceEvidence.price, 104);
    assert.equal(supplied[0][9].executionPriceEvidence.eventTimeMs, start + 120000);
    assert.equal(recorder.trades.length, 1);
    assert.equal(state.get('activeTrades').size, 0);
    outcome('backtest_runner_window_end_to_accounting', { result, decisionInput: supplied[0][9],
      recordedTrade: recorder.trades[0], closedTrade: state.get('closedTrades').at(-1),
      limits: 'synthetic ingestion context and HOLD strategy collaborator; production BacktestRunner, OrderExecutor, StateManager and BacktestRecorder executed' });
  }
}
main().then(() => { Date.now = originalNow; process.exit(0); }).catch(error => {
  console.error('REVIEW_DIAGNOSTIC_FAILURE', error.stack); Date.now = originalNow; process.exit(1);
});
