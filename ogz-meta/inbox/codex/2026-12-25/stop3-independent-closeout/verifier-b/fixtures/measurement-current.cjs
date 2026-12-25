// Verifier B: retain volume diagnostics, update two superseded ATR selection expectations.
'use strict';

// Synthetic input only. Production modules run solely inside test-isolated.py.
const root = process.cwd();
require(`${root}/test/helpers/require-isolation.cjs`)();
// Required configuration fields receive deliberately nonfunctional fixture values.
// Isolation excludes host credentials and networking; no provider is instantiated.
Object.assign(process.env, {
  WEBSOCKET_AUTH_TOKEN: 'measurement-fixture-not-a-real-token',
  ALPACA_API_KEY: 'measurement-fixture-not-a-real-key',
  ALPACA_API_SECRET: 'measurement-fixture-not-a-real-secret',
  KRAKEN_API_KEY: 'measurement-fixture-not-a-real-key',
  KRAKEN_API_SECRET: 'measurement-fixture-not-a-real-secret',
});
const fs = require('fs');
const crypto = require('crypto');
const assert = require('assert/strict');
const ConfigLoader = require(`${root}/foundation/ConfigLoader`);
const configuration = ConfigLoader.load({ silent: true, loadDotenv: false });
const IndicatorEngine = require(`${root}/core/indicators/IndicatorEngine`);
const VolumeProfile = require(`${root}/core/VolumeProfile`);
const CandleHelper = require(`${root}/core/CandleHelper`);
const { normalizeOhlc } = require(`${root}/foundation/ohlc-normalize`);
const { StrategyOrchestrator } = require(`${root}/core/StrategyOrchestrator`);

const sourcePaths = [
  'core/StrategyOrchestrator.js', 'core/VolumeProfile.js', 'core/CandleHelper.js',
  'core/indicators/IndicatorEngine.js', 'modules/EMASMACrossoverSignal.js',
  'core/TradingLoop.js', 'core/CandleProcessor.js', 'foundation/ConfigLoader.js',
  'core/ExitContractManager.js', 'config/settings.json', 'config/internals.json',
  'scripts/test-isolated.py',
  'foundation/ohlc-normalize.js', 'modules/MultiTimeframeAdapter.js',
];
const sourceManifest = sourcePaths.map(path => {
  const bytes = fs.readFileSync(`${root}/${path}`);
  return { path, sha256: crypto.createHash('sha256').update(bytes).digest('hex') };
});
const startTime = Date.parse('2026-12-01T00:00:00Z');
function history({ count = 240, halfRange = 0.5, volume = 100, flatFinal = false, flatAll = false } = {}) {
  return Array.from({ length: count }, (_, index) => {
    const close = flatAll ? 100 : 100 + index * 0.02;
    const finalFlat = flatFinal && index === count - 1;
    const price = finalFlat ? 100 + (index - 1) * 0.02 : close;
    const width = finalFlat || flatAll ? 0 : halfRange;
    const row = { symbol: 'TSLA', timeframe: '15m', brokerId: 'alpaca',
      t: startTime + index * 900000, etime: startTime + (index + 1) * 900000,
      o: price, h: price + width, l: price - width, c: price,
      historyComplete: true, isFinal: true };
    if (volume !== 'missing') row.v = volume;
    return row;
  });
}
function indicatorSnapshot(candles, atrPeriod = ConfigLoader.get('indicators.engine.atrPeriod')) {
  const engine = new IndicatorEngine({ ...ConfigLoader.get('indicators.engine'),
    ...ConfigLoader.get('internals.indicators.engine'), symbol: 'TSLA', tf: '15m', atrPeriod });
  for (const candle of candles) engine.updateCandle(candle);
  return engine.getSnapshot().indicators;
}
function emaOrchestrator() {
  const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '15m' });
  for (const name of orchestrator.registeredStrategies.map(strategy => strategy.name)) {
    if (name !== 'EMASMACrossover') orchestrator.removeStrategy(name);
  }
  return orchestrator;
}
function evaluate(candles, indicators, volumeProfile) {
  const orchestrator = emaOrchestrator();
  for (const candle of candles) orchestrator.ingestMarketCandle('TSLA', candle);
  return orchestrator.evaluate(indicators, [], null, candles, {
    symbol: 'TSLA', timeframe: '15m', price: candles.at(-1).c,
    mtf: orchestrator.captureDecisionMtf('TSLA', candles.at(-1)),
    ...(volumeProfile ? { volumeProfile } : {}),
  });
}
const atrCases = [];
for (const [name, options, period] of [
  ['measured_zero_period1', { flatFinal: true }, 1],
  ['same_history_default_period14', { flatFinal: true }, 14],
  ['small_positive_period1', { halfRange: 0.0001 }, 1],
  ['ordinary_positive_period14', {}, 14],
  ['all_flat_default_period14', { flatAll: true }, 14],
]) {
  const candles = history(options);
  const indicators = indicatorSnapshot(candles, period);
  atrCases.push({ name, period, lastCandles: candles.slice(-2),
    indicators, output: evaluate(candles, indicators) });
}
const volumeCases = [];
for (const volume of [0, 'missing', null, 100]) {
  const candles = history({ volume });
  const profile = new VolumeProfile(() => ConfigLoader.get('strategies.VolumeProfile'));
  profile.update(candles.at(-1), candles);
  const indicators = indicatorSnapshot(candles);
  volumeCases.push({ name: String(volume), firstRawCandle: candles[0],
    helperVolume: CandleHelper.v(candles[0]), normalizedVolume: CandleHelper.normalize(candles[0]).volume,
    profile: profile.getProfile(), output: evaluate(candles, indicators, profile),
    withoutProfile: evaluate(candles, indicators) });
}
const normalizerCases = [];
for (const [name, volume] of [['known_zero', 0], ['missing', 'missing'], ['null', null],
  ['malformed', 'unavailable'], ['ordinary_positive', 100]]) {
  const raw = history({ volume });
  const candles = raw.map(row => {
    const normalized = normalizeOhlc(row);
    return { ...row, t: normalized[0], etime: normalized[1], o: normalized[2],
      h: normalized[3], l: normalized[4], c: normalized[5], v: normalized[7] };
  });
  const profile = new VolumeProfile(() => ConfigLoader.get('strategies.VolumeProfile'));
  profile.update(candles.at(-1), candles);
  normalizerCases.push({ name, rawVolume: Object.hasOwn(raw[0], 'v') ? raw[0].v : 'absent',
    normalizedVolume: candles[0].v, profile: profile.getProfile(),
    output: evaluate(candles, indicatorSnapshot(candles), profile) });
}
const mixedVolumeCases = [];
for (const [name, tailVolume] of [['mixed_known_zero', 0], ['mixed_missing', 'missing'],
  ['mixed_null', null], ['mixed_explicit_unit_control', 1], ['mixed_tiny_positive_control', 1e-8]]) {
  const candles = history({ count: 96 }).map((row, index) => {
    const price = index < 20 ? 100 : 110;
    const candle = { ...row, o: price, h: price + 0.3, l: price - 0.3, c: price,
      v: index < 20 ? 0.1 : tailVolume };
    if (tailVolume === 'missing' && index >= 20) delete candle.v;
    return candle;
  });
  const profile = new VolumeProfile(() => ConfigLoader.get('strategies.VolumeProfile'));
  profile.update(candles.at(-1), candles);
  mixedVolumeCases.push({ name, positiveHeadCount: 20, headVolumeEach: 0.1, tailCount: 76,
    tailVolume: tailVolume === 'missing' ? 'absent' : tailVolume,
    profile: profile.getProfile(),
    output: evaluate(candles, indicatorSnapshot(candles), profile) });
}
const lifecycleProfile = new VolumeProfile(() => ConfigLoader.get('strategies.VolumeProfile'));
const retained = history({ count: 96 });
lifecycleProfile.update(retained.at(-1), retained);
const beforeLifecycle = structuredClone(lifecycleProfile.getProfile());
for (let index = 0; index < 106; index++) {
  const last = retained.at(-1);
  const price = last.c;
  retained.push({ ...last, t: last.t + 900000, etime: last.etime + 900000,
    o: price, h: price, l: price, c: price, v: 0 });
  retained.shift();
  lifecycleProfile.update(retained.at(-1), retained);
}
const lifecycleCase = { name: 'positive_history_rolls_to_all_zero_flat',
  before: beforeLifecycle, currentCandleCount: retained.length,
  currentInputVolume: retained.reduce((sum, row) => sum + row.v, 0),
  currentRange: Math.max(...retained.map(row => row.h)) - Math.min(...retained.map(row => row.l)),
  barCount: lifecycleProfile.barCount, lastProfileBar: lifecycleProfile.lastProfileBar,
  after: lifecycleProfile.getProfile(),
  output: evaluate(retained, indicatorSnapshot(retained), lifecycleProfile) };
const noHistoryIndicators = indicatorSnapshot([]);
const absentAtrCandles = history();
const absentAtrCases = [];
for (const atr of [null, undefined]) {
  const indicators = indicatorSnapshot(absentAtrCandles);
  if (atr === undefined) delete indicators.atr;
  else indicators.atr = atr;
  // Consumer boundary contrast only; not presented as an endogenous engine state.
  indicators.volatility = 1;
  absentAtrCases.push({ name: atr === null ? 'explicit_null' : 'absent_property',
    suppliedFallbackVolatility: 1,
    output: evaluate(absentAtrCandles, indicators) });
}

// Diagnostic assertions identify reproduced predicates, not repaired behavior.
assert.equal(atrCases[0].indicators.atr, 0);
assert.equal(atrCases[0].output.action, 'HOLD');
assert.equal(atrCases[2].output.action, 'HOLD');
assert.equal(atrCases[3].output.action, 'BUY');
assert.equal(atrCases[4].indicators.atr, 0);
assert.equal(atrCases[4].output.action, 'HOLD');
assert.equal(noHistoryIndicators.atr, null);
for (const row of volumeCases.slice(0, 3)) {
  assert.equal(row.profile.totalVolume, volumeCases[0].profile.totalVolume);
  assert(row.profile.totalVolume > 0);
  assert.equal(row.output.confidence, 96);
  assert.equal(row.withoutProfile.confidence, 80);
}
for (const row of normalizerCases.slice(0, 4)) {
  assert.equal(row.normalizedVolume, 0);
  assert.equal(row.output.confidence, 96);
}
assert.equal(mixedVolumeCases[0].profile.poc, mixedVolumeCases[3].profile.poc);
assert.notEqual(mixedVolumeCases[0].profile.poc, mixedVolumeCases[4].profile.poc);
assert.equal(mixedVolumeCases[0].output.action, 'BUY');
assert.notEqual(mixedVolumeCases[0].output.confidence, mixedVolumeCases[4].output.confidence);
assert.equal(lifecycleCase.currentInputVolume, 0);
assert.equal(lifecycleCase.currentRange, 0);
assert(lifecycleCase.after.totalVolume > 0);
assert(lifecycleCase.after.calculatedAt < lifecycleCase.lastProfileBar);
console.log('MEASUREMENT_RECEIPT=' + JSON.stringify({
  sourceManifest,
  configuration: { fingerprint: configuration.fingerprint,
    filters: ConfigLoader.get('filters'),
    emaAtrMinPercent: ConfigLoader.get('exitContracts.EMASMACrossover.atrMinPercent'),
    engineAtrPeriod: ConfigLoader.get('indicators.engine.atrPeriod'),
    minStrategyConfidence: ConfigLoader.get('confidence.minStrategyConfidence'),
    volumeProfile: ConfigLoader.get('strategies.VolumeProfile'),
    volumeProfileBoosts: ConfigLoader.get('volumeProfileBoosts'),
    emaEntryEventsOnly: ConfigLoader.get('strategyBehavior.emaCrossover.entryEventsOnly') },
  limitations: ['Synthetic candles; no broker, order executor, PM2, runtime or customer browser exercised.',
    'ATR period 1 is explicit constructor input inside isolation; operator settings were not changed.',
    'Only the real built-in EMA strategy is retained via the production removeStrategy API.'],
  atrCases, volumeCases, normalizerCases, mixedVolumeCases, lifecycleCase,
  noHistoryIndicators, absentAtrCases,
}));
