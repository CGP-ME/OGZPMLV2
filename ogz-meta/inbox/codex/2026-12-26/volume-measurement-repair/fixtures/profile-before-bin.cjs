'use strict';
const root = process.cwd();
require(`${root}/test/helpers/require-isolation.cjs`)();
Object.assign(process.env, {
  WEBSOCKET_AUTH_TOKEN: 'synthetic-volume-probe',
  ALPACA_API_KEY: 'synthetic-volume-probe', ALPACA_API_SECRET: 'synthetic-volume-probe',
  KRAKEN_API_KEY: 'synthetic-volume-probe', KRAKEN_API_SECRET: 'synthetic-volume-probe',
});
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const ConfigLoader = require(`${root}/foundation/ConfigLoader`);
ConfigLoader.load({ silent: true, loadDotenv: false });
const VolumeProfile = require(`${root}/core/VolumeProfile`);
const IndicatorEngine = require(`${root}/core/indicators/IndicatorEngine`);
const { StrategyOrchestrator } = require(`${root}/core/StrategyOrchestrator`);
const helper = require(`${root}/core/CandleHelper`);
const complete = process.argv.includes('--complete');
const config = ConfigLoader.get('strategies.VolumeProfile');
const firstTime = Date.parse('2026-12-01T00:00:00Z');
function history(volume = 100, count = 240) {
  return Array.from({ length: count }, (_, i) => ({
    symbol: 'TSLA', timeframe: '15m', brokerId: 'alpaca',
    t: firstTime + i * 900000, etime: firstTime + (i + 1) * 900000,
    o: 100 + i * 0.02, h: 100.5 + i * 0.02,
    l: 99.5 + i * 0.02, c: 100 + i * 0.02,
    ...(volume === 'missing' ? {} : { v: volume }), historyComplete: true, isFinal: true,
  }));
}
function profileFor(candles) {
  const owner = new VolumeProfile(() => config);
  owner.update(candles.at(-1), candles);
  return owner;
}
function select(candles, owner) {
  const engine = new IndicatorEngine({ ...ConfigLoader.get('indicators.engine'),
    ...ConfigLoader.get('internals.indicators.engine'), symbol: 'TSLA', tf: '15m' });
  const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '15m' });
  for (const { name } of [...orchestrator.registeredStrategies]) {
    if (name !== 'EMASMACrossover') orchestrator.removeStrategy(name);
  }
  for (const candle of candles) {
    engine.updateCandle(candle);
    orchestrator.ingestMarketCandle('TSLA', candle);
  }
  const output = orchestrator.evaluate(engine.getSnapshot().indicators, [], null, candles, {
    symbol: 'TSLA', timeframe: '15m', price: candles.at(-1).c,
    mtf: orchestrator.captureDecisionMtf('TSLA', candles.at(-1)),
    ...(owner ? { volumeProfile: owner.getProfile() } : {}),
  });
  return { action: output.action, confidence: output.confidence,
    winnerStrategy: output.winnerStrategy, allResults: output.allResults };
}
const observations = [];
for (const volume of [100, 0]) {
  const candles = history(volume);
  const owner = profileFor(candles);
  const withProfile = select(candles, owner);
  const withoutProfile = select(candles);
  const profile = owner.getProfile();
  assert.equal(withProfile.action, 'BUY');
  assert.equal(withoutProfile.confidence, 80);
  if (volume === 0) {
    assert.equal(profile.poc, null);
    assert.equal(profile.reason, 'zero_volume');
    assert.equal(profile.totalVolume, 0);
    assert.equal(withProfile.confidence, withoutProfile.confidence);
  } else {
    assert.equal(profile.available, true);
    assert.equal(withProfile.confidence, 96);
    assert.equal(profile.totalVolume, 16669.538011695906);
  }
  observations.push({ name: `actual_ema_volume_${volume}`, profile, withProfile, withoutProfile });
}

const mixed = history(0, 96).map((bar, i) => ({ ...bar,
  o: i < 20 ? 100 : 110, h: i < 20 ? 100.3 : 110.3,
  l: i < 20 ? 99.7 : 109.7, c: i < 20 ? 100 : 110, v: i < 20 ? 0.1 : 0,
}));
const mixedProfile = profileFor(mixed).getProfile();
assert(mixedProfile.poc < 101, 'The zero-volume region cannot displace the measured-volume POC');
assert(mixedProfile.bins.filter(bin => bin.price > 101).every(bin => bin.volume === 0));
observations.push({ name: 'measured_positive_and_zero', profile: mixedProfile });

for (const [name, transform, expectedReason] of [
  ['zero_before_next_rebuild', bars => bars.map(bar => ({ ...bar, v: 0 })), 'zero_volume'],
  ['invalid_before_next_rebuild', bars => bars.map((bar, i) => i === 0 ? { ...bar, v: NaN } : bar), 'volume_unavailable'],
  ['flat_positive_before_next_rebuild', bars => bars.map(bar => ({ ...bar, o: 110, h: 110, l: 110, c: 110 })), 'zero_price_range'],
  ['shorter_history', bars => bars.slice(-1), 'insufficient_history'],
]) {
  const initial = history(100, 96);
  const owner = profileFor(initial);
  const before = structuredClone(owner.getProfile());
  const changed = transform(initial.map(bar => ({ ...bar, t: bar.t + 900000, etime: bar.etime + 900000 })));
  owner.update(changed.at(-1), changed);
  const invalidated = structuredClone(owner.getProfile());
  assert.equal(invalidated.available, false);
  assert.equal(invalidated.reason, expectedReason);
  assert.equal(invalidated.poc, null);
  assert.equal(invalidated.previousPoc, before.poc);
  assert.equal(owner.getTargets('buy', 110), null);
  assert.equal(owner.getMarketState(110).state, 'unknown');
  const restored = history(100, 96).map(bar => ({ ...bar, t: bar.t + 1800000, etime: bar.etime + 1800000 }));
  owner.update(restored.at(-1), restored);
  assert.equal(owner.getProfile().available, true);
  observations.push({ name, before, invalidated, restored: owner.getProfile() });
}

const cadenceHistory = history(100, 96);
const cadenceOwner = profileFor(cadenceHistory);
const initialProfile = cadenceOwner.getProfile();
const counts = [];
for (let i = 1; i <= config.recalcInterval; i++) {
  const previous = cadenceHistory.at(-1);
  cadenceHistory.push({ ...previous, t: previous.t + 900000, etime: previous.etime + 900000, v: 123 });
  cadenceHistory.shift();
  cadenceOwner.update(cadenceHistory.at(-1), cadenceHistory);
  counts.push({ barCount: cadenceOwner.barCount, calculatedAt: cadenceOwner.getProfile().calculatedAt });
  if (i < config.recalcInterval) assert.equal(cadenceOwner.getProfile(), initialProfile);
}
assert.notEqual(cadenceOwner.getProfile(), initialProfile);
const rebuiltVolume = cadenceOwner.getProfile().totalVolume;
cadenceHistory.at(-1).v = 456;
cadenceOwner.update(cadenceHistory.at(-1), cadenceHistory);
assert.notEqual(cadenceOwner.getProfile().totalVolume, rebuiltVolume);
observations.push({ name: 'unchanged_valid_recalculation_cadence_and_same_bar_update', counts,
  previousVolume: rebuiltVolume, currentVolume: cadenceOwner.getProfile().totalVolume });

for (const volume of ['missing', null, -1, Infinity]) {
  const candles = history(volume);
  const profile = profileFor(candles).getProfile();
  if (complete || (volume !== 'missing' && volume !== null)) {
    assert.equal(profile.reason, 'volume_unavailable');
    assert.equal(profile.poc, null);
  }
  observations.push({ name: `input_${String(volume)}`, helperVolume: helper.v(candles[0]), profile,
    upstream_missing_volume_contract_verified: complete });
}
const sourcePaths = [...new Set(Object.keys(require.cache).filter(path => path.startsWith(root + '/')
  && !path.includes('/node_modules/')).map(path => path.slice(root.length + 1)))];
console.log('PROFILE_REPAIR_RECEIPT=' + JSON.stringify({
  phase: complete ? 'complete_producer_profile' : 'profile_only_admission_decision_pending',
  sourceManifest: sourcePaths.map(path => ({ path,
    sha256: crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex') })),
  config, observations,
  limits: ['Synthetic candles through actual profile, indicator and built-in EMA selector.',
    'No broker, runtime, order executor or browser is exercised by this fixture.'],
}));
