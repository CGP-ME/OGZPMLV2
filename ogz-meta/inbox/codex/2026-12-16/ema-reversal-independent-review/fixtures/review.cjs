'use strict';

// Independent, disposable review of one immutable EMA input contract.
// State reads, trace delivery and final trade dispatch are recording boundaries.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const acorn = require('acorn');
const bundle = JSON.parse(fs.readFileSync(path.join(__dirname, 'pinned-source.json'), 'utf8'));
assert.equal(bundle.candidate, '5d95efb7be47179ef6f9e0a5ec4e2d849d785024');
for (const group of [bundle.files, bundle.baseline]) {
  for (const [name, record] of Object.entries(group)) {
    assert.equal(crypto.createHash('sha256').update(record.source).digest('hex'), record.sha256, name);
  }
}

const settings = JSON.parse(bundle.files['config/settings.json'].source);
const internals = JSON.parse(bundle.files['config/internals.json'].source);
const lookup = (obj, key) => key.split('.').reduce((value, part) => value?.[part], obj);
const configReads = new Set();
const config = {
  get(key, fallback) {
    configReads.add(key);
    const value = key.startsWith('internals.')
      ? lookup(internals, key.slice('internals.'.length)) : lookup(settings, key);
    if (value === undefined && arguments.length < 2) throw new Error(`Unresolved pinned configuration: ${key}`);
    return value === undefined ? fallback : value;
  },
  getInternalsFileValue(key) {
    configReads.add(`internals.${key}`);
    const value = lookup(internals, key);
    assert.notEqual(value, undefined, key);
    return value;
  },
  getTimeframeConfig(timeframe) { return settings.timeframeConfig[timeframe]; },
};
const strategyConfig = {
  ...settings.strategies.EMASMACrossover,
  ...settings.launchProfiles.paper.strategyBehavior.emaCrossover,
};
const traces = [];
const traceBoundary = { emitTrace: (_ctx, event, payload) => traces.push({ event, payload }) };
const moduleCache = new Map();
const loadModule = (file, overrideSource = null) => {
  if (!overrideSource && moduleCache.has(file)) return moduleCache.get(file).exports;
  const source = overrideSource ?? bundle.files[file]?.source;
  assert.equal(typeof source, 'string', `Pinned source required: ${file}`);
  const module = { exports: {} };
  if (!overrideSource) moduleCache.set(file, module);
  const localRequire = request => {
    if (request === 'crypto' || request === 'node:crypto') return crypto;
    assert.ok(request.startsWith('.'), `Unexpected import ${file}: ${request}`);
    let resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), request));
    if (!path.posix.extname(resolved)) resolved += '.js';
    if (resolved === 'foundation/ConfigLoader.js') return config;
    if (resolved === 'core/TraceSpine.js') return traceBoundary;
    if (resolved === 'core/IndicatorCalculator.js') return { IndicatorCalculator: new Proxy({}, {
      get(_target, key) { throw new Error(`Unexercised indicator boundary invoked: ${String(key)}`); },
    }) };
    return loadModule(resolved);
  };
  new Function('require', 'module', 'exports', source)(localRequire, module, module.exports);
  return module.exports;
};
const EMA = loadModule('modules/EMASMACrossoverSignal.js');
const BaselineEMA = loadModule('modules/EMASMACrossoverSignal.js', bundle.baseline['modules/EMASMACrossoverSignal.js'].source);
const PolicyBuilder = loadModule('core/PolicyBuilder.js');
const { freezePolicy } = loadModule('core/dto/FrozenExitPolicy.js');
const { ExitContractManager } = loadModule('core/ExitContractManager.js');
const { positionEffectFromAction } = loadModule('core/PositionEffect.js');
const ecm = new ExitContractManager();

const parsed = new Map();
function ast(file) {
  if (!parsed.has(file)) parsed.set(file, acorn.parse(bundle.files[file].source, { ecmaVersion: 'latest', sourceType: 'script', locations: true }));
  return parsed.get(file);
}
function findNodes(root, predicate, found = []) {
  if (!root || typeof root !== 'object') return found;
  if (typeof root.type === 'string' && predicate(root)) found.push(root);
  for (const [key, value] of Object.entries(root)) {
    if (key === 'loc') continue;
    if (Array.isArray(value)) value.forEach(item => findNodes(item, predicate, found));
    else if (value && typeof value === 'object') findNodes(value, predicate, found);
  }
  return found;
}
function sourceOf(file, node) { return bundle.files[file].source.slice(node.start, node.end); }
function exactNode(file, predicate, label) {
  const nodes = findNodes(ast(file), predicate);
  assert.equal(nodes.length, 1, `${label}: expected one exact source node`);
  return nodes[0];
}
function method(file, name, bindings) {
  const node = exactNode(file, node => node.type === 'MethodDefinition' && node.key.name === name, name);
  return new Function(...Object.keys(bindings), `return ({${sourceOf(file, node)}})[${JSON.stringify(name)}];`)(...Object.values(bindings));
}
const orchestratorFile = 'core/StrategyOrchestrator.js';
const callbackNode = exactNode(orchestratorFile,
  node => node.type === 'ArrowFunctionExpression' && node.loc.start.line === 1463, 'EMA registration callback');
const normalizeNode = exactNode(orchestratorFile,
  node => node.type === 'FunctionDeclaration' && node.id.name === 'normalizeTimeframeValue', 'timeframe normalizer');
const winnerNodes = [2824, 2825, 2848].map(line => exactNode(orchestratorFile,
  node => ['VariableDeclaration', 'IfStatement', 'ExpressionStatement'].includes(node.type) && node.loc.start.line === line,
  `winner handoff statement ${line}`));
const handoff = new Function('winner', 'timeframe', 'ecm', 'publicWinnerConfidence',
  `${sourceOf(orchestratorFile, normalizeNode)}\nlet signalOverrides = {}; let exitContract; const volPct = 0;\n`
  + winnerNodes.map(node => sourceOf(orchestratorFile, node)).join('\n')
  + '\nreturn { exitContract, signalOverrides, winnerTimeframe };');

const start = Date.parse('2026-11-17T14:30:00Z');
const frameMs = 15 * 60 * 1000;
function candle(close, index) {
  return { open: close, high: close + 0.2, low: close - 0.2, close, volume: 1000,
    t: start + index * frameMs, etime: start + (index + 1) * frameMs, complete: true };
}
function entryHistory(direction) {
  return Array.from({ length: 220 }, (_unused, index) => candle(
    direction === 'long' ? 99.78 + index * 0.001 : 100.22 - index * 0.001, index));
}
function reversedHistory(history, direction) {
  const original = history.at(-1).close;
  return [...history, ...Array.from({ length: 12 }, (_unused, index) => candle(
    original + (direction === 'long' ? -1 : 1) * 0.01 * (index + 1), history.length + index))];
}
function realCallback(module) {
  const owner = {
    minStrategyConfidence: settings.confidence.minStrategyConfidence,
    strategyDiagnostics: false,
    _getSymbolStrategyModule(name, symbol, timeframe) {
      assert.equal(name, 'EMASMACrossover'); assert.equal(symbol, 'SPY'); assert.equal(timeframe, '15m');
      return module;
    },
  };
  return new Function('ConfigLoader', 'EMASMACrossoverSignal', 'emaCrossoverModule', 'diagEMA',
    `return (function () { return ${sourceOf(orchestratorFile, callbackNode)}; }).call(this);`)
    .call(owner, config, EMA, module, { evaluated: 0, moduleNonNull: 0, nonNeutral: 0, passedConf: 0 });
}
function makeEntry(direction) {
  const history = entryHistory(direction);
  const callback = realCallback(new EMA(strategyConfig));
  const selected = callback({ priceHistory: history, extras: { symbol: 'SPY', timeframe: '15m' } });
  assert.ok(selected, 'Real registered strategy emitted a selectable signal');
  assert.equal(selected.direction, direction === 'long' ? 'buy' : 'sell');
  const winner = { ...selected, strategyName: 'EMASMACrossover', timeframe: '15m' };
  const produced = handoff(winner, '1m', ecm, selected.confidence);
  assert.equal(produced.winnerTimeframe, '15m');
  assert.equal(produced.exitContract.emaCrossReversal.timeframe, '15m');
  const policy = PolicyBuilder.buildForTrade({
    strategyName: winner.strategyName, exitContract: produced.exitContract,
    nowMs: history.at(-1).etime, volatility: 0, confidence: selected.confidence,
    marketCondition: 'trending', entryDirection: direction, configReader: config,
  });
  const restored = freezePolicy(JSON.parse(JSON.stringify(policy)));
  assert.deepEqual(restored, policy);
  assert.ok(Object.isFrozen(restored.contract.emaCrossReversal.entry));
  assert.ok(Object.isFrozen(restored.contract.emaCrossReversal.definition));
  const entryFast = restored.contract.emaCrossReversal.entry.fastValue;
  selected.signalData.emaCrossReversal.entry.fastValue = -999;
  assert.equal(restored.contract.emaCrossReversal.entry.fastValue, entryFast);
  assert.equal(produced.exitContract.emaCrossReversal.entry.fastValue, entryFast);
  const trade = {
    id: `ema-${direction}`, orderId: `entry-${direction}`, symbol: 'SPY', timeframe: '15m',
    entryStrategy: 'EMASMACrossover', direction, action: direction === 'long' ? 'BUY' : 'SELL_SHORT',
    entryTime: history.at(-1).etime, entryPrice: history.at(-1).close,
    entryOrderQuantity: 10, remainingOrderQuantity: 10, tradeRevision: 0,
    size: history.at(-1).close * 10, sizeUsd: history.at(-1).close * 10,
    frozenExitPolicy: restored, exitContract: produced.exitContract,
    highestPrice: history.at(-1).close, lowestPrice: history.at(-1).close, maxProfitPercent: 0,
    brokerId: 'alpaca', accountId: 'fixture-only', assetClass: 'stocks', executionMode: 'paper',
    entryOrderQuantityUnit: 'shares', remainingOrderQuantityUnit: 'shares',
    pendingExitIntent: null, beScaleOutState: { status: 'idle', filledQuantity: 0 },
    tierStates: Array.from({ length: 4 }, () => ({ status: 'idle', filledQuantity: 0 })),
  };
  return { history, reversed: reversedHistory(history, direction), trade, policyHash: restored.policyHash };
}
function context(history, overrides = {}) {
  return { priceHistory: history, timeframe: '15m', symbol: 'SPY', currentTime: history.at(-1).etime,
    traceId: 'ema-review', signalId: 'ema-review:exit', intentId: 'ema-review:profit', indicators: {}, ...overrides };
}
function check(entry, history, overrides = {}) {
  return ecm.checkExitConditions(structuredClone(entry.trade), history.at(-1).close, context(history, overrides));
}
const receipts = [];
function receipt(name, evidence) { receipts.push({ name, ...evidence }); }

async function main() {
  for (const direction of ['long', 'short']) {
    const history = entryHistory(direction);
    const candidateModule = new EMA(strategyConfig);
    const baselineModule = new BaselineEMA(strategyConfig);
    for (const length of [1, 9, 10, 19, 20, 49, 50, 199, 200, 220]) {
      const candles = history.slice(0, length);
      const candidate = candidateModule.update(candles.at(-1), candles);
      const baseline = baselineModule.update(candles.at(-1), candles);
      const comparable = structuredClone(candidate); delete comparable.emaCrossReversal;
      assert.deepEqual(comparable, baseline, `Unchanged entry behavior at ${direction}/${length}`);
    }
    receipt(`entry-math-equivalence-${direction}`, { lengths: [1, 9, 10, 19, 20, 49, 50, 199, 200, 220] });

    const entry = makeEntry(direction);
    const hold = check(entry, entry.history, { indicators: { ema9: direction === 'long' ? 1 : 1000, ema20: 100 } });
    assert.equal(hold.shouldExit, false); assert.equal(hold.emaCrossReversal.available, true);
    assert.equal(hold.profitPlanner.reason, 'no_profit_exit');
    const exit = check(entry, entry.reversed, { indicators: { ema9: direction === 'long' ? 1000 : 1, ema20: 100 } });
    assert.equal(exit.shouldExit, true); assert.equal(exit.exitReason, 'invalidation');
    assert.equal(exit.emaCrossReversal.available, true);
    receipt(`owned-entry-saved-policy-reversal-${direction}`, { policyHash: entry.policyHash,
      frozenEntry: entry.trade.frozenExitPolicy.contract.emaCrossReversal,
      hold: { shouldExit: hold.shouldExit, current: hold.emaCrossReversal.current }, exit });

    const reads = [], dispatches = [], autopsies = [];
    const state = {
      getTradesBySymbol(symbol) { assert.equal(symbol, 'SPY'); return [structuredClone(entry.trade)]; },
      getLastPrice() { return entry.reversed.at(-1).close; },
      get(key) {
        if (key === 'lastPriceTimes') return new Map([['SPY', entry.reversed.at(-1).etime]]);
        if (key === 'position') return 1;
        throw new Error(`Unexpected state read ${key}`);
      },
    };
    const bindings = { stateManager: state, exitContractManager: ecm, createTraceId: () => 'ema-caller',
      emitTrace: traceBoundary.emitTrace, positionEffectFromAction };
    const loop = { ctx: {
      backtestMode: true, config: { evalRules: { enabled: false } },
      marketData: { symbol: 'OTHER', price: 999 },
      getSymbolTimeframeContext(symbol, timeframe) {
        reads.push({ symbol, timeframe }); assert.equal(symbol, 'SPY'); assert.equal(timeframe, '15m');
        return { timeframe, priceHistory: entry.reversed,
          marketData: { symbol, price: entry.reversed.at(-1).close, eventTimeMs: entry.reversed.at(-1).etime },
          indicatorEngine: { getSnapshot: () => ({ indicators: {} }), getRawState: () => null }, fibonacciDetector: null };
      },
      executeTrade: async (...args) => dispatches.push(args),
    }, _nearestStructure: () => null, _writeDecisionAutopsy: row => autopsies.push(row), _diag: () => {} };
    for (const name of ['_getTradeExitContext', '_resolveSymbolMarketData', '_checkExitsOnly', '_isClosingShort',
      '_exitConfidenceOrNull', '_buildTtpConsistencyExitDecision', '_checkTtpConsistencyProfitCap']) {
      loop[name] = method('core/TradingLoop.js', name, bindings);
    }
    await loop._checkExitsOnly('SPY');
    assert.equal(dispatches.length, 1);
    assert.equal(dispatches[0][0].action, direction === 'long' ? 'SELL' : 'COVER');
    assert.equal(dispatches[0][0].exitReason, 'invalidation');
    assert.equal(dispatches[0][8], '15m');
    assert.equal(dispatches[0][9].executionEventTimeMs, entry.reversed.at(-1).etime);
    receipt(`actual-exit-only-caller-${direction}`, { reads, decision: dispatches[0][0],
      timeframe: dispatches[0][8], replayInput: dispatches[0][9], autopsyCount: autopsies.length,
      boundary: 'executeTrade recorder; no broker order or StateManager persistence' });
  }

  const entry = makeEntry('long');
  const unavailableCases = [
    ['legacy-policy', 'missing_entry_ema_reversal_input', trade => { delete trade.frozenExitPolicy.contract.emaCrossReversal; }, {}],
    ['wrong-definition', 'unsupported_entry_ema_definition', trade => { trade.frozenExitPolicy.contract.emaCrossReversal.definition.version = 2; }, {}],
    ['missing-entry-value', 'missing_entry_ema_values', trade => { delete trade.frozenExitPolicy.contract.emaCrossReversal.entry.fastValue; }, {}],
    ['wrong-timeframe', 'ema_reversal_timeframe_mismatch', () => {}, { timeframe: '1m' }],
    ['short-history', 'insufficient_ema_reversal_history', () => {}, { priceHistory: entry.reversed.slice(-19) }],
    ['bad-close', 'invalid_ema_reversal_history', () => {}, { priceHistory: [...entry.reversed.slice(0, -1), { ...entry.reversed.at(-1), close: null }] }],
  ];
  for (const [name, reason, alterTrade, contextChanges] of unavailableCases) {
    const trade = structuredClone(entry.trade); alterTrade(trade);
    const prior = traces.length;
    const result = ecm.checkExitConditions(trade, entry.reversed.at(-1).close, context(entry.reversed, contextChanges));
    assert.equal(result.shouldExit, false); assert.equal(result.emaCrossReversal.available, false);
    assert.equal(result.emaCrossReversal.reason, reason); assert.equal(result.profitPlanner.reason, 'no_profit_exit');
    const alarm = traces.slice(prior).find(row => row.event === 'EXIT_POLICY_ALARM');
    assert.equal(alarm?.payload.reason, reason);
    receipt(`unavailable-${name}`, { result, alarm });
  }
  const legacy = structuredClone(entry.trade); delete legacy.frozenExitPolicy.contract.emaCrossReversal;
  const stop = ecm.checkExitConditions(structuredClone(legacy), legacy.entryPrice * 0.99, context(entry.reversed));
  assert.equal(stop.exitReason, 'stop_loss');
  const maxHold = ecm.checkExitConditions(structuredClone(legacy), legacy.entryPrice,
    context(entry.history, { currentTime: legacy.entryTime + 301 * 60000 }));
  assert.equal(maxHold.exitReason, 'max_hold_loser');
  receipt('legacy-retains-prior-safety-exits', { stop, maxHold });
  console.log(JSON.stringify({ candidate: bundle.candidate, base: bundle.base,
    fixtureBoundaries: ['Pinned paper strategy settings reader, not live ConfigLoader initialization',
      'Real registration callback and exact winner-input statements; full ranking and unrelated ATR overrides excluded',
      'JSON roundtrip and real freezePolicy, not real disk restart',
      'Real ECM with real safety checkers and profit planner; unused IndicatorCalculator calls rejected',
      'Real TradingLoop exit-only methods; state reads, trace/autopsy delivery and final dispatch are recorders'],
    configReads: [...configReads].sort(), receiptCount: receipts.length, receipts }, null, 2));
}
main().catch(error => { console.error(error.stack); process.exitCode = 1; });
