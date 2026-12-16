'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const acorn = require('acorn');
const bundle = JSON.parse(fs.readFileSync(path.join(__dirname, 'pinned-source.json'), 'utf8'));
assert.equal(bundle.candidate, 'b5d2e0fc57d64697894db683d6ea45aecfd3a900');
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
const prior = ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06', '2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13']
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

// Extend supplied native history without altering the original 30/45-minute case.
for (let index = 45; index < 90; index++) openingMinutes.push(bar(open + index * 60000, 1,
  index < 60 ? { o: 104, h: 107, l: 100, c: 106, v: 2000 }
    : { o: 106, h: 107, l: 95, c: 96, v: 2000 }));
for (let index = 45; index < 90; index += 15) entryBars.push(bar(open + index * 60000, 15,
  index < 60 ? { o: 104, h: 107, l: 100, c: 106, v: 2000 }
    : { o: 106, h: 107, l: 95, c: 96, v: 2000 }));

const receipts = [];
const record = (name, evidence) => receipts.push({ name, ...structuredClone(evidence) });
function compact(module) {
  const coverage = module.ivbCoverage;
  return { configuredMinutes: module.ivbMinutes,
    cashStart: [module.cashSessionStart, module.cashSessionStartMin],
    high: module.ivbHigh, low: module.ivbLow, locked: module.ivbLocked,
    direction: module.ivbDirection, sessionDay: module.sessionDay,
    coverage: coverage == null ? null : {
      status: coverage.status, reason: coverage.reason, windowStart: coverage.windowStart,
      windowEnd: coverage.windowEnd, cutoff: coverage.cutoff, timeframe: coverage.timeframe,
      coveredMilliseconds: coverage.coveredMilliseconds,
    },
    consumedLong: [...module.consumedLongSweeps], consumedShort: [...module.consumedShortSweeps] };
}
function signal(row) {
  return row == null ? null : { direction: row.direction, confidence: row.confidence,
    reason: row.reason, conditionsMet: row.signalData.conditionsMet,
    ivbDirection: row.signalData.ivbDirection, ivbHigh: row.signalData.ivbHigh,
    ivbLow: row.signalData.ivbLow, overrideLevels: row.overrideLevels };
}
function locked(Module = SmartMoneySweep, minutes = 30) {
  const subject = owner(Module, minutes); seed(subject);
  invoke(subject, 0, false); invoke(subject, 1, false);
  if (minutes === 45) invoke(subject, 2, false);
  assert.equal(subject.module().ivbLocked, true);
  return subject;
}

// Original reachable output, now against both exact versions and an independent
// current-config instance; no order/state owner is substituted for an actual fill.
const before = locked(BaselineSMS);
before.strategy.ivbMinutes = 45;
const beforeOutput = invoke(before, 2, true);
const corrected = locked();
corrected.strategy.ivbMinutes = 45;
const correctedOutput = invoke(corrected, 2, true);
const fresh = owner(SmartMoneySweep, 45); seed(fresh);
const freshOutput = invoke(fresh, 2, true);
assert.equal(beforeOutput.module.ivbHigh, 101);
assert.equal(beforeOutput.signal.confidence, 0.775);
assert.equal(correctedOutput.module.ivbHigh, 105);
assert.equal(correctedOutput.module.ivbDirection, 0);
assert.equal(correctedOutput.signal.confidence, 0.625);
assert.deepEqual(signal(correctedOutput.signal), signal(freshOutput.signal));
assert.deepEqual(compact(correctedOutput.module), compact(freshOutput.module));
record('real-callback-before-after-current-config', {
  before: { state: compact(beforeOutput.module), signal: signal(beforeOutput.signal) },
  after: { state: compact(correctedOutput.module), signal: signal(correctedOutput.signal) },
  fresh: { state: compact(freshOutput.module), signal: signal(freshOutput.signal) },
});

// Observation-only uses the same change publication but must not consume a setup.
const observation = locked(); observation.strategy.ivbMinutes = 45;
const observed = invoke(observation, 2, false);
assert.equal(observed.signal, null);
assert.equal(observed.module.ivbHigh, 105);
assert.equal(observed.module.ivbCoverage.windowEnd, open + 45 * 60000);
assert.equal(observed.module.consumedLongSweeps.size, 0);
assert.equal(observed.module.consumedShortSweeps.size, 0);
record('real-observation-rebuild-without-consumption', compact(observed.module));

// An extended interval that has not closed must not keep the old locked range.
const extending = locked(); extending.strategy.ivbMinutes = 60;
const notClosed = invoke(extending, 2, false);
assert.equal(notClosed.module.ivbLocked, false);
assert.equal(notClosed.module.ivbHigh, null);
assert.equal(notClosed.module.ivbDirection, 0);
assert.equal(notClosed.module.ivbCoverage.reason, 'window_not_closed');
record('longer-window-awaits-native-close', compact(notClosed.module));
const ready = invoke(extending, 3, false);
assert.equal(ready.module.ivbLocked, true);
assert.equal(ready.module.ivbHigh, 107);
assert.equal(ready.module.ivbCoverage.windowEnd, open + 60 * 60000);
record('longer-window-recovers-on-native-close', compact(ready.module));

// A valid one-minute extension lacks exactly that minute. The overlapping
// 15-minute entry bar is not evidence for this shorter native interval.
const gap = owner(); seed(gap, openingMinutes.filter((_row, index) => index !== 30));
invoke(gap, 0, false); invoke(gap, 1, false);
assert.equal(gap.module().ivbLocked, true);
gap.strategy.ivbMinutes = 31;
const gapOutput = invoke(gap, 2, false);
assert.equal(gapOutput.module.ivbLocked, false);
assert.equal(gapOutput.module.ivbHigh, null);
assert.equal(gapOutput.module.ivbLow, null);
assert.equal(gapOutput.module.ivbCoverage.reason, 'native_window_incomplete');
record('changed-window-gap-does-not-reuse-old-range', compact(gapOutput.module));
gap.owner.ingestMarketCandle('SPY', openingMinutes[30]);
const gapRecovered = invoke(gap, 3, false);
assert.equal(gapRecovered.module.ivbLocked, true);
assert.equal(gapRecovered.module.ivbHigh, 105);
assert.equal(gapRecovered.module.ivbCoverage.windowEnd, open + 31 * 60000);
record('changed-window-gap-recovers-after-native-row', compact(gapRecovered.module));

// Both supported cash-open keys can change the native window independently.
for (const [name, patch, index, startOffset] of [
  ['cash-start-minute', { cashSessionStartMinute: 45 }, 2, 15],
  ['cash-start-hour', { cashSessionStartHour: 10 }, 5, 60],
]) {
  const changed = locked(); Object.assign(changed.strategy, patch);
  const output = invoke(changed, index, false);
  const clean = owner(); Object.assign(clean.strategy, patch); seed(clean);
  const comparison = invoke(clean, index, false);
  assert.equal(output.module.ivbLocked, true);
  assert.equal(output.module.ivbCoverage.windowStart, open + startOffset * 60000);
  assert.deepEqual(compact(output.module), compact(comparison.module));
  record(name, { after: compact(output.module), fresh: compact(comparison.module) });
}

const shrinking = locked(SmartMoneySweep, 45);
shrinking.strategy.ivbMinutes = 30;
const shrunk = invoke(shrinking, 3, false);
assert.equal(shrunk.module.ivbHigh, 101);
assert.equal(shrunk.module.ivbCoverage.windowEnd, open + 30 * 60000);
assert.equal(shrunk.module.ivbDirection, 1);
record('shortened-window-rebuilt-from-native-input', compact(shrunk.module));

// These values are established by actual emitted/observed candles, not seeded
// private fields. Config refresh must preserve unrelated execution memory.
const controls = locked();
const emitted = invoke(controls, 2, true);
assert.ok(emitted.signal);
assert.equal(controls.module().ivbDirection, 1);
assert.ok(controls.module().consumedLongSweeps.size > 0);
const sameState = structuredClone(compact(controls.module()));
const sameCvd = controls.module().cvd;
const sameCandleTimes = controls.module().candleTimes;
const longSet = controls.module().consumedLongSweeps;
const shortSet = controls.module().consumedShortSweeps;
controls.module().getHistoryRequirement('15m');
assert.deepEqual(compact(controls.module()), sameState);
controls.strategy.maxHoldBars += 1;
controls.module().getHistoryRequirement('15m');
assert.deepEqual(compact(controls.module()), sameState);
assert.equal(controls.module().maxHoldBars, controls.strategy.maxHoldBars);
assert.equal(controls.module().cvd, sameCvd);
record('identical-and-unrelated-setting-preserve-locked-state', {
  state: compact(controls.module()), appliedMaxHoldBars: controls.module().maxHoldBars, cvd: sameCvd,
});
controls.strategy.ivbMinutes = 45;
controls.module().getHistoryRequirement('15m');
assert.equal(controls.module().ivbHigh, null);
assert.equal(controls.module().ivbCoverage, null);
assert.equal(controls.module().ivbDirection, 0);
assert.equal(controls.module().cvd, sameCvd);
assert.equal(controls.module().candleTimes, sameCandleTimes);
assert.equal(controls.module().consumedLongSweeps, longSet);
assert.equal(controls.module().consumedShortSweeps, shortSet);
assert.deepEqual([...longSet], sameState.consumedLong);
assert.deepEqual([...shortSet], sameState.consumedShort);
record('interval-invalidation-preserves-consumption-and-cvd', {
  state: compact(controls.module()), cvd: controls.module().cvd, sameSetAndCacheObjects: true,
});
invoke(controls, 2, false);
assert.equal(controls.module().ivbHigh, 105);
assert.deepEqual([...longSet], sameState.consumedLong);
record('history-requirement-refresh-then-observation-rebuild', compact(controls.module()));

console.log(JSON.stringify({ candidate: bundle.candidate, base: bundle.base, receiptCount: receipts.length,
  boundaries: [
    'Exact full SMS versions, native MTF ingestion/capture, calendar and indicator owners',
    'Exact actual SMS registration, scoped owner methods and TradingLoop capture bodies',
    'Config reads/publication and unrelated context owners are fixture substitutions; no actual settings write',
    'No full runner, winner ranking, executor, broker, persisted position, runtime or PnL claim',
  ], receipts }, null, 2));
