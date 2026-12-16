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
const pinned = require('./pinned-source-v2.json');
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
for (const [filename, source] of Object.entries(pinned.sources)) {
  assert.equal(hash(source), pinned.sha256[filename]);
}
// Overlay only inside the disposable sandbox so calendar/config dependencies
// cannot silently use unrelated dirty host sources.
for (const filename of ['foundation/ConfigLoader.js', 'foundation/MarketCalendar.js',
  'config/settings.json', 'config/internals.json', 'core/session-router/TransitionStore.js', 'core/AtomicWrite.js']) {
  fs.writeFileSync(path.join(root, filename), pinned.sources[filename]);
}
const calendar = require(path.join(root, 'foundation/MarketCalendar.js'));
const TransitionStore = require(path.join(root, 'core/session-router/TransitionStore.js'));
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
  const staleAt = fixtureNow - 2 * 60 * 60 * 1000;
  const scope = { brokerId: 'alpaca', accountId: 'fixture-paper-account', accountIdSource: 'broker:fixture',
    executionMode: 'paper', assetClass: 'stocks', timeframe: '1m', symbol: 'TSLA' };
  const trade = { orderId: 'fixture-saved-position', tradeId: 'fixture-saved-position',
    ...scope, executionRoute: 'simulated', action: 'BUY', direction: 'long', pendingExitIntent: null };
  const trades = new Map([[trade.orderId, trade]]);
  const halts = new Map();
  const traces = [];
  const attempts = [];
  const stateManager = {
    state: { activeTrades: trades, lastPrices: new Map([['TSLA', 100]]), lastPriceTimes: new Map([['TSLA', staleAt]]) },
    getBrokerOrders: () => [],
    getTradesBySymbol: symbol => [...trades.values()].filter(row => row.symbol === symbol),
    haltSymbol: async (symbol, reason, metadata) => { halts.set(symbol, { reason, ...metadata }); return { success: true }; },
    isSymbolHalted: symbol => halts.has(symbol),
    getSymbolHaltCode: symbol => halts.get(symbol)?.code,
    isPaused: () => false,
  };
  Object.assign(stateManager, exactMethods('core/StateManager.js', ['getLastPrice', 'updateLastPrice'], {}));
  let sequence = 0;
  const emitTrace = (_ctx, event, fields) => traces.push({ event, fields });
  const createTraceId = prefix => `${prefix}:fixture:${++sequence}`;
  const transitionStore = new TransitionStore({ dir: '/tmp/startup-owner-independent-review-v2',
    clock: () => fixtureNow, staleLockMs: 300000, ownerId: 'independent-review-fixture' });
  transitionStore.recordTransitionEvent('SESSION_TARGET_ACTIVATED', { transitionId: 'fixture-prior-activation',
    epoch: 1, from: 'startup', to: 'stocks', activeSession: 'stocks', runtimeScope: scope });
  const broker = { getBrokerName: () => 'alpaca', getCandles: async () => { throw new Error('fixture REST unavailable'); } };
  const routerMethods = exactMethods('core/SessionRouter.js', [
    '_activeTradeEntries', '_activeTradeCount', '_unsettledExecutionOrders', '_startupSessionChoice',
    '_paperStartupRestoreCheck', '_getTransitionStoreStatus', '_brokerIdForSession',
    '_assetClassForSession', '_cleanRuntimeAccountId', '_symbolsForSession',
    '_sourceExitPriceEvidence', '_sourceTradeCloseAction', '_closeSourceTradeThroughExecution',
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

  // The runner still completes after a degraded receipt; the shared source
  // owner now must retain the position without forwarding its stale price.
  await router.completeStartup();
  assert.equal(router.startupReady, true);
  assert.equal(attempts.length, 0);
  assert.equal(trades.size, 1);
  assert.equal(router.activeSession, 'stocks');
  assert.equal(router.windDownFlattenComplete, false);
  assert.equal(router.windDownFlattenFailures[0].reason, 'current_exit_price_unavailable');
  const staleCompletion = { startupReady: router.startupReady, attemptedExits: attempts.length,
    retainedTrades: trades.size, activeSession: router.activeSession,
    failures: structuredClone(router.windDownFlattenFailures) };
  const durableAfterStale = transitionStore.readStatus();
  assert.equal(durableAfterStale.state, 'RECOVERY_REQUIRED');
  const lockAfterStale = transitionStore.acquireLock({ transitionId: 'fixture-handoff-after-stale', epoch: 3 });
  assert.equal(lockAfterStale.success, false);
  assert.equal(lockAfterStale.recoveryRequired, true);

  const priceCases = [];
  for (const item of [
    { name: 'missing_timestamp', price: 100, time: null, expected: false },
    { name: 'future_timestamp', price: 100, time: fixtureNow + 1, expected: false },
    { name: 'stale_by_one_ms', price: 100, time: fixtureNow - internals.dataFeed.staleDataMaxAgeMs - 1, expected: false },
    { name: 'at_freshness_boundary', price: 100, time: fixtureNow - internals.dataFeed.staleDataMaxAgeMs, expected: true },
    { name: 'fresh', price: 101, time: fixtureNow - 1000, expected: true },
  ]) {
    stateManager.state.lastPrices.clear();
    stateManager.state.lastPriceTimes.clear();
    if (item.time === null) stateManager.state.lastPrices.set('TSLA', item.price);
    else assert.equal(stateManager.updateLastPrice('TSLA', item.price, item.time), true);
    const evidence = router._sourceExitPriceEvidence('TSLA');
    assert.equal(evidence.current, item.expected, item.name);
    const previousAttempts = attempts.length;
    const result = await router._closeSourceTradeThroughExecution(trade.orderId, trade);
    assert.equal(result.closed, false);
    assert.equal(result.reason, item.expected ? 'source_exit_not_complete' : 'current_exit_price_unavailable');
    assert.equal(attempts.length, previousAttempts + (item.expected ? 1 : 0));
    priceCases.push({ name: item.name, evidence, result, dispatched: attempts.length > previousAttempts });
  }

  // Verify the data-recovery caller records an unclosed current-price dispatch
  // as a failure instead of claiming a completed close.
  const freshQuarantine = await runner._quarantineCandleDataSymbol('TSLA', '1m',
    'fixture REST unavailable after fresh native observation', scope, 'unavailable');
  assert.equal(freshQuarantine.closedTrades.length, 0);
  assert.equal(freshQuarantine.closeFailures.length, 1);
  assert.equal(freshQuarantine.closeFailures[0].reason, 'source_exit_not_complete');
  assert.equal(freshQuarantine.remainingTradeIds.length, 1);

  const transitionContext = router._createTransitionContext('stocks', 'crypto', new Date(fixtureNow));
  const freshBulk = await router._forceCloseSourceTradesThroughExecution(transitionContext, 'stocks');
  assert.equal(freshBulk.closed.length, 0);
  assert.equal(freshBulk.failures.length, 1);
  assert.equal(freshBulk.failures[0].reason, 'source_exit_not_complete');
  await router._windDownForceFlatten(new Date(fixtureNow), { from: 'stocks', to: 'crypto' });
  assert.equal(router.windDownFlattenComplete, false);
  assert.equal(router.windDownFlattenFailures[0].reason, 'source_exit_not_complete');

  // Same real owner must preserve short-side action semantics.
  trade.action = 'SELL_SHORT'; trade.direction = 'short';
  const shortResult = await router._closeSourceTradeThroughExecution(trade.orderId, trade);
  assert.equal(shortResult.closed, false);
  assert.equal(attempts.at(-1).decision.action, 'COVER');
  assert.equal(attempts.at(-1).price, 101);

  router.forceCloseOnSessionEnd = false;
  const attemptsBeforeDisabled = attempts.length;
  const disabled = await router._forceCloseSourceTradesThroughExecution(transitionContext, 'stocks');
  assert.equal(disabled.closed.length, 0);
  assert.equal(disabled.failures.length, 1);
  assert.equal(attempts.length, attemptsBeforeDisabled);
  console.log(JSON.stringify({ candidate: pinned.candidate, sourceSha256: pinned.sha256,
    methodBoundaryProbe: true, fullBrokerActivationExercised: false, realFillExercised: false,
    startupChoice, restoration, beforeReadyBlock, originalStaleMark: { price: 100, eventTimeMs: staleAt },
    hydration, staleCompletion, durableAfterStale, lockAfterStale,
    priceCases, freshQuarantine, freshBulk, shortResult, disabled,
    attempts, traces, stalePriceDispatchPrevented: true, unclosedResultsPreserved: true }, null, 2));
}

main().catch(error => { console.error(error.stack); process.exitCode = 1; });
