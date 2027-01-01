'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const crypto = require('crypto');
require(path.join(process.cwd(), 'test/helpers/require-isolation.cjs'))();

const settingsPath = 'config/settings.json';
const settings = JSON.parse(fs.readFileSync(settingsPath));
settings.patternMemory.persistToDisk = false;
fs.writeFileSync(settingsPath, JSON.stringify(settings));
process.env.PROFILE = 'paper';
for (const key of ['ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET', 'WEBSOCKET_AUTH_TOKEN']) {
  process.env[key] = 'synthetic-coordinate-probe';
}
const ConfigLoader = require(path.join(process.cwd(), 'foundation/ConfigLoader'));
ConfigLoader.load({ role: 'bot', loadDotenv: false, silent: true });
const FeatureExtractor = require(path.join(process.cwd(), 'core/FeatureExtractor'));
const { UnifiedPatternMemory } = require(path.join(process.cwd(), 'core/UnifiedPatternMemory'));
const scope = { symbol: 'TSLA', timeframe: '15m', brokerId: 'alpaca', accountId: 'coordinate-fixture',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper' };
const now = Date.now();
const candlesA = Array.from({ length: 30 }, (_, i) => ({ ...scope, t: now - (31 - i) * 900000,
  o: 99.99, h: 100.005, l: 99.985, c: 100, v: 1000 }));
const candlesB = structuredClone(candlesA);
candlesB.at(-1).v = 7600 / 19.6;
// Explicit indicator DTO contract contrast, not a claim that these four fields
// were independently produced from the synthetic candle history.
const indicatorA = { rsiNormalized: .2, trend: 'up', atrNormalized: .2,
  bb: { percentB: .2 }, macd: 0, macdSignal: 0 };
const indicatorB = { ...indicatorA, atrNormalized: .85 };
const a = FeatureExtractor.extract({ indicators: indicatorA, candles: candlesA });
const b = FeatureExtractor.extract({ indicators: indicatorB, candles: candlesB });
assert(a.available && b.available);
assert.equal(a.featureSchema, b.featureSchema);
assert.notDeepEqual(a.features, b.features);
const memory = new UnifiedPatternMemory();
for (let i = 0; i < 10; i++) {
  assert(memory.recordOutcome(a.features, { ...scope, featureSchema: a.featureSchema,
    featureDefinition: a.featureDefinition, pnl: 1, pnlPercent: 1, netPnlDollars: 1,
    holdTimeMs: 900000, exitReason: 'synthetic-completed', strategy: 'EMASMACrossover',
    timestamp: now - i, tradeId: `coordinate-outcome-${i}`, direction: 'long', outcomeStatus: 'complete' }));
}
const selection = { sameDirectionOnly: true, sameStrategyOnly: false, direction: 'long', strategy: 'EMASMACrossover' };
function read(feature, override = {}) {
  const query = { ...scope, featureSchema: feature.featureSchema, ...override };
  return { confidence: memory.getConfidence(feature.features, query, selection),
    query: memory.findSimilarPatterns({ ...query, features: feature.features }, 0, 5),
    evaluation: memory.evaluatePattern(feature.features, query) };
}
const near = { ...a, features: a.features.map((v, i) => i === 0 ? v + .03 : v) };
const differentSchema = { ...a, featureSchema: 'other-coordinate-schema' };
const rows = { exact: read(a), near: read(near), changedCoordinates: read(b),
  differentSchema: read(differentSchema), differentAccount: read(b, { accountId: 'other-fixture' }) };
assert(rows.exact.confidence?.similarity === 1);
assert.equal(rows.differentSchema.confidence, null);
assert.equal(rows.differentAccount.confidence, null);
const comparison = a.labels.map((label, i) => ({ label, stored: a.features[i], query: b.features[i],
  absoluteDifference: Math.abs(a.features[i] - b.features[i]) }));
const source = ['core/UnifiedPatternMemory.js', 'core/FeatureExtractor.js', 'foundation/ConfigLoader.js'].map(file => ({ file,
  sha256: crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') }));
const result = { source, fixture: 'controlled-indicator-DTO', a, b, comparison, rows,
  currentSettings: { matching: ConfigLoader.get('internals.patternMemory.matching'),
    threshold: ConfigLoader.get('patternMemory.dtwThreshold'), learnedSizing: ConfigLoader.get('positionSizing.learningSizing') },
  limits: ['Actual production extractor and memory methods; synthetic outcomes and controlled indicator DTOs.',
    'No current-bank prevalence, market-derived extreme case, live loss, calibration or runtime activation claim.'] };
memory.cleanup().then(() => { fs.writeSync(1, 'COORDINATE_RESULT ' + JSON.stringify(result) + '\n'); }, error => {
  console.error(error.stack); process.exitCode = 1;
});
