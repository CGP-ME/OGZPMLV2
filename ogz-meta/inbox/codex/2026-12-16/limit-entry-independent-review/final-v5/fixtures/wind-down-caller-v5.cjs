'use strict';

// Exact production method boundaries only. External venue replies, state-file
// writes, and final position accounting are explicit fixture boundaries.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const acorn = require('acorn');
require(path.join(process.cwd(), 'test/helpers/require-isolation.cjs'))();
const pinned = require('./pinned-callers-v5.json');
for (const [filename, source] of Object.entries(pinned.sources)) {
  assert.equal(crypto.createHash('sha256').update(source).digest('hex'), pinned.sha256[filename], filename);
}
const settings = JSON.parse(pinned.sources['config/settings.json']);
const internals = JSON.parse(pinned.sources['config/internals.json']);
const at = (object, key) => key.split('.').reduce((value, part) => value[part], object);
const ConfigLoader = { get: key => at(settings, key), getInternalsFileValue: key => at(internals, key) };
function moduleText(filename, dependencies = {}) {
  const module = { exports: {} };
  new Function('module', 'exports', 'require', pinned.sources[filename])(
    module, module.exports, name => {
      assert.ok(Object.hasOwn(dependencies, name), `unprovided dependency ${filename}:${name}`);
      return dependencies[name];
    });
  return module.exports;
}
const registry = moduleText('core/AssetRegistry.js');
const getMarketCalendar = moduleText('foundation/MarketCalendar.js', { './ConfigLoader': ConfigLoader }).getInstance;
const FeeModel = moduleText('core/FeeModel.js', { '../foundation/ConfigLoader': ConfigLoader });
function exactMethods(filename, names, bindings = {}, functionNames = []) {
  const source = pinned.sources[filename];
  const ast = acorn.parse(source, { ecmaVersion: 'latest', sourceType: 'script' });
  const classNode = ast.body.find(node => node.type === 'ClassDeclaration');
  assert.ok(classNode, filename);
  const methods = names.map(name => {
    const method = classNode.body.body.find(node => node.type === 'MethodDefinition' && node.key.name === name);
    assert.ok(method, `${filename}:${name}`);
    return source.slice(method.start, method.end);
  });
  const declarations = functionNames.map(name => {
    const fn = ast.body.find(node => node.type === 'FunctionDeclaration' && node.id.name === name);
    assert.ok(fn, `${filename}:${name}`);
    return source.slice(fn.start, fn.end);
  });
  return new Function(...Object.keys(bindings), `${declarations.join('\n')}\nreturn {${methods.join(',\n')}};`)(...Object.values(bindings));
}

function productionContext(constructorName, owner, bindings) {
  const source = pinned.sources['run-empire-v2.js'];
  const ast = acorn.parse(source, { ecmaVersion: 'latest', sourceType: 'script' });
  const found = [];
  function visit(node) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'NewExpression' && node.callee?.name === constructorName) found.push(node.arguments[0]);
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(visit);
      else if (value && typeof value === 'object') visit(value);
    }
  }
  visit(ast);
  assert.equal(found.length, 1, constructorName);
  const code = source.slice(found[0].start, found[0].end);
  return new Function(...Object.keys(bindings), `return (${code});`).call(owner, ...Object.values(bindings));
}

async function runCase({ name, windDown = false, queued = false, touch = true,
  cancelBeforeCandle = false, mode = 'paper', gateChangesWhileQueued = false }) {
  const fills = [];
  const positions = [];
  const closeReads = [];
  const traces = [];
  const sequence = [];
  const stateManager = Object.assign({ state: { brokerOrders: {} },
    acquireLock: async () => undefined, releaseLock: () => undefined,
    // Full position exits are outside this method fixture. The accounting
    // recorder is observed separately by the force-close callback below.
    getTradesBySymbol: () => [],
    _applyStateUpdatesLocked(updates) { Object.assign(this.state, structuredClone(updates)); return { success: true }; },
  }, exactMethods('core/StateManager.js', ['getBrokerOrders', 'saveBrokerOrder', 'updateBrokerOrder', '_brokerExecutionUpdates']));
  const realUpdate = stateManager.updateBrokerOrder;
  stateManager.updateBrokerOrder = async function(id, updates) {
    if (updates.cancelRequested) sequence.push('cancel_requested');
    return realUpdate.call(this, id, updates);
  };
  const emitTrace = (_ctx, event, fields) => traces.push({ event, fields });
  const executor = Object.assign({ brokerOrderWork: new Map(), ctx: {
    backtestMode: false, paperTrading: true,
    orderRouter: { normalizeSymbol: value => value },
    runner: { journalBridge: { recordEntry: () => ({ journalRecorded: true }) } },
  } }, exactMethods('core/OrderExecutor.js', ['_isEntryAction', '_submitSimulatedLimit', '_simulatedLimitEvidence',
    '_reconcileBrokerExecution', 'reconcileBrokerOrders', '_executionEvidenceIssue',
    '_recordBrokerExecutionReceipts', '_recordBrokerExecutionUnavailable'],
    { stateManager, ConfigLoader, FeeModel, getMarketCalendar, randomUUID: crypto.randomUUID, emitTrace }));
  executor._completeTradeExecution = async (context, result) => {
    sequence.push('accounting_fill');
    const fill = { symbol: context.symbol, price: context.price, quantity: result.orderQuantity,
      eventTimeMs: result.brokerExecution.eventTimeMs };
    fills.push(fill); positions.push(fill);
    Object.assign(stateManager.state, stateManager._brokerExecutionUpdates(result.brokerExecution, { type: 'entry', trade: fill }));
    return { success: true, fixtureAccountingBoundary: true };
  };
  const alpaca = Object.assign({ toBrokerSymbol: value => value },
    exactMethods('brokers/AlpacaAdapter.js', ['getLimitPriceRules'], { ConfigLoader }));
  const context = { symbol: 'TSLA', price: 102,
    executionScope: { brokerId: 'alpaca', accountId: 'fixture-account', executionMode: mode, assetClass: 'stocks', timeframe: '1m' },
    decision: { action: 'BUY', decisionId: 'fixture-morning-limit' }, traceId: 'fixture-caller', signalId: 'fixture-caller-signal',
    exitPlan: null, exitIntent: null,
    entryPlan: { symbol: 'TSLA', side: 'buy', orderType: 'limit', limitPrice: 95,
      orderQuantity: 10, quantityUnit: 'shares', sizeUsd: 950,
      limitPriceResolution: { ...alpaca.getLimitPriceRules('TSLA', 95), limitPrice: 95, limitPriceText: '95.00' } },
  };
  const candle = { symbol: 'TSLA', brokerId: 'alpaca', timeframe: '1m',
    t: Date.parse(queued ? '2026-12-16T20:54:00Z' : '2026-12-16T20:34:00Z'),
    etime: Date.parse(queued ? '2026-12-16T20:55:00Z' : '2026-12-16T20:35:00Z'),
    o: 96, h: 103, l: touch ? 94 : 96, c: 102, v: 1000, historyComplete: true };
  const frame = { timeframe: '1m', priceHistory: [candle], retainedHistory: [candle], marketData: candle,
    indicatorEngine: { getSnapshot: () => ({ indicators: {} }), getRawState: () => ({ sr: {} }) },
    volumeProfile: { getProfile: () => ({}) }, emaCrossoverSignal: null, maDynamicSRSignal: null };
  const tradingLoop = Object.assign({ symbolOperationQueues: new Map(),
    _setSymbolAnalyzing: () => undefined, _dashboardScope: () => context.executionScope,
    _diag: () => undefined, _writeDecisionAutopsy: () => undefined,
    ctx: { getSymbolTimeframeContext: () => frame, strategyOrchestrator: { captureDecisionMtf: () => ({}) } },
  }, exactMethods('core/TradingLoop.js', ['_enqueueSymbolOperation', '_drainSymbolOperations', 'waitForPendingOperations',
    'captureDecisionInput', 'analyzeAndTrade', '_analyze'],
    { stateManager, ConfigLoader, emitTrace, createTraceId: () => 'fixture-generated-trace' }));
  const sessionRouter = Object.assign({ startupReady: true, activeSession: 'stocks', failedSafeMode: false,
    windDownPhase: windDown ? 'soft_stop' : null, windDownDirection: 'stocks->crypto',
    _stateManagerReportsPaused: () => true, _unsettledExecutionOrders: () => stateManager.getBrokerOrders(),
    _activeTradeCount: () => positions.length, _createTransitionContext: (from, to, now, details) => ({ from, to, ...details }),
    _brokerIdForSession: session => session === 'stocks' ? 'alpaca' : 'kraken',
    _symbolsForSession: session => session === 'stocks' ? ['TSLA'] : ['BTC-USD'],
    _currentTimeframe: () => '1m', _transitionAt: now => now.toISOString(),
    _emitSessionRouterTrace: (event, fields) => traces.push({ event, fields }),
    _forceCloseSourceTradesThroughExecution: async () => {
      sequence.push('force_close_read');
      closeReads.push(structuredClone(positions));
      return { closed: positions.splice(0), failures: [], fixtureCloseBoundary: true };
    },
  }, exactMethods('core/SessionRouter.js', ['getEntryBlockStatus', '_windDownForceFlatten'],
    { SESSION_ROUTER_WIND_DOWN_SOURCE: 'session_router_wind_down' }));
  const runner = Object.assign({ tradingPair: 'TSLA', sessionRouter, tradingLoop,
    executeTrade: () => assert.fail('fixture must not create a new entry'), broadcastPatternAnalysis: () => undefined,
  }, exactMethods('run-empire-v2.js', ['_sessionRouterEntryBlock', 'runTradingCycle', 'analyzeAndTrade'],
    { normalizeRuntimeSymbol: value => value, emitTrace, createTraceId: () => 'fixture-generated-trace' }));
  Object.assign(runner, { orderExecutor: executor, orderRouter: executor.ctx.orderRouter,
    journalBridge: executor.ctx.runner.journalBridge, config: { executionMode: mode },
    candleTimeframe: '1m', getSymbolTimeframeContext: () => frame,
    strategyOrchestrator: tradingLoop.ctx.strategyOrchestrator });
  sessionRouter.ctx = runner;
  const contextBindings = { ConfigLoader, indicatorEngine: frame.indicatorEngine, traiOwner: runner,
    resolvedConfig: { config: { mode: { backtest: mode === 'backtest', paperTrading: mode === 'paper', execution: mode, testMode: false },
      backtest: { fast: false }, evalRules: settings.evalRules } },
    notifyTrade: () => undefined, notifyTradeClose: () => undefined, discordNotifier: {}, logTrade: () => undefined };
  executor.ctx = productionContext('OrderExecutor', runner, contextBindings);
  tradingLoop.ctx = productionContext('TradingLoop', runner, contextBindings);
  const actualConstructorModes = { executorPaperTrading: executor.ctx.paperTrading,
    loopHasPaperTrading: Object.hasOwn(tradingLoop.ctx, 'paperTrading'),
    loopPaperTrading: tradingLoop.ctx.paperTrading, loopBacktestMode: tradingLoop.ctx.backtestMode };
  const actualNow = Date.now;
  const forceAt = Date.parse('2026-12-16T20:55:00.100Z');
  const forceFlatten = async () => {
    sequence.push('force_flatten_requested');
    sessionRouter.windDownPhase = 'force_flatten';
    await sessionRouter._windDownForceFlatten(new Date(forceAt), { from: 'stocks', to: 'crypto' });
    sequence.push('force_flatten_completed');
  };
  try {
    Date.now = () => Date.parse('2026-12-16T15:00:00Z');
    if (mode !== 'live') {
      context.replayTimestamp = Date.now();
      await executor._submitSimulatedLimit(context, context.entryPlan);
      assert.equal(stateManager.getBrokerOrders().length, 1);
    }
    if (cancelBeforeCandle) {
      Date.now = () => candle.t - 100;
      await forceFlatten();
      assert.equal(stateManager.getBrokerOrders().length, 0);
    }
    Date.now = () => candle.etime + 1;
    let release;
    let prior;
    if (queued) {
      prior = tradingLoop._enqueueSymbolOperation('TSLA', async () => {
        sequence.push('symbol_hold_started');
        await new Promise(resolve => { release = resolve; });
        sequence.push('symbol_hold_released');
      });
    }
    const input = tradingLoop.captureDecisionInput('TSLA', '1m');
    const cycle = runner.runTradingCycle('TSLA', 'fixture-candle', '1m', input);
    let force;
    let beforeRelease = null;
    if (queued) {
      assert.equal(tradingLoop.symbolOperationQueues.get('TSLA').items.length, 2);
      assert.equal(executor.brokerOrderWork.size, 0);
      // Change the live frame after capture; the queued operation must retain
      // its original candle rather than consult a later non-touching bar.
      frame.priceHistory = [{ ...candle, t: candle.etime, etime: candle.etime + 60000, l: 100, o: 101 }];
      frame.marketData = frame.priceHistory[0];
      if (gateChangesWhileQueued) sessionRouter.windDownPhase = 'soft_stop';
      Date.now = () => forceAt;
      let completed = false;
      force = forceFlatten().then(() => { completed = true; });
      await Promise.resolve();
      await Promise.resolve();
      beforeRelease = { forceCompleted: completed, fills: fills.length,
        pendingOrders: stateManager.getBrokerOrders().length,
        cancellationWritten: sequence.includes('cancel_requested'), closeReads: closeReads.length };
      assert.deepEqual(beforeRelease, { forceCompleted: false, fills: 0, pendingOrders: 1,
        cancellationWritten: false, closeReads: 0 });
      release();
    }
    const runnerResult = await cycle;
    if (prior) await prior;
    if (force) await force;
    const afterCandle = { fills: structuredClone(fills), pendingOrders: stateManager.getBrokerOrders().length };
    if (!queued && !cancelBeforeCandle) {
      Date.now = () => forceAt;
      await forceFlatten();
    }
    const gated = windDown || queued || cancelBeforeCandle;
    assert.equal(traces.some(row => row.event === 'ANALYSIS_START'), !gated);
    if (gated) assert.equal(runnerResult.reason, 'session_router_failed_safe_entry_block');
    assert.equal(fills.length, touch && !cancelBeforeCandle && mode !== 'live' ? 1 : 0);
    if (fills.length) {
      assert.equal(fills[0].price, 95);
      assert.equal(fills[0].quantity, 10);
      assert.equal(fills[0].eventTimeMs, candle.etime);
      assert.equal(closeReads[0].length, 1);
      assert.ok(sequence.indexOf('accounting_fill') < sequence.indexOf('force_close_read'));
    }
    assert.equal(stateManager.getBrokerOrders().length, 0);
    assert.equal(executor.brokerOrderWork.size, 0);
    assert.equal(tradingLoop.symbolOperationQueues.size, 0);
    assert.equal(sessionRouter.windDownFlattenComplete, true);
    return { name, mode, actualConstructorModes, windDown, queued, touch, cancelBeforeCandle, gateChangesWhileQueued,
      candle, beforeRelease, runnerResult: runnerResult || null, afterCandle, fills, closeReads, sequence,
      pendingOrders: stateManager.getBrokerOrders().length, orderWorkers: executor.brokerOrderWork.size,
      symbolQueues: tradingLoop.symbolOperationQueues.size,
      traces: traces.map(row => ({ event: row.event, ...Object.fromEntries(
        ['symbol', 'reason', 'status', 'filledQuantity', 'newlyAppliedQuantity', 'terminal', 'closedCount', 'remainingActiveTrades']
          .filter(key => Object.hasOwn(row.fields, key)).map(key => [key, row.fields[key]])) })) };
  } finally { Date.now = actualNow; }
}

(async () => {
  const cases = [];
  for (const options of [
    { name: 'actual-paper-constructor-normal' },
    { name: 'actual-paper-soft-stop', windDown: true },
    { name: 'accepted-touch-queued-before-force-flatten', windDown: true, queued: true },
    { name: 'accepted-non-touch-queued-before-force-flatten', windDown: true, queued: true, touch: false },
    { name: 'entry-gate-changes-while-candle-waits', queued: true, gateChangesWhileQueued: true },
    { name: 'cancellation-before-later-candle', windDown: true, cancelBeforeCandle: true },
    { name: 'actual-backtest-constructor-normal', mode: 'backtest' },
    { name: 'actual-live-constructor-has-no-simulated-order', mode: 'live', windDown: true },
  ]) cases.push(await runCase(options));
  console.log(JSON.stringify({ candidate: pinned.candidate, sourceSha256: pinned.sha256,
    boundaries: 'actual constructor context expressions, runner cycle, Router entry block and force-flatten ordering, real TradingLoop capture/symbol queue/analysis and real Executor order lifecycle; fixture accounting, closing, lock/filesystem and transition metadata boundaries; live case checks mode/gate only with no order; no runtime/provider/broker operations',
    cases }, null, 2));
})().catch(error => { console.error(error.stack); process.exitCode = 1; });

