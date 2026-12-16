'use strict';

// Exact production method boundaries only. External venue replies, state-file
// writes, and final position accounting are explicit fixture boundaries.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const acorn = require('acorn');
require(path.join(process.cwd(), 'test/helpers/require-isolation.cjs'))();
const pinned = require('./pinned-callers-v4.json');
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

async function runCase(windDown, diagnosticModeInjection = false) {
  const calls = [];
  const traces = [];
  const stateManager = Object.assign({ state: { brokerOrders: {} },
    acquireLock: async () => undefined, releaseLock: () => undefined, getTradesBySymbol: () => [],
    _applyStateUpdatesLocked(updates) { Object.assign(this.state, structuredClone(updates)); return { success: true }; },
  }, exactMethods('core/StateManager.js', ['getBrokerOrders', 'saveBrokerOrder', 'updateBrokerOrder', '_brokerExecutionUpdates']));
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
    calls.push({ price: context.price, quantity: result.orderQuantity, eventTimeMs: result.brokerExecution.eventTimeMs });
    Object.assign(stateManager.state, stateManager._brokerExecutionUpdates(result.brokerExecution, { type: 'entry', trade: calls.at(-1) }));
    return { success: true, fixtureAccountingBoundary: true };
  };
  const alpaca = Object.assign({ toBrokerSymbol: value => value },
    exactMethods('brokers/AlpacaAdapter.js', ['getLimitPriceRules'], { ConfigLoader }));
  const context = { symbol: 'TSLA', price: 102,
    executionScope: { brokerId: 'alpaca', accountId: 'fixture-account', executionMode: 'paper', assetClass: 'stocks', timeframe: '1m' },
    decision: { action: 'BUY', decisionId: 'fixture-morning-limit' }, traceId: 'fixture-caller', signalId: 'fixture-caller-signal',
    exitPlan: null, exitIntent: null,
    entryPlan: { symbol: 'TSLA', side: 'buy', orderType: 'limit', limitPrice: 95,
      orderQuantity: 10, quantityUnit: 'shares', sizeUsd: 950,
      limitPriceResolution: { ...alpaca.getLimitPriceRules('TSLA', 95), limitPrice: 95, limitPriceText: '95.00' } },
  };
  const candle = { symbol: 'TSLA', brokerId: 'alpaca', timeframe: '1m',
    t: Date.parse('2026-12-16T20:34:00Z'), etime: Date.parse('2026-12-16T20:35:00Z'),
    o: 96, h: 103, l: 94, c: 102, v: 1000, historyComplete: true };
  const frame = { timeframe: '1m', priceHistory: [candle], retainedHistory: [candle], marketData: candle,
    indicatorEngine: { getSnapshot: () => ({ indicators: {} }), getRawState: () => ({ sr: {} }) },
    volumeProfile: { getProfile: () => ({}) }, emaCrossoverSignal: null, maDynamicSRSignal: null };
  const tradingLoop = Object.assign({ symbolOperationQueues: new Map(),
    _setSymbolAnalyzing: () => undefined, _dashboardScope: () => context.executionScope,
    _diag: () => undefined, _writeDecisionAutopsy: () => undefined,
    ctx: { backtestMode: false, paperTrading: true, orderExecutor: executor,
      getSymbolTimeframeContext: () => frame, strategyOrchestrator: { captureDecisionMtf: () => ({}) } },
  }, exactMethods('core/TradingLoop.js', ['_enqueueSymbolOperation', '_drainSymbolOperations',
    'captureDecisionInput', 'analyzeAndTrade', '_analyze'],
    { stateManager, ConfigLoader, emitTrace, createTraceId: () => 'fixture-generated-trace' }));
  const sessionRouter = Object.assign({ startupReady: true, activeSession: 'stocks', failedSafeMode: false,
    windDownPhase: windDown ? 'soft_stop' : null, windDownDirection: 'stocks->crypto',
    _stateManagerReportsPaused: () => true,
  }, exactMethods('core/SessionRouter.js', ['getEntryBlockStatus'], { SESSION_ROUTER_WIND_DOWN_SOURCE: 'session_router_wind_down' }));
  const runner = Object.assign({ tradingPair: 'TSLA', sessionRouter, tradingLoop,
    executeTrade: () => assert.fail('fixture must not create a new entry'), broadcastPatternAnalysis: () => undefined,
  }, exactMethods('run-empire-v2.js', ['_sessionRouterEntryBlock', 'runTradingCycle', 'analyzeAndTrade'],
    { normalizeRuntimeSymbol: value => value, emitTrace, createTraceId: () => 'fixture-generated-trace' }));
  Object.assign(runner, { orderExecutor: executor, orderRouter: executor.ctx.orderRouter,
    journalBridge: executor.ctx.runner.journalBridge, config: { executionMode: 'paper' },
    candleTimeframe: '1m', getSymbolTimeframeContext: () => frame,
    strategyOrchestrator: tradingLoop.ctx.strategyOrchestrator });
  const contextBindings = { ConfigLoader, indicatorEngine: frame.indicatorEngine, traiOwner: runner,
    resolvedConfig: { config: { mode: { backtest: false, paperTrading: true, execution: 'paper', testMode: false },
      backtest: { fast: false }, evalRules: settings.evalRules } },
    notifyTrade: () => undefined, notifyTradeClose: () => undefined, discordNotifier: {}, logTrade: () => undefined };
  executor.ctx = productionContext('OrderExecutor', runner, contextBindings);
  tradingLoop.ctx = productionContext('TradingLoop', runner, contextBindings);
  const actualConstructorModes = { executorPaperTrading: executor.ctx.paperTrading,
    loopHasPaperTrading: Object.hasOwn(tradingLoop.ctx, 'paperTrading'),
    loopPaperTrading: tradingLoop.ctx.paperTrading ?? null, loopBacktestMode: tradingLoop.ctx.backtestMode };
  // This diagnostic isolates the outer gate. It is explicitly not claimed as
  // current runner wiring; the two non-injected cases use the exact context.
  if (diagnosticModeInjection) tradingLoop.ctx.paperTrading = true;
  const actualNow = Date.now;
  try {
    Date.now = () => Date.parse('2026-12-16T15:00:00Z'); // 10:00 ET, before wind-down.
    await executor._submitSimulatedLimit(context, context.entryPlan);
    assert.equal(stateManager.getBrokerOrders().length, 1);
    const order = structuredClone(stateManager.getBrokerOrders()[0]);
    Date.now = () => candle.etime + 1;
    const decisionInput = tradingLoop.captureDecisionInput('TSLA', '1m');
    const runnerResult = await runner.runTradingCycle('TSLA', 'fixture-candle', '1m', decisionInput);
    await executor.reconcileBrokerOrders(); // Same no-candle call as the runtime monitor.
    const afterCandle = { accountingCalls: structuredClone(calls), pendingOrders: structuredClone(stateManager.getBrokerOrders()) };
    Date.now = () => Date.parse('2026-12-16T20:55:00Z');
    await executor.reconcileBrokerOrders({ cancelEntry: true }); // Actual force-flatten call contract.
    return { windDown, diagnosticModeInjection, actualConstructorModes, order, candle, runnerResult: runnerResult || null, afterCandle,
      afterForceCancel: { accountingCalls: calls, pendingOrders: stateManager.getBrokerOrders() }, traces };
  } finally { Date.now = actualNow; }
}

(async () => {
  const normal = await runCase(false);
  const windDown = await runCase(true);
  const diagnosticModeOnly = await runCase(false, true);
  const diagnosticModeOnlyWindDown = await runCase(true, true);
  assert.equal(normal.actualConstructorModes.executorPaperTrading, true);
  assert.equal(normal.actualConstructorModes.loopHasPaperTrading, false);
  assert.equal(normal.afterCandle.accountingCalls.length, 0);
  assert.equal(normal.afterCandle.pendingOrders.length, 1);
  assert.equal(diagnosticModeOnly.afterCandle.accountingCalls.length, 1);
  assert.equal(diagnosticModeOnly.afterCandle.accountingCalls[0].price, 95);
  assert.equal(diagnosticModeOnlyWindDown.afterCandle.accountingCalls.length, 0);
  assert.equal(windDown.runnerResult.reason, 'session_router_failed_safe_entry_block');
  assert.equal(windDown.afterCandle.accountingCalls.length, 0);
  assert.equal(windDown.afterCandle.pendingOrders.length, 1);
  assert.equal(windDown.afterForceCancel.accountingCalls.length, 0);
  assert.equal(windDown.afterForceCancel.pendingOrders.length, 0);
  console.log(JSON.stringify({ candidate: pinned.candidate, sourceSha256: pinned.sha256,
    boundaries: 'exact runner constructor context expressions/cycle/entry gate, Router block status, TradingLoop capture/queue/analysis and Executor order lifecycle; explicit separate mode-injection diagnostics; fixture warmup history and final accounting callback; no runtime/broker/disk operations',
    normal, windDown, diagnosticModeOnly, diagnosticModeOnlyWindDown }, null, 2));
})().catch(error => { console.error(error.stack); process.exitCode = 1; });

