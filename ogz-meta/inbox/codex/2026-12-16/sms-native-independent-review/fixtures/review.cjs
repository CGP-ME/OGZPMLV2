'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const acorn = require('acorn');
const bundle = JSON.parse(fs.readFileSync(path.join(__dirname, 'pinned-source.json'), 'utf8'));
assert.equal(bundle.candidate, '2128742dbf5df5b1428a1d1d727138779c5e0dcf');
for (const group of [bundle.files, bundle.baseline]) for (const [file, record] of Object.entries(group)) {
  assert.equal(crypto.createHash('sha256').update(record.source).digest('hex'), record.sha256, file);
}
const settings = JSON.parse(bundle.files['config/settings.json'].source);
const internals = JSON.parse(bundle.files['config/internals.json'].source);
const read = (object, key) => key.split('.').reduce((value, part) => value?.[part], object);
const config = {
  get(key, fallback) {
    const value = key === 'orchestrator.mtfConfluenceService' ? settings.launchProfiles.paper.confluence.mtfService
      : key.startsWith('internals.') ? read(internals, key.slice(10)) : read(settings, key);
    if (value === undefined && arguments.length < 2) throw new Error(`Missing pinned setting ${key}`);
    return value === undefined ? fallback : value;
  },
  getConfigFileValue(key) { return read(settings, key); },
  getInternalsFileValue(key) { const value = read(internals, key); assert.notEqual(value, undefined, key); return value; },
};
const moduleCache = new Map();
function load(file, alternate = null) {
  if (!alternate && moduleCache.has(file)) return moduleCache.get(file).exports;
  const source = alternate ?? bundle.files[file]?.source;
  assert.equal(typeof source, 'string', file);
  const module = { exports: {} }; if (!alternate) moduleCache.set(file, module);
  const localRequire = request => {
    if (request === 'events') return require('node:events');
    assert.ok(request.startsWith('.'), `Unexpected import ${request}`);
    let resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), request));
    if (!path.posix.extname(resolved)) resolved += '.js';
    return resolved === 'foundation/ConfigLoader.js' ? config : load(resolved);
  };
  new Function('require', 'module', 'exports', source)(localRequire, module, module.exports);
  return module.exports;
}
const SmartMoneySweep = load('modules/SmartMoneySweep.js');
const BaselineSMS = load('modules/SmartMoneySweep.js', bundle.baseline['modules/SmartMoneySweep.js'].source);
const MultiTimeframeAdapter = load('modules/MultiTimeframeAdapter.js');
const candleHelpers = load('core/CandleHelper.js');
const sourceFile = 'core/StrategyOrchestrator.js';
const parsed = new Map();
function find(root, predicate, rows = []) {
  if (!root || typeof root !== 'object') return rows;
  if (typeof root.type === 'string' && predicate(root)) rows.push(root);
  for (const [key, value] of Object.entries(root)) {
    if (key === 'loc') continue;
    if (Array.isArray(value)) value.forEach(item => find(item, predicate, rows));
    else if (value && typeof value === 'object') find(value, predicate, rows);
  }
  return rows;
}
function node(file, predicate) {
  if (!parsed.has(file)) parsed.set(file, acorn.parse(bundle.files[file].source, { ecmaVersion: 'latest', locations: true }));
  const found = find(parsed.get(file), predicate); assert.equal(found.length, 1); return found[0];
}
const snippet = (file, n) => bundle.files[file].source.slice(n.start, n.end);
function method(file, name, bindings) {
  const n = node(file, n => n.type === 'MethodDefinition' && n.key.name === name);
  return new Function(...Object.keys(bindings), `return ({${snippet(file, n)}})[${JSON.stringify(name)}];`)(...Object.values(bindings));
}
const callbackNode = node(sourceFile, n => n.type === 'ArrowFunctionExpression' && n.loc.start.line === 1893);
function owner(Module = SmartMoneySweep, initialMinutes = 30) {
  const strategy = { ...settings.strategies.SmartMoneySweep, ivbMinutes: initialMinutes, debug: false };
  const result = {
    symbolStrategyModules: new Map(), mtfBaseTimeframe: '1m', mtfEvaluationCache: null,
    smartMoneySweepConfigProvider: () => ({ ...strategy }),
    strategyDiagnostics: false, minStrategyConfidence: settings.confidence.minStrategyConfidence,
    _recordStrategyUnavailable(row) { throw new Error(`Unexpected profile availability boundary: ${row.reason}`); },
  };
  for (const name of ['_getSymbolStrategyModule', '_buildMtfAdapterConfig', '_getMtfConfluenceAdapter',
    'ingestMarketCandle', 'captureDecisionMtf']) {
    result[name] = method(sourceFile, name, { ConfigLoader: config, MultiTimeframeAdapter });
  }
  const callback = new Function('ConfigLoader', 'SmartMoneySweep', 'smartMoneySweepModule', 'diagSMS',
    `return (function () { return ${snippet(sourceFile, callbackNode)}; }).call(this);`)
    .call(result, config, Module, null, { evaluated: 0, moduleNonNull: 0, nonNeutral: 0, passedConf: 0 });
  return { owner: result, strategy, callback, module: () => result.symbolStrategyModules.get('SmartMoneySweep').get('SPY').get('15m') };
}
const scope = { symbol: 'SPY', brokerId: 'alpaca', accountId: 'fixture-only', accountIdSource: 'fixture',
  assetClass: 'stocks', executionMode: 'paper' };
const open = Date.parse('2026-11-16T14:30:00Z');
function bar(time, minutes, { o = 100, h = 101, l = 99, c = 100, v = 1000 } = {}) {
  return { ...scope, timeframe: `${minutes}m`, t: time, etime: time + minutes * 60000,
    o, h, l, c, v, historyComplete: true };
}
const prior = ['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13']
  .flatMap(day => Array.from({ length: 26 }, (_value, index) => bar(Date.parse(`${day}T14:30:00Z`) + index * 900000,
    15, { o: 100, h: 100.1, l: 99.9, c: 100, v: 1000 })));
const openingMinutes = Array.from({ length: 45 }, (_value, index) => bar(open + index * 60000, 1,
  index < 30 ? {} : { o: 100, h: 105, l: 99.9, c: 104, v: 3000 }));
const entryBars = [bar(open, 15), bar(open + 900000, 15),
  bar(open + 1800000, 15, { o: 100, h: 105, l: 99.9, c: 104, v: 3000 })];
function seed(record, rows = openingMinutes) {
  for (const row of [...rows, ...entryBars]) record.owner.ingestMarketCandle('SPY', row);
}
function invoke(record, index, entriesEnabled) {
  const rows = [...prior, ...entryBars.slice(0, index + 1)];
  const frame = { priceHistory: rows, retainedHistory: rows, marketData: {},
    indicatorEngine: { getSnapshot: () => ({ indicators: {} }), getRawState: () => ({ sr: null }) },
    volumeProfile: { getProfile: () => null }, emaCrossoverSignal: null, maDynamicSRSignal: null };
  const loop = { ctx: { getSymbolTimeframeContext(symbol, timeframe) {
    assert.equal(symbol, 'SPY'); assert.equal(timeframe, '15m'); return frame;
  }, strategyOrchestrator: record.owner } };
  loop.captureDecisionInput = method('core/TradingLoop.js', 'captureDecisionInput', {});
  const captured = loop.captureDecisionInput('SPY', '15m');
  const signal = record.callback({ priceHistory: captured.priceHistory, historyReadiness: [], entriesEnabled,
    extras: { symbol: 'SPY', timeframe: '15m', strategyHistory: captured.strategyHistory, mtf: captured.mtf } });
  return { signal, captureCutoff: captured.mtf.candleEndTime, capturedMinuteCount: captured.mtf.candles['1m'].length,
    module: record.module() };
}
function state(module) {
  return { configuredMinutes: module.ivbMinutes, high: module.ivbHigh, low: module.ivbLow,
    locked: module.ivbLocked, direction: module.ivbDirection, coverage: module.ivbCoverage };
}
const receipts = [];
const record = (name, evidence) => receipts.push({ name, ...evidence });

// Real capture, real registered observe and update paths, with enough unaltered
// configured native profile history. Only the configuration publication is a fixture boundary.
const warm = owner(); seed(warm);
const partial = invoke(warm, 0, false);
assert.equal(partial.module.ivbLocked, false);
assert.equal(partial.module.ivbCoverage.reason, 'window_not_closed');
assert.equal(partial.capturedMinuteCount, 15);
const closed = invoke(warm, 1, false);
assert.equal(closed.module.ivbLocked, true);
assert.equal(closed.module.ivbHigh, 101); assert.equal(closed.module.ivbLow, 99);
assert.equal(closed.module.ivbCoverage.windowStart, open);
assert.equal(closed.module.ivbCoverage.windowEnd, open + 1800000);
assert.equal(closed.capturedMinuteCount, 30);
record('real-capture-and-observe-30-minute-window', { beforeCutoff: partial.captureCutoff,
  closedCutoff: closed.captureCutoff, state: structuredClone(state(closed.module)) });

warm.strategy.ivbMinutes = 45;
const warmed = invoke(warm, 2, true);
const cold = owner(SmartMoneySweep, 45); seed(cold);
const fresh = invoke(cold, 2, true);
assert.equal(warmed.module.ivbMinutes, 45);
assert.equal(warmed.module.ivbCoverage.windowEnd, open + 1800000);
assert.equal(fresh.module.ivbCoverage.windowEnd, open + 2700000);
assert.equal(warmed.module.ivbHigh, 101); assert.equal(fresh.module.ivbHigh, 105);
assert.equal(warmed.module.ivbDirection, 1); assert.equal(fresh.module.ivbDirection, 0);
assert.ok(warmed.signal); assert.ok(fresh.signal);
assert.equal(warmed.signal.direction, 'buy'); assert.equal(fresh.signal.direction, 'buy');
assert.equal(warmed.signal.signalData.conditionsMet, fresh.signal.signalData.conditionsMet + 1);
record('hot-window-change-versus-fresh-same-config', { warmed: { state: state(warmed.module), signal: warmed.signal },
  fresh: { state: state(fresh.module), signal: fresh.signal },
  boundary: 'settings provider publication changed in fixture; production ConfigLoader save path inspected, not executed' });

const baseline = owner(BaselineSMS); seed(baseline);
invoke(baseline, 0, false); invoke(baseline, 1, false);
baseline.strategy.ivbMinutes = 45;
const old = invoke(baseline, 2, true);
assert.equal(old.module.ivbMinutes, 45); assert.equal(old.module.ivbHigh, 101);
assert.equal(old.module.ivbDirection, 1);
record('baseline-classification', { baseline: state(old.module), signal: old.signal,
  classification: 'same locked-window configuration mismatch exists in review base; not introduced by candidate' });

function nativeSnapshot(rows, closedCandle) {
  const record = owner();
  for (const row of rows) record.owner.ingestMarketCandle('SPY', row);
  return record.owner.captureDecisionMtf('SPY', closedCandle);
}
function windowOnly(rows, closedCandle = entryBars[1]) {
  const module = new SmartMoneySweep(() => ({ ...settings.strategies.SmartMoneySweep, debug: false }));
  module._updateIVB(closedCandle, nativeSnapshot(rows, closedCandle));
  return module;
}
const gap = windowOnly(openingMinutes.slice(0, 30).filter((_row, index) => index !== 5));
assert.equal(gap.ivbLocked, false); assert.equal(gap.ivbCoverage.reason, 'native_window_incomplete');
record('native-gap', state(gap));
const coarser = windowOnly([...openingMinutes.slice(0, 30).filter((_row, index) => index !== 5), ...entryBars.slice(0, 2)]);
assert.equal(coarser.ivbLocked, true); assert.equal(coarser.ivbCoverage.timeframe, '15m');
record('one-complete-alternative-native-frame', state(coarser));
const straddling = windowOnly([{ ...bar(open - 1800000, 60, { h: 999, l: 1 }), timeframe: '1h' }]);
assert.equal(straddling.ivbLocked, false); assert.equal(straddling.ivbCoverage.reason, 'native_window_incomplete');
record('straddling-hour-excluded', state(straddling));
const late = windowOnly(openingMinutes.slice(0, 30), entryBars[2]);
assert.equal(late.ivbHigh, 101); assert.equal(late.ivbLow, 99);
record('late-first-call-excludes-entry-frame-extremes', state(late));
const summerOpen = Date.parse('2026-07-06T13:30:00Z');
const summerRows = Array.from({ length: 30 }, (_value, index) => bar(summerOpen + index * 60000, 1));
const summer = windowOnly(summerRows, bar(summerOpen + 900000, 15));
assert.equal(summer.ivbCoverage.windowStart, summerOpen); assert.equal(summer.ivbCoverage.windowEnd, summerOpen + 1800000);
record('summer-eastern-window', state(summer));

const parityFile = 'tools/strategy-parity.js';
const parityNode = node(parityFile, n => n.type === 'FunctionDeclaration' && n.id.name === 'runSmartMoneyPair');
const parityRequire = request => {
  const relative = path.relative('/pinned', request).replaceAll(path.sep, '/');
  if (relative === 'foundation/ConfigLoader') return config;
  if (relative === 'modules/SmartMoneySweep') return SmartMoneySweep;
  if (relative === 'modules/MultiTimeframeAdapter') return MultiTimeframeAdapter;
  if (relative === 'core/CandleHelper') return candleHelpers;
  throw new Error(`Unexpected parity import after early native-input refusal: ${request}`);
};
const runParity = new Function('require', 'path', 'projectRoot', `${snippet(parityFile, parityNode)}; return runSmartMoneyPair;`)(parityRequire, path, '/pinned');
const parity = runParity([{ t: open, o: 100, h: 101, l: 99, c: 100, v: 1000, timeframe: '15m' }], { minBar: 0 });
assert.equal(parity.status, 'unavailable'); assert.equal(parity.compared, 0);
assert.equal(parity.reason, 'native_input_metadata_incomplete');
record('actual-parity-metadata-refusal', { result: parity, boundary: 'early refusal before Pine runtime; no full parity comparison executed' });

console.log(JSON.stringify({ candidate: bundle.candidate, base: bundle.base, receiptCount: receipts.length,
  boundaries: ['Pinned settings reader and mutable provider emulate publication; no settings save or live ConfigLoader initialization',
    'Real full SMS, MTF, IndicatorCalculator, CandleHelper and MarketCalendar modules',
    'Exact orchestrator registration/scope/capture methods and TradingLoop capture; unrelated owners excluded',
    'Real strategy signals and caller output; no winner ranking, executor, broker, state persistence or runtime'], receipts }, null, 2));
