'use strict';

// Diagnostic only: current production modules, synthetic state, mandatory isolation.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
require(root + '/test/fixtures/canonical-config-snapshot')();
const Config = require(root + '/foundation/ConfigLoader');
const TradingLoop = require(root + '/core/TradingLoop');
const Executor = require(root + '/core/OrderExecutor');
const SessionRouter = require(root + '/core/SessionRouter');
const IndicatorEngine = require(root + '/core/indicators/IndicatorEngine');
const Policy = require(root + '/core/PolicyBuilder');
const exits = require(root + '/core/ExitContractManager').getInstance();
const state = require(root + '/core/StateManager').getInstance();
const { TradeJournalBridge } = require(root + '/core/TradeJournalBridge');
const { subscribeTrace } = require(root + '/core/TraceSpine');

const sourceFiles = ['core/TradingLoop.js', 'core/OrderExecutor.js', 'core/StateManager.js',
  'core/SessionRouter.js', 'core/ExitContractManager.js', 'core/exit/MaxHoldChecker.js',
  'core/PolicyBuilder.js', 'core/TradeJournalBridge.js', 'core/indicators/IndicatorEngine.js',
  'foundation/ConfigLoader.js', 'config/settings.json', 'config/internals.json'];
const sources = Object.fromEntries(sourceFiles.map(file => [file,
  crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')]));
const traces = [];
subscribeTrace(event => traces.push(event));
const observations = [];
let now;
const baseReserve = state.reserveExitSlot.bind(state);
const TtpCutoffEnforcer = require(root + '/core/TtpCutoffEnforcer');
Date.now = () => now;

async function runCase({ symbol, action, quantity, entryPrice, mark, observedAgeMs, fresh, entrypoint = 'monitor', delayMs = 0, frameAgeMs = null, native = false }) {
  const name = `${symbol}-${fresh ? 'fresh' : 'stale'}-${entrypoint}-${delayMs}-${native}-${frameAgeMs}`;
  state.reserveExitSlot = baseReserve;
  now = 1797454800000 + observedAgeMs;
  assert.equal(state.initializeFreshState(10000, { source: 'synthetic-price-reproduction' }).success, true);
  state.state.lastPrices.clear();
  state.state.lastPriceTimes.clear();
  const scope = { symbol, brokerId: 'alpaca', accountId: 'synthetic-price-reproduction',
    accountIdSource: 'fixture', assetClass: 'stocks', executionMode: native ? 'live' : 'paper', timeframe: '5m' };
  const contract = exits.createExitContract('BreakRetest', { confidence: 0.8 },
    { timeframe: scope.timeframe, volatility: 0.5 });
  assert.ok(contract.maxHoldTimeMinutes > 0, 'configured max-hold setup must exist');
  const evaluationTime = now;
  now -= (contract.maxHoldTimeMinutes + 1) * 60000;
  const frozenExitPolicy = Policy.buildForTrade({ strategyName: 'BreakRetest',
    configuration: Config.getReceipt(), exitContract: contract, nowMs: now,
    volatility: 0.5, confidence: 0.8, marketCondition: 'trending',
    entryDirection: action === 'BUY' ? 'long' : 'short' });
  const opened = await state.openPosition(quantity * entryPrice, entryPrice, {
    ...scope, orderId: name, action, direction: action === 'BUY' ? 'long' : 'short',
    confidence: 80, traceId: `${name}-entry`, signalId: `${name}-entry-signal`,
    decisionId: `${name}-entry-decision`,
    entryStrategy: 'BreakRetest', executionRoute: native ? 'broker' : 'simulated', executionVenue: 'alpaca',
    entryOrderQuantity: quantity, remainingOrderQuantity: quantity,
    entryOrderQuantityUnit: 'shares', remainingOrderQuantityUnit: 'shares',
    exitContract: contract, frozenExitPolicy,
  });
  assert.equal(opened.success, true, JSON.stringify(opened));
  now = evaluationTime;
  const eventTimeMs = fresh ? now - 1000 : now - observedAgeMs;
  assert.equal(state.updateLastPrice(symbol, mark, eventTimeMs), true);
  const history = Array.from({ length: 80 }, (_, i) => ({ ...scope,
    t: eventTimeMs - (80 - i) * 300000, etime: eventTimeMs - (79 - i) * 300000,
    o: mark, h: mark * 1.001, l: mark * 0.999, c: mark, v: 1000,
    historyComplete: true }));
  const engine = new IndicatorEngine({ ...Config.get('indicators.engine'),
    ...Config.get('internals.indicators.engine'), symbol, tf: scope.timeframe });
  engine.computeBatch(history);
  const frame = { timeframe: scope.timeframe, priceHistory: history, indicatorEngine: engine,
    fibonacciDetector: null, marketData: { ...scope, price: mark, eventTimeMs: frameAgeMs === null ? eventTimeMs : now - frameAgeMs,
      timestamp: frameAgeMs === null ? eventTimeMs : now - frameAgeMs, receivedAtMs: now, priceSource: 'synthetic_completed_history' } };
  const bridge = new TradeJournalBridge({ readState: () => state.getState(),
    readReplayHistory: () => ({ ok: true, priceHistory: history }), readRuntimeScope: () => scope,
    send: () => {}, emitTrace: () => {}, readDashboardSocket: () => null }, {
    journalRoot: root + '/data/price-reproduction-' + name, startingBalance: 10000,
    maxInMemoryTrades: 100, maxEquityPoints: 100, replayCandlesBefore: 3,
    replayCandlesAfter: 0, maxPendingVisibilityErrors: 20,
  });
  const ctx = { config: { ...scope, tradingMode: native ? 'LIVE' : 'PAPER',
      dataFeed: Config.get('dataFeed'), evalRules: Config.get('evalRules') },
    executionMode: native ? 'live' : 'paper', paperTrading: !native, backtestMode: false, backtestFast: false,
    regimeDetection: Config.get('regimeDetection'), marketData: frame.marketData,
    getSymbolTimeframeContext: (requestedSymbol, timeframe) => {
      assert.equal(requestedSymbol, symbol); assert.equal(timeframe, scope.timeframe); return frame;
    },
    orderRouter: { normalizeSymbol: value => value,
      sendOrder: async () => assert.fail('unexpected native order'),
      getExecutionOrder: async () => assert.fail('unexpected broker query'),
      cancelExecutionOrder: async () => assert.fail('unexpected broker cancellation') },
    runner: { journalBridge: bridge, isSessionRoutingActive: () => false,
      getCandleScopeEnvelope: ({ timeframe }) => ({ ...scope, timeframe }) },
    logTrade: () => {}, notifyTrade: async () => {}, notifyTradeClose: async () => {},
    discordNotifier: { notifyTrade: () => {} }, performanceAnalyzer: { processTrade: () => {} },
  };
  if (native) {
    ctx.orderRouter.executionOrderOwner = () => ({ available: true });
    ctx.orderRouter.sendOrder = async () => ({ success: true, orderId: 'synthetic-native-' + name });
    ctx.orderRouter.getExecutionOrder = async order => ({ available: true,
      clientOrderId: order.clientOrderId, orderId: order.orderId, symbol, brokerId: scope.brokerId,
      accountId: scope.accountId, side: order.side, orderQuantity: order.requestedQuantity,
      filledAmount: order.requestedQuantity, filledNotional: order.requestedQuantity * mark,
      status: 'filled', terminal: true, eventTimeMs, observedAtMs: now,
      evidenceSource: 'synthetic_confirmed_broker_fill' });
  }
  const executor = new Executor(ctx);
  ctx.orderExecutor = executor;
  const dispatched = [];
  ctx.executeTrade = async (...args) => {
    const result = await executor.executeTrade(...args);
    dispatched.push({ decision: args[0], referencePrice: args[2],
      decisionInput: args[9] ?? null, result });
    return result;
  };
  const loop = new TradingLoop(ctx);
  const router = Object.create(SessionRouter.prototype);
  router.stateManager = state;
  router.ctx = ctx;
  router.clock = () => now;
  router.executeTrade = ctx.executeTrade;
  const trade = state.get('activeTrades').get(name);
  // Seed the entry through the real journal API because this probe begins at an open position.
  const entryReceipt = bridge.recordEntry(trade);
  assert.equal(entryReceipt.journalRecorded, true, 'synthetic open position has its entry receipt');
  const evidence = router._sourceExitPriceEvidence(symbol);
  assert.equal(evidence.current, fresh);
  let sessionRefusal = null;
  if (!fresh && !native) {
    // Execute the existing session-close method, then the monitor on the same position.
    sessionRefusal = await router._closeSourceTradeThroughExecution(name, trade);
    assert.equal(sessionRefusal.executionAttempted, false);
    assert.equal(dispatched.length, 0);
    assert.equal(state.get('activeTrades').size, 1);
  }
  const traceStart = traces.length;
  if (delayMs) state.reserveExitSlot = async (...args) => {
    const result = await baseReserve(...args); now += delayMs; return result;
  };
  if (entrypoint === 'session') {
    await router._closeSourceTradeThroughExecution(name, trade);
  } else if (entrypoint === 'cutoff') {
    const cutoff = new TtpCutoffEnforcer({ stateManager: state, orderRouter: ctx.orderRouter,
      executeTrade: ctx.executeTrade, getExitPrice: () => 99999, assetClass: 'stocks', symbols: [symbol],
      brokerReconciliationEnabled: false, now: () => now,
      evalRuleEngine: { getTtpMarketTimeState: () => ({ enabled: true, liquidationEnabled: true,
        inLiquidationWindow: true, blocksNewEntries: true, currentDateET: '2026-12-16',
        cutoffMinute: 950, currentMinuteET: 955, phase: 'regular' }) } });
    await cutoff.enforce();
  } else await loop.checkExitsOnly(symbol);
  const rowsBeforeReload = structuredClone(state.get('closedTrades'));
  state.load();
  const rowsAfterReload = state.get('closedTrades');
  assert.deepEqual(rowsAfterReload, rowsBeforeReload, 'completed records survived actual save/load');
  const observation = { name, input: { ...scope, action, quantity, entryPrice, mark,
    eventTimeMs, evaluationTime: now, ageMs: now - eventTimeMs,
    configuredMaxAgeMs: Config.get('dataFeed.staleDataMaxAgeMs') },
    sessionEligibility: evidence, sessionRefusal, dispatched,
    remainingPositions: state.get('activeTrades').size, completedRecords: rowsAfterReload,
    persistedReloadVerified: true,
    executionTraces: traces.slice(traceStart).filter(event =>
      ['EXIT_ONLY_START', 'ORDER_EXECUTE_START', 'STATE_MUTATION', 'ORDER_BLOCKED'].includes(event.event)),
  };
  observation.staleFillReproduced = !native && !fresh && !evidence.current
    && dispatched.some(call => call.result.success === true)
    && observation.remainingPositions === 0 && rowsAfterReload.length === 1;
  observations.push(observation);
  console.log('PRICE_CASE ' + JSON.stringify(observation));
  assert.equal(dispatched.length, 1, 'fixture reached actual executor');
  assert.equal(dispatched[0].decision.exitReason, entrypoint === 'session' ? 'session_close' : entrypoint === 'cutoff' ? 'ttp_1550_liquidation' : 'max_hold_winner');
  const shouldClose = (fresh && !delayMs) || native;
  assert.equal(dispatched[0].result.success, shouldClose, JSON.stringify(dispatched[0].result));
  assert.equal(observation.remainingPositions, shouldClose ? 0 : 1);
  assert.equal(rowsAfterReload.length, shouldClose ? 1 : 0);
  if (!shouldClose) {
    assert.equal(dispatched[0].result.reason, 'execution_price_stale');
    assert.equal(state.get('activeTrades').get(name).pendingExitIntent ?? null, null);
  }
}

(async () => {
  console.log('SOURCE_IDENTITY ' + JSON.stringify(sources));
  for (const inputs of [
    { symbol: 'NVDA', action: 'SELL_SHORT', quantity: 2, entryPrice: 126,
      mark: 123.06, observedAgeMs: 421270 },
    { symbol: 'RIOT', action: 'BUY', quantity: 12, entryPrice: 16.38,
      mark: 16.735, observedAgeMs: 423503 },
  ]) {
    for (const fresh of [false, true]) await runCase({ ...inputs, fresh });
    await runCase({ ...inputs, fresh: true, frameAgeMs: 900000 });
    await runCase({ ...inputs, fresh: true, delayMs: 121000 });
    await runCase({ ...inputs, fresh: true, entrypoint: 'session' });
    for (const fresh of [false, true]) await runCase({ ...inputs, fresh, entrypoint: 'cutoff' });
    await runCase({ ...inputs, fresh: false, native: true });
  }
  console.log('PRICE_REPRODUCTION_RESULT ' + JSON.stringify({ sources,
    defectReproduced: observations.filter(item => item.staleFillReproduced).map(item => item.name),
    freshControlCompleted: observations.filter(item => item.sessionEligibility.current)
      .map(item => ({ name: item.name, remainingPositions: item.remainingPositions })),
    limits: ['Synthetic positions, market history, notifications and clock; original production modules unchanged.',
      'Real TradingLoop, IndicatorEngine, ExitContractManager, MaxHoldChecker, OrderExecutor, StateManager and TradeJournalBridge executed.',
      'This verifies the scoped corrected exit path; no full entry/runner/venue/browser acceptance.',
      'Entry features and pattern-memory service are outside this exit reproduction; their fixture warnings remain in the log.'] }));
  process.exit(0);
})().catch(error => { console.error(error.stack); process.exit(1); });
