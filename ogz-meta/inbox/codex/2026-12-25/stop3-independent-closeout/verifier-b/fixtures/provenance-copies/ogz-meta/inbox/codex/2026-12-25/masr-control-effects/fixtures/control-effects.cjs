'use strict';

const root = process.cwd();
require(`${root}/test/helpers/require-isolation.cjs`)();
const fs = require('fs');
const crypto = require('crypto');
const assert = require('assert/strict');
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const sourceFiles = ['foundation/ConfigLoader.js', 'modules/MADynamicSR.js',
  'core/StrategyOrchestrator.js', 'modules/MultiTimeframeAdapter.js',
  'core/ExitContractManager.js', 'core/TimeframeEngine.js', 'core/CandleHelper.js',
  'config/settings.json', 'config/internals.json', 'scripts/test-isolated.py'];
const sourceManifest = sourceFiles.filter(path => fs.existsSync(path)).map(path => ({
  path, sha256: hash(fs.readFileSync(path)), lines: fs.readFileSync(path, 'utf8').split('\n').length - 1,
}));
Object.assign(process.env, {
  PROFILE: 'paper', WEBSOCKET_AUTH_TOKEN: 'synthetic-fixture',
  ALPACA_API_KEY: 'synthetic-fixture', ALPACA_API_SECRET: 'synthetic-fixture',
  KRAKEN_API_KEY: 'synthetic-fixture', KRAKEN_API_SECRET: 'synthetic-fixture',
});
// This launcher-protected write affects only its disposable canonical settings copy.
const settings = JSON.parse(fs.readFileSync('config/settings.json', 'utf8'));
settings.launchProfiles.paper.strategies.soloFilter = ['MADynamicSR'];
fs.writeFileSync('config/settings.json', JSON.stringify(settings, null, 2) + '\n');
const ConfigLoader = require(`${root}/foundation/ConfigLoader`);
ConfigLoader.load({ silent: true, loadDotenv: false });
const { StrategyOrchestrator } = require(`${root}/core/StrategyOrchestrator`);
const MADynamicSR = require(`${root}/modules/MADynamicSR`);
const actualReturns = new WeakMap();
const originalUpdate = MADynamicSR.prototype.update;
// Transparent measurement only: invoke the original method exactly once with the
// original receiver/arguments and return the identical object to its real caller.
MADynamicSR.prototype.update = function (...args) {
  const returned = Reflect.apply(originalUpdate, this, args);
  actualReturns.set(this, structuredClone(returned));
  return returned;
};
const view = ConfigLoader.getSettingsView();
const fields = Object.fromEntries(Object.entries(view.fields).filter(([path]) =>
  path.startsWith('strategies.MADynamicSR.') || path.startsWith('orchestrator.maDynamicSRMtf.')));
const trendPaths = ['strategies.MADynamicSR.minSlopePct', 'strategies.MADynamicSR.slopeLookback',
  'orchestrator.maDynamicSRMtf.requireHourlyTrendAlign',
  'orchestrator.maDynamicSRMtf.hourlyTrendConflictMultiplier',
  'orchestrator.maDynamicSRMtf.fourHourAlignBoost'];
const initialValues = Object.fromEntries(trendPaths.map(path => [path, ConfigLoader.get(path)]));
const saves = [];
function save(path, value) {
  const before = ConfigLoader.getReceipt();
  const result = ConfigLoader.saveSettings({ requestId: `masr-controls-${saves.length}`,
    expectedRevision: before.settings, expectedSettingsHash: before.settingsHash,
    changes: { [path]: value } });
  saves.push({ path, value, before, after: ConfigLoader.getReceipt(), result: {
    success: result.success, saved: result.saved, applied: result.applied, changed: result.changed,
    reason: result.reason, descriptor: result.fields?.[path],
  } });
  return result;
}
const legacySave = save('strategies.MADynamicSR.conditionFlags.trendGate', false);
assert.equal(legacySave.success, false);
assert.equal(legacySave.reason, 'setting_not_hot_editable');
assert.equal(fields['strategies.MADynamicSR.conditionFlags.trendGate'], undefined);

const end = Date.UTC(2026, 11, 20, 16);
const durations = { '5m': 300000, '1h': 3600000, '4h': 14400000 };
const scope = { symbol: 'SYNTH-MASR', brokerId: 'synthetic', accountId: 'synthetic-account',
  accountIdSource: 'fixture', assetClass: 'crypto', executionMode: 'paper' };
function history(direction, timeframe, length = 250) {
  const step = direction === 'buy' ? 0.01 : direction === 'sell' ? -0.01 : 0;
  return Array.from({ length }, (_, index) => {
    const c = 100 + index * step;
    const o = c - Math.sign(step) * 0.03;
    const etime = end - (length - index - 1) * durations[timeframe];
    return { ...scope, timeframe, t: etime - durations[timeframe], etime,
      o, h: Math.max(c, o) + 0.3, l: Math.min(c, o) - 0.3, c, v: 1000,
      historyComplete: true };
  });
}
function makeCase(name, direction, hourlyDirection, timeframe = '5m', fourHourlyDirection = null) {
  const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '5m' });
  const bars = history(direction, timeframe);
  for (const candle of bars) orchestrator.ingestMarketCandle(scope.symbol, candle);
  if (timeframe !== '1h' && hourlyDirection) {
    for (const candle of history(hourlyDirection, '1h')) orchestrator.ingestMarketCandle(scope.symbol, candle);
  }
  if (fourHourlyDirection) {
    for (const candle of history(fourHourlyDirection, '4h')) orchestrator.ingestMarketCandle(scope.symbol, candle);
  }
  const mtf = orchestrator.captureDecisionMtf(scope.symbol, bars.at(-1));
  const indicators = mtf.indicators[timeframe];
  assert(indicators && Number.isFinite(indicators.atr));
  let retainedModule;
  const evaluations = [];
  function evaluate(label) {
    const decision = orchestrator.evaluate(indicators, [], null, bars,
      { symbol: scope.symbol, timeframe, price: bars.at(-1).c, mtf });
    const module = orchestrator.symbolStrategyModules.get('MADynamicSR').get(scope.symbol).get(timeframe);
    if (retainedModule) assert.equal(module, retainedModule);
    else retainedModule = module;
    const raw = actualReturns.get(module);
    const candidate = decision.allResults.find(row => row.strategyName === 'MADynamicSR') || null;
    const record = { label, configuration: ConfigLoader.getReceipt(),
      retainedInstance: true, moduleBarCount: module.barCount,
      providerMatchesOwner: module.configProvider() === ConfigLoader.get('strategies.MADynamicSR'),
      consumedValues: Object.fromEntries(trendPaths.map(path => [path, ConfigLoader.get(path)])),
      diagnostics: structuredClone(module.getSnapshot().diagnostics), rawSignal: structuredClone(raw),
      decision: structuredClone(decision), candidate: structuredClone(candidate) };
    evaluations.push(record);
    return record;
  }
  return { name, direction, hourlyDirection, timeframe, fourHourlyDirection,
    bars, mtf, evaluations, evaluate };
}
const cases = [makeCase('ordinary-long-conflicting-hour', 'buy', 'sell'),
  makeCase('ordinary-short-conflicting-hour', 'sell', 'buy'),
  makeCase('aligned-hour', 'buy', 'buy', '5m', 'buy'), makeCase('missing-hour', 'buy', null),
  makeCase('flat-entry', 'flat', 'buy')];
const reloads = [];
function reloadOwner(label, item = cases[0]) {
  const before = ConfigLoader.getReceipt();
  const values = Object.fromEntries(trendPaths.map(path => [path, ConfigLoader.get(path)]));
  ConfigLoader._resetForTest();
  ConfigLoader.load({ silent: true, loadDotenv: false });
  for (const path of trendPaths) assert.equal(ConfigLoader.get(path), values[path]);
  reloads.push({ label, before, after: ConfigLoader.getReceipt(), values });
  item.evaluate(label);
}
for (const item of cases) { item.evaluate('warm-state'); item.evaluate('baseline'); }
assert.equal(save('orchestrator.maDynamicSRMtf.requireHourlyTrendAlign', false).success, true);
for (const item of cases) item.evaluate('hourly-requirement-off');
reloadOwner('hourly-requirement-off-after-reload');
assert.equal(save('orchestrator.maDynamicSRMtf.requireHourlyTrendAlign', true).success, true);
assert.equal(save('orchestrator.maDynamicSRMtf.hourlyTrendConflictMultiplier', 0).success, true);
for (const item of cases) item.evaluate('hourly-conflict-multiplier-zero');
reloadOwner('zero-multiplier-after-reload');
assert.equal(save('orchestrator.maDynamicSRMtf.hourlyTrendConflictMultiplier', initialValues['orchestrator.maDynamicSRMtf.hourlyTrendConflictMultiplier']).success, true);
assert.equal(save('strategies.MADynamicSR.minSlopePct', 1).success, true);
for (const item of cases) item.evaluate('minimum-slope-one-percent');
reloadOwner('one-percent-slope-after-reload');
assert.equal(save('strategies.MADynamicSR.minSlopePct', initialValues['strategies.MADynamicSR.minSlopePct']).success, true);
assert.equal(save('strategies.MADynamicSR.slopeLookback', 2).success, true);
for (const item of cases) item.evaluate('slope-lookback-two');
reloadOwner('two-lookback-after-reload');
assert.equal(save('strategies.MADynamicSR.slopeLookback', initialValues['strategies.MADynamicSR.slopeLookback']).success, true);
ConfigLoader._resetForTest();
ConfigLoader.load({ silent: true, loadDotenv: false });
for (const item of cases) item.evaluate('restored-after-owner-reload');
const fourHourCases = [makeCase('one-hour-entry-aligned-four-hour', 'buy', 'buy', '1h', 'buy'),
  makeCase('one-hour-entry-conflicting-four-hour', 'buy', 'buy', '1h', 'sell')];
for (const item of fourHourCases) { item.evaluate('warm-state'); item.evaluate('baseline'); }
assert.equal(save('orchestrator.maDynamicSRMtf.fourHourAlignBoost', 0).success, true);
for (const item of fourHourCases) item.evaluate('four-hour-boost-zero');
cases[2].evaluate('four-hour-boost-zero-on-five-minute-entry');
reloadOwner('four-hour-boost-zero-after-reload', fourHourCases[0]);
assert.equal(save('orchestrator.maDynamicSRMtf.fourHourAlignBoost', initialValues['orchestrator.maDynamicSRMtf.fourHourAlignBoost']).success, true);
for (const item of fourHourCases) item.evaluate('four-hour-boost-restored');
const get = (item, label) => item.evaluations.find(row => row.label === label);
const score = row => row.candidate?.decisionAttribution.selectionScore.final ?? null;
const penalty = row => row.candidate?.decisionAttribution.contributors.find(item => item.name === 'masr_mtf_1h_trend_conflict_penalty');
const nearly = (actual, expected) => assert(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`);
for (const item of cases.slice(0, 2)) {
  const baseline = get(item, 'baseline');
  const off = get(item, 'hourly-requirement-off');
  const zero = get(item, 'hourly-conflict-multiplier-zero');
  assert.equal(baseline.decision.action, item.direction.toUpperCase());
  assert.equal(off.decision.action, baseline.decision.action);
  assert.deepEqual(off.rawSignal, baseline.rawSignal);
  nearly(score(baseline), baseline.rawSignal.confidence * 0.95);
  nearly(score(off), off.rawSignal.confidence);
  assert.equal(penalty(off), undefined);
  assert.equal(penalty(zero).configuredMultiplier, 0);
  assert.equal(score(zero), ConfigLoader.get('confidence.minStrategyConfidence'));
  assert.equal(zero.decision.action, baseline.decision.action);
  for (const label of ['minimum-slope-one-percent', 'slope-lookback-two']) {
    assert.equal(get(item, label).decision.action, 'HOLD');
    assert.equal(get(item, label).rawSignal.maSlope, 'flat');
    assert.equal(get(item, label).rawSignal.reason, 'trend_slope_flat');
  }
  const restored = get(item, 'restored-after-owner-reload');
  nearly(score(restored), score(baseline));
  assert.equal(restored.decision.action, baseline.decision.action);
}
for (const item of cases.slice(2, 4)) {
  const baseline = get(item, 'baseline');
  assert.equal(baseline.decision.action, 'BUY');
  assert.equal(penalty(baseline), undefined);
  for (const label of ['hourly-requirement-off', 'hourly-conflict-multiplier-zero']) {
    nearly(score(get(item, label)), score(baseline));
    assert.equal(get(item, label).decision.action, baseline.decision.action);
  }
}
for (const item of cases[4].evaluations) {
  assert.equal(item.decision.action, 'HOLD');
  assert.equal(item.rawSignal.reason, 'trend_slope_flat');
}
nearly(score(get(fourHourCases[0], 'baseline')) - score(get(fourHourCases[0], 'four-hour-boost-zero')), 0.08);
nearly(score(get(fourHourCases[1], 'baseline')), score(get(fourHourCases[1], 'four-hour-boost-zero')));
nearly(score(get(cases[2], 'baseline')), score(get(cases[2], 'four-hour-boost-zero-on-five-minute-entry')));
const allCases = [...cases, ...fourHourCases];
for (const item of allCases) for (const row of item.evaluations) assert.equal(row.providerMatchesOwner, true);
for (const path of trendPaths) assert.equal(ConfigLoader.get(path), initialValues[path]);
const loadedSources = Object.keys(require.cache).filter(path => path.startsWith(root + '/') && !path.includes('/node_modules/'))
  .map(path => ({ path: path.slice(root.length + 1), sha256: hash(fs.readFileSync(path)) }));
console.log('MASR_CONTROL_RECEIPT=' + JSON.stringify({ sourceManifest, loadedSources,
  fields, initialValues, syntheticOverrides: { 'launchProfiles.paper.strategies.soloFilter': ['MADynamicSR'] },
  saves, reloads, assertions: 'passed', cases: allCases.map(({ evaluate, ...item }) => item),
  limits: ['Only the mandatory disposable sandbox is written. No runtime settings or providers are used.',
    'Synthetic born-frame candles enter actual MTF ingestion/capture and actual retained MADynamicSR/StrategyOrchestrator methods.',
    'Repeated identical completed decision inputs deliberately hold market data constant; warm-state is separate from steady-state contrasts.',
    'A transparent update wrapper captures the exact original return, including early returns; it changes no arguments, result or module state.',
    'This is signal/selection and Save/reload proof, not a fill, P&L, browser, live feed or customer-runtime proof.'],
}));
