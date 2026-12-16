'use strict';

// Method-boundary review probe, run through scripts/test-isolated.py only.
// Exact pinned production method bodies are extracted with Acorn, unchanged.
// Storage, a failed external candle provider, and execution/trace sinks are
// synthetic boundary fixtures. This does not claim an actual persisted fill.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const acorn = require('acorn');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const pinned = require('./pinned-source.json');
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
for (const [filename, source] of Object.entries(pinned.sources)) {
  assert.equal(hash(source), pinned.sha256[filename]);
}
// Overlay only inside the disposable sandbox so calendar/config dependencies
// cannot silently use unrelated dirty host sources.
for (const filename of ['foundation/ConfigLoader.js', 'foundation/MarketCalendar.js',
  'config/settings.json', 'config/internals.json']) {
  fs.writeFileSync(path.join(root, filename), pinned.sources[filename]);
}
const calendar = require(path.join(root, 'foundation/MarketCalendar.js'));
const internals = JSON.parse(pinned.sources['config/internals.json']);

function exactMethods(filename, names, bindings) {
  const source = pinned.sources[filename];
  const ast = acorn.parse(source, { ecmaVersion: 'latest', sourceType: 'script' });
  const classNode = ast.body.find(node => node.type === 'ClassDeclaration');
  assert.ok(classNode, filename);
  const methods = names.map(name => {
    const method = classNode.body.body.find(node => node.type === 'MethodDefinition' && node.key.name === name);
    assert.ok(method, `${filename}:${name}`);
    return source.slice(method.start, method.end);
  });
  return new Function(...Object.keys(bindings), `return {${methods.join(',\n')}};`)(...Object.values(bindings));
}

async function main() {
  const fixtureNow = Date.parse('2026-12-16T23:00:00Z');
  assert.equal(calendar.getMarketPhase(new Date(fixtureNow)).isRTH, false);
  const staleAt = Date.now() - 2 * 60 * 60 * 1000;
  const scope = { brokerId: 'alpaca', accountId: 'fixture-paper-account', accountIdSource: 'broker:fixture',
    executionMode: 'paper', assetClass: 'stocks', timeframe: '1m', symbol: 'TSLA' };
  const trade = { orderId: 'fixture-saved-position', tradeId: 'fixture-saved-position',
    ...scope, executionRoute: 'simulated', action: 'BUY', direction: 'long', pendingExitIntent: null };
  const trades = new Map([[trade.orderId, trade]]);
  const halts = new Map();
  const traces = [];
  const attempts = [];
  const stateManager = {
    state: { activeTrades: trades, lastPriceTimes: new Map([['TSLA', staleAt]]) },
    getLastPrice: symbol => symbol === 'TSLA' ? 100 : null,
    getBrokerOrders: () => [],
    getTradesBySymbol: symbol => [...trades.values()].filter(row => row.symbol === symbol),
    haltSymbol: async (symbol, reason, metadata) => { halts.set(symbol, { reason, ...metadata }); return { success: true }; },
    isSymbolHalted: symbol => halts.has(symbol),
    getSymbolHaltCode: symbol => halts.get(symbol)?.code,
    isPaused: () => false,
  };
  let sequence = 0;
  const emitTrace = (_ctx, event, fields) => traces.push({ event, fields });
  const createTraceId = prefix => `${prefix}:fixture:${++sequence}`;
  const transitionStore = {
    readStatus: () => ({ state: 'TARGET_ACTIVATED', recoveryRequired: false }),
    readEvents: () => [{ event: 'SESSION_TARGET_ACTIVATED', activeSession: 'stocks', runtimeScope: scope }],
    readBrokerIntents: () => [],
    nextEpoch: () => 2,
    recordTransitionEvent: (event, fields) => traces.push({ event, fields }),
  };
  const broker = { getBrokerName: () => 'alpaca', getCandles: async () => { throw new Error('fixture REST unavailable'); } };
  const routerMethods = exactMethods('core/SessionRouter.js', [
    '_activeTradeEntries', '_activeTradeCount', '_unsettledExecutionOrders', '_startupSessionChoice',
    '_paperStartupRestoreCheck', '_getTransitionStoreStatus', '_brokerIdForSession',
    '_assetClassForSession', '_cleanRuntimeAccountId', '_symbolsForSession',
    '_resolveSourceExitPrice', '_sourceTradeCloseAction', '_closeSourceTradeThroughExecution',
    '_forceCloseSourceTradesThroughExecution', 'completeStartup', '_checkTransition',
    '_targetSessionFromPhase', '_windDownCountdown', '_handleWindDownCountdown',
    '_windDownForceFlatten', '_readyForBoundarySwitch', '_resetWindDownState',
    '_createTransitionContext', '_transitionAt', '_currentTimeframe', '_emitSessionRouterTrace',
    '_nowIso', '_recordTransitionEvent', '_stateManagerReportsPaused', 'getEntryBlockStatus',
  ], { emitTrace, createTraceId,
    getMarketPhase: calendar.getMarketPhase, getNYTimeParts: calendar.getNYTimeParts,
    RTH_OPEN_MINUTE: 570,
    WIND_DOWN_SOFT_STOP_MINUTES: internals.sessionRouter.fixedPolicy.softStopMinutes,
    WIND_DOWN_WARN_MINUTES: internals.sessionRouter.fixedPolicy.warnMinutes,
    WIND_DOWN_FORCE_FLATTEN_MINUTES: internals.sessionRouter.fixedPolicy.forceFlattenMinutes,
    SESSION_ROUTER_WIND_DOWN_SOURCE: 'session_router_wind_down' });
  const router = Object.assign(Object.create(routerMethods), {
    mode: 'scheduled', stateManager, transitionStore, activeSession: null, activeBroker: null,
    startupReady: false, stopping: false, transitionInProgress: false, failedSafeMode: false,
    forceCloseOnSessionEnd: true, clock: () => fixtureNow, stockSymbols: ['TSLA'], cryptoSymbols: ['BTC-USD'],
    executeTrade: async (...args) => {
      attempts.push({ decision: args[0], price: args[2], symbol: args[7], timeframe: args[8] });
      return { success: false, reason: 'review_execution_sink_no_fill' };
    },
  });
  const runnerMethods = exactMethods('run-empire-v2.js', [
    'hydrateActiveTimeframeFromRest', '_getRestRecoveryScopeEnvelope', '_quarantineCandleDataSymbol', 'getTtpExitPrice',
  ], { stateManager, emitTrace, createTraceId,
    normalizeRuntimeSymbol: value => typeof value === 'string' ? value.toUpperCase() : value,
    resolvedConfig: { config: { mode: { backtest: false, execution: 'paper', candleSource: 'broker' } } } });
  const runner = Object.assign(Object.create(runnerMethods), {
    sessionRouter: router, config: { enableBacktestMode: false, executionMode: 'paper', dataFeed: internals.dataFeed },
    candleTimeframe: '1m', observationTimeframes: [], evaluationTimeframes: ['1m'], _shutdownRequested: false,
    tradingPair: 'TSLA', symbolContexts: new Map(), marketData: {},
    _getBootHydrationSymbols: () => ['TSLA'],
    _candleStore: { getHydrationLimit: () => 40, getCandles: () => [] },
    candleAggregator: { getIntervalMs: () => 60000 },
    getCandleScopeEnvelope: () => ({ ...scope }),
    tradingLoop: { _enqueueSymbolOperation: (_symbol, work) => work() },
    saveCandleHistory: () => ({ success: true, fixture: true }),
  });
  router.ctx = runner;
  router.getExitPrice = (...args) => runner.getTtpExitPrice(...args);

  const startupChoice = router._startupSessionChoice('crypto');
  const restoration = router._paperStartupRestoreCheck(
    { from: 'startup', to: startupChoice.session, timeframe: '1m' },
    { accountId: scope.accountId }, [...trades.entries()]);
  assert.equal(startupChoice.session, 'stocks');
  assert.equal(restoration.eligible, true);
  // Post-activation state whose owner eligibility was just checked above.
  // Full broker activation/journal persistence are not exercised by this probe.
  router.activeSession = startupChoice.session;
  router.activeBroker = broker;
  router.activeCallbackEpoch = 1;
  router.windDownPhase = 'switch_blocked';
  router.windDownDirection = 'stocks->crypto';
  const beforeReadyBlock = router.getEntryBlockStatus();
  await router._checkTransition();
  assert.equal(attempts.length, 0);
  const hydration = await runner.hydrateActiveTimeframeFromRest();
  assert.equal(hydration.status, 'degraded');
  assert.equal(hydration.unavailable[0].exitPriceEvidence.current, false);
  assert.equal(hydration.unavailable[0].closeFailures[0].reason, 'current_exit_price_unavailable');
  assert.equal(attempts.length, 0);
  assert.equal(trades.size, 1);

  // This is the runner's new unconditional handoff after hydration returns.
  await router.completeStartup();
  assert.equal(router.startupReady, true);
  assert.equal(attempts.length, 1);
  assert.equal(attempts[0].price, 100);
  assert.equal(attempts[0].decision.action, 'SELL');
  assert.equal(attempts[0].decision.exitReason, 'session_close');
  console.log(JSON.stringify({ candidate: pinned.candidate, sourceSha256: pinned.sha256,
    methodBoundaryProbe: true, fullBrokerActivationExercised: false, realFillExercised: false,
    startupChoice, restoration, beforeReadyBlock, fixtureMark: { price: 100, eventTimeMs: staleAt },
    hydration, afterCompleteStartup: { startupReady: router.startupReady, attemptedExits: attempts,
      retainedTrades: trades.size, failures: router.windDownFlattenFailures }, traces,
    stalePriceAttemptReproduced: true }, null, 2));
}

main().catch(error => { console.error(error.stack); process.exitCode = 1; });
