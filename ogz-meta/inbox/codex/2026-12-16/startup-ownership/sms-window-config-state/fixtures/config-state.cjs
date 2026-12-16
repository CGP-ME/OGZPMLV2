'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const pin = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-pin.json')));
const phase = process.argv[2];
const writeComplete = (stream, value) => new Promise((resolve, reject) => {
  stream.write(value, error => error ? reject(error) : resolve());
});
(async () => {
if (!phase) {
  const results = {};
  for (const name of ['before', 'after']) {
    for (const [file, source] of Object.entries(pin.sources)) {
      const content = name === 'before' && file === 'modules/SmartMoneySweep.js' ? pin.beforeSource : source;
      assert.equal(hash(content), name === 'before' && file === 'modules/SmartMoneySweep.js'
        ? pin.beforeSha256 : pin.sha256[file], file);
      fs.writeFileSync(root + '/' + file, content);
    }
    const child = spawnSync(process.execPath, [__filename, name], { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
    await writeComplete(process.stdout, 'SMS_CHILD_STATUS=' + JSON.stringify({ phase: name,
      status: child.status, signal: child.signal, error: child.error ? {
        message: child.error.message, code: child.error.code, errno: child.error.errno, syscall: child.error.syscall
      } : null }) + '\n');
    await writeComplete(process.stdout, child.stdout || '');
    await writeComplete(process.stderr, child.stderr || '');
    if (child.status !== 0) process.exit(child.status || 1);
    const line = child.stdout.split('\n').find(row => row.startsWith('SMS_CONFIG_PHASE_FILE='));
    const receipt = JSON.parse(line.slice('SMS_CONFIG_PHASE_FILE='.length));
    const content = fs.readFileSync(receipt.path);
    assert.equal(hash(content), receipt.sha256);
    results[name] = JSON.parse(content);
  }
  assert.deepEqual(results.before.unchangedControl, results.after.unchangedControl,
    'ordinary unchanged-configuration behavior remains exact');
  await writeComplete(process.stdout, 'SMS_CONFIG_RESULT=' + JSON.stringify({ complete: true, candidateTree: pin.candidateTree,
    baseTree: pin.baseTree, beforeSha256: pin.beforeSha256,
    candidateSha256: pin.sha256['modules/SmartMoneySweep.js'], results }) + '\n');
  process.exit(0);
}

require(root + '/test/fixtures/canonical-config-snapshot')();
const Config = require(root + '/foundation/ConfigLoader');
const { StrategyOrchestrator } = require(root + '/core/StrategyOrchestrator');
const TradingLoop = require(root + '/core/TradingLoop');
const baseConfig = structuredClone(Config.get('strategies.SmartMoneySweep'));
const scope = { symbol: 'SPY', brokerId: 'alpaca', accountId: 'fixture-sms-config', accountIdSource: 'fixture',
  assetClass: 'stocks', executionMode: 'paper' };
const open = Date.parse('2026-11-16T14:30:00Z');
const receipts = [];
const publications = [];
let activeCase = 'initialization';

function bar(time, minutes, values = {}) {
  return { ...scope, timeframe: `${minutes}m`, t: time, etime: time + minutes * 60000,
    o: 100, h: 101, l: 99, c: 100, v: 1000, historyComplete: true, ...values };
}
const prior = ['2026-11-06', '2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13']
  .flatMap(day => Array.from({ length: 26 }, (_unused, index) => bar(Date.parse(day + 'T14:30:00Z') + index * 900000,
    15, { o: 100, h: 100.1, l: 99.9, c: 100 })));
function currentValues(index) {
  return index < 30 ? {} : index < 45 ? { o: 100, h: 105, l: 99.9, c: 104, v: 3000 }
    : { o: 104, h: 107, l: 103, c: 104, v: 3000 };
}
const minutes = Array.from({ length: 120 }, (_unused, index) => bar(open + index * 60000, 1, currentValues(index)));
const entries = Array.from({ length: 8 }, (_unused, index) => bar(open + index * 900000, 15, currentValues(index * 15)));

function publish(changes) {
  const previous = Config.getReceipt();
  const fullChanges = Object.fromEntries(Object.entries(changes).map(([key, value]) => ['strategies.SmartMoneySweep.' + key, value]));
  const result = Config.saveSettings({ requestId: `fixture-${phase}-${publications.length}`,
    expectedRevision: previous.settings, expectedSettingsHash: previous.settingsHash, changes: fullChanges });
  assert.equal(result.success, true, JSON.stringify({ reason: result.reason, path: result.path }));
  assert.equal(result.applied, true);
  for (const [key, value] of Object.entries(fullChanges)) assert.equal(Config.get(key), value);
  const receipt = { changes, applied: result.applied, changed: result.changed, configuration: result.configuration,
    effects: Object.fromEntries(Object.keys(fullChanges).map(key => [key, result.fields[key].effect])) };
  publications.push(receipt);
  return receipt;
}
function resetSettings(overrides = {}) {
  return publish({ ivbMinutes: baseConfig.ivbMinutes, cashSessionStartHour: baseConfig.cashSessionStartHour,
    cashSessionStartMinute: baseConfig.cashSessionStartMinute, vpBins: baseConfig.vpBins, ...overrides });
}
function owner({ nativeMinutes = minutes, nativeEntries = entries } = {}) {
  const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
  const callback = orchestrator.strategies.find(strategy => strategy.name === 'SmartMoneySweep').evaluate;
  for (const row of [...nativeMinutes, ...nativeEntries]) orchestrator.ingestMarketCandle('SPY', row);
  return { orchestrator, callback, module: () => orchestrator.symbolStrategyModules.get('SmartMoneySweep').get('SPY').get('15m') };
}
function invoke(record, index, entriesEnabled) {
  const rows = [...prior, ...entries.slice(0, index + 1)];
  const frame = { priceHistory: rows, retainedHistory: rows, marketData: {},
    indicatorEngine: { getSnapshot: () => ({ indicators: {} }), getRawState: () => ({ sr: null }) },
    volumeProfile: { getProfile: () => null }, emaCrossoverSignal: null, maDynamicSRSignal: null };
  const ctx = { strategyOrchestrator: record.orchestrator,
    getSymbolTimeframeContext(symbol, timeframe) {
      assert.equal(symbol, 'SPY'); assert.equal(timeframe, '15m'); return frame;
    } };
  const capture = TradingLoop.prototype.captureDecisionInput.call({ ctx }, 'SPY', '15m');
  const signal = record.callback({ priceHistory: capture.priceHistory, historyReadiness: [], entriesEnabled,
    extras: { symbol: 'SPY', timeframe: '15m', strategyHistory: capture.strategyHistory, mtf: capture.mtf } });
  const module = record.module();
  assert.equal(module.historyStatus.status, 'ready', JSON.stringify(module.historyStatus));
  return { signal, captureCutoff: capture.mtf.candleEndTime, nativeCounts: Object.fromEntries(
    Object.entries(capture.mtf.candles).map(([tf, values]) => [tf, values.length])), module };
}
function state(module) {
  return structuredClone({ configuredMinutes: module.ivbMinutes, configuredStartHour: module.cashSessionStart,
    configuredStartMinute: module.cashSessionStartMin, high: module.ivbHigh, low: module.ivbLow,
    locked: module.ivbLocked, direction: module.ivbDirection, barCount: module.ivbBarCount,
    sessionDay: module.sessionDay, coverage: module.ivbCoverage });
}
function evidence(result) {
  return { signal: result.signal, captureCutoff: result.captureCutoff, nativeCounts: result.nativeCounts, state: state(result.module) };
}
function warm(record, lastIndex) {
  for (let index = 0; index <= lastIndex; index++) invoke(record, index, false);
  assert.equal(record.module().ivbLocked, true);
}
function compareChange(name, from, changes, warmIndex, currentIndex, options = {}) {
  activeCase = name;
  resetSettings(from);
  const retained = owner(options); warm(retained, warmIndex);
  const before = state(retained.module());
  const publication = publish(changes);
  assert.equal(publication.changed, true);
  const changed = invoke(retained, currentIndex, true);
  const fresh = owner(options);
  const expected = invoke(fresh, currentIndex, true);
  if (phase === 'after') {
    assert.deepEqual(state(changed.module), state(expected.module), name + ': actual new native measurement');
    assert.deepEqual(changed.signal, expected.signal, name + ': actual callback signal and target');
  } else assert.notDeepEqual(state(changed.module), state(expected.module), name + ': baseline stale range reproduced');
  receipts.push({ name, before, publication, changed: evidence(changed), fresh: evidence(expected) });
  return { retained, changed, expected };
}

function main() {
  activeCase = 'ordinary-unchanged-window';
  resetSettings();
  const ordinary = owner();
  const partial = invoke(ordinary, 0, false);
  assert.equal(partial.module.ivbLocked, false);
  assert.equal(partial.module.ivbCoverage.reason, 'window_not_closed');
  assert.equal(partial.nativeCounts['1m'], 15);
  const partialState = state(partial.module);
  const closed = invoke(ordinary, 1, false);
  assert.equal(closed.module.ivbHigh, 101); assert.equal(closed.module.ivbLow, 99);
  assert.equal(closed.module.ivbCoverage.windowEnd, open + 1800000);
  assert.equal(closed.module.ivbCoverage.coveredMilliseconds, 1800000);
  const closedState = state(closed.module);
  const normal = invoke(ordinary, 2, true);
  assert.ok(normal.signal); assert.equal(normal.signal.direction, 'buy');
  assert.equal(normal.signal.confidence, 0.775);
  const unchangedControl = { partial: partialState, closed: closedState, output: evidence(normal) };
  receipts.push({ name: activeCase, ...unchangedControl });

  activeCase = 'same-value-publication-keeps-cache';
  const module = ordinary.module();
  const coverage = module.ivbCoverage; const priorState = state(module);
  const cvd = module.cvd; const longSet = module.consumedLongSweeps; const shortSet = module.consumedShortSweeps;
  const longBefore = [...longSet]; const shortBefore = [...shortSet]; const timeCache = module.candleTimes;
  assert.ok(longBefore.length > 0, 'actual callback consumed its emitted long setup');
  const unchanged = publish({ ivbMinutes: baseConfig.ivbMinutes });
  assert.equal(unchanged.changed, false);
  module.getHistoryRequirement('15m');
  assert.equal(module.ivbCoverage, coverage); assert.deepEqual(state(module), priorState);
  assert.equal(module.cvd, cvd); assert.equal(module.candleTimes, timeCache);
  receipts.push({ name: activeCase, publication: unchanged, state: state(module) });

  activeCase = 'unrelated-config-keeps-cache';
  const unrelated = publish({ vpBins: baseConfig.vpBins + 1 });
  module.getHistoryRequirement('15m');
  assert.equal(module.vpBins, baseConfig.vpBins + 1);
  assert.equal(module.ivbCoverage, coverage); assert.deepEqual(state(module), priorState);
  assert.equal(module.cvd, cvd); assert.equal(module.consumedLongSweeps, longSet);
  assert.deepEqual([...longSet], longBefore); assert.deepEqual([...shortSet], shortBefore);
  receipts.push({ name: activeCase, publication: unrelated, state: state(module), cvd, consumedLong: longBefore });

  activeCase = 'changed-window-preserves-consumed-and-cvd';
  const changed = publish({ ivbMinutes: 45, vpBins: baseConfig.vpBins });
  module.getHistoryRequirement('15m');
  assert.equal(module.cvd, cvd); assert.equal(module.candleTimes, timeCache);
  assert.equal(module.consumedLongSweeps, longSet); assert.equal(module.consumedShortSweeps, shortSet);
  assert.deepEqual([...longSet], longBefore); assert.deepEqual([...shortSet], shortBefore);
  if (phase === 'after') {
    assert.equal(module.ivbHigh, null); assert.equal(module.ivbLow, null); assert.equal(module.ivbCoverage, null);
    assert.equal(module.ivbLocked, false); assert.equal(module.ivbDirection, 0); assert.equal(module.ivbBarCount, 0);
  } else assert.equal(module.ivbLocked, true);
  const invalidated = state(module);
  const repeated = invoke(ordinary, 2, true);
  assert.notEqual(repeated.signal?.direction, 'buy', 'changing a window does not reissue the consumed long setup');
  assert.ok(module.consumedLongSweeps.has(longBefore[0]));
  assert.equal(module.cvd, cvd + 3000, 'normal candle observation adds its existing CVD delta');
  receipts.push({ name: activeCase, publication: changed, cvdBefore: cvd, cvdAfterRead: cvd,
    invalidated, consumedLong: [...module.consumedLongSweeps], repeated: evidence(repeated) });

  const extended = compareChange('30-to-45-real-callback', {}, { ivbMinutes: 45 }, 1, 2);
  assert.equal(extended.expected.module.ivbHigh, 105); assert.equal(extended.expected.module.ivbLow, 99);
  assert.equal(extended.expected.signal.confidence, 0.625);
  if (phase === 'before') assert.equal(extended.changed.signal.confidence, 0.775);
  compareChange('45-to-30-shorter-window', { ivbMinutes: 45 }, { ivbMinutes: 30 }, 2, 2);
  compareChange('changed-start-minute', {}, { cashSessionStartMinute: 45 }, 1, 2);
  compareChange('changed-start-hour', {}, { cashSessionStartHour: 10 }, 1, 5);

  activeCase = 'extended-window-waits-for-real-close';
  resetSettings();
  const waiting = owner(); warm(waiting, 1);
  publish({ ivbMinutes: 45 });
  const notClosed = invoke(waiting, 1, false);
  if (phase === 'after') {
    assert.equal(notClosed.module.ivbLocked, false);
    assert.equal(notClosed.module.ivbCoverage.reason, 'window_not_closed');
    assert.equal(notClosed.module.ivbHigh, null); assert.equal(notClosed.module.ivbDirection, 0);
    assert.equal(notClosed.module.ivbCoverage.coveredMilliseconds, 0);
  } else assert.equal(notClosed.module.ivbLocked, true);
  const waitingState = state(notClosed.module);
  const completed = invoke(waiting, 2, false);
  if (phase === 'after') {
    assert.equal(completed.module.ivbLocked, true); assert.equal(completed.module.ivbHigh, 105);
    assert.equal(completed.module.ivbCoverage.coveredMilliseconds, 2700000);
  } else assert.equal(completed.module.ivbHigh, 101);
  receipts.push({ name: activeCase, waiting: waitingState, completed: evidence(completed) });

  const gap = compareChange('extended-window-native-gap', {}, { ivbMinutes: 45 }, 1, 2,
    { nativeMinutes: minutes.filter((_row, index) => index !== 35), nativeEntries: entries.slice(0, 2) });
  assert.equal(gap.expected.module.ivbCoverage.reason, 'native_window_incomplete');
  assert.equal(gap.expected.module.ivbLocked, false);
  assert.equal(gap.expected.module.ivbHigh, null);
  assert.ok(gap.expected.signal, 'the existing strategy may still signal on its other conditions');

  activeCase = 'unlocked-window-config-change';
  resetSettings();
  const building = owner(); invoke(building, 0, false);
  publish({ ivbMinutes: 45 });
  const rebuilt = invoke(building, 2, true);
  const fresh = owner(); const freshResult = invoke(fresh, 2, true);
  assert.deepEqual(state(rebuilt.module), state(freshResult.module));
  assert.deepEqual(rebuilt.signal, freshResult.signal);
  receipts.push({ name: activeCase, changed: evidence(rebuilt), fresh: evidence(freshResult) });

  const loadedSourceSha256 = Object.fromEntries(Object.keys(require.cache)
    .filter(file => file.startsWith(root + '/') && !file.includes('/node_modules/'))
    .map(file => [path.relative(root, file), hash(fs.readFileSync(file))]));
  for (const [file, actual] of Object.entries(loadedSourceSha256)) {
    if (file === path.relative(root, __filename)) continue;
    assert.equal(actual, phase === 'before' && file === 'modules/SmartMoneySweep.js'
      ? pin.beforeSha256 : pin.sha256[file], 'every loaded repository dependency is pinned: ' + file);
  }
  return { complete: true, phase, caseCount: receipts.length,
    unchangedControl, publications, loadedSourceSha256, receipts };
}
try {
  const result = main();
  const receiptPath = path.join(__dirname, phase + '-phase-result.json');
  const content = JSON.stringify(result) + '\n';
  fs.writeFileSync(receiptPath, content);
  await writeComplete(process.stdout, 'SMS_CONFIG_PHASE_FILE=' + JSON.stringify({ complete: true, phase,
    path: receiptPath, bytes: Buffer.byteLength(content), sha256: hash(content) }) + '\n');
  process.exit(0);
}
catch (error) {
  await writeComplete(process.stderr, 'SMS_CONFIG_PARTIAL=' + JSON.stringify({ complete: false, phase, activeCase,
    completedCaseCount: receipts.length, publications, receipts, error: { message: error.message, stack: error.stack } }) + '\n');
  process.exit(1);
}
})().catch(async error => {
  await writeComplete(process.stderr, 'SMS_FIXTURE_ERROR=' + JSON.stringify({ message: error.message, stack: error.stack }) + '\n');
  process.exit(1);
});
