'use strict';

// Synthetic method diagnostic. Run only through scripts/test-isolated.py.
const path = require('path');
const assert = require('assert/strict');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();

const config = {
  mode: { execution: 'paper', backtest: false },
  execution: { assetClass: 'stocks', tradingPair: 'SYNTH' },
  paths: { dataDir: `/tmp/learning-contract-probe-${process.pid}` },
  patternMemory: {
    minSamples: 10, successThreshold: 0.65, failureThreshold: 0.35,
    maxAgeDays: 90, decayHalflifeDays: 30, recentResultCount: 100,
    unweightedResultWeight: 0.1, maxPatterns: 10000, dtwThreshold: 0.62,
    querySimilarityThreshold: 0.8, persistToDisk: false, saveIntervalMs: 300000,
  },
  internals: { patternMemory: {
    saveInBacktest: false,
    matching: { dtwWindow: 20, dtwMinimumTrades: 3, distanceScale: 1.8,
      compatQualitySamples: 10, similarityLimitDefault: 5 },
    retention: { sparseTradeCutoff: 3, unseenAgeMultiplier: 2 },
  } },
  featureExtraction: {
    volumeMinimumCandles: 10, volumeLookback: 20, volumeRatioCeiling: 2,
    volatilityPercentCeiling: 5, changeMultiplier: 10, macdDeltaRange: 1000,
    trendBullishValue: 0.85, trendBearishValue: 0.15, neutralValue: 0.5,
    longDirectionValue: 0.75, shortDirectionValue: 0.25,
    signatureQuantizationSteps: 10,
  },
};
const baselineConfig = structuredClone(config);
const readPath = name => name.split('.').reduce((object, key) => object?.[key], config);
const configModule = require.resolve(path.join(root, 'foundation/ConfigLoader.js'));
require.cache[configModule] = {
  id: configModule, filename: configModule, loaded: true,
  exports: {
    load: () => ({ config }),
    get: readPath,
    getSection: readPath,
  },
};

const { UnifiedPatternMemory } = require(path.join(root, 'core/UnifiedPatternMemory.js'));
const FeatureExtractor = require(path.join(root, 'core/FeatureExtractor.js'));
const originalNow = Date.now;
let clock = Date.parse('2026-12-12T12:00:00.000Z');
Date.now = () => clock;

function candles(priorVolume) {
  return Array.from({ length: 20 }, (_, index) => ({
    open: 99, high: 100.5, low: 98.5, close: 100,
    volume: index === 19 ? 1 : priorVolume,
    timestamp: clock - (19 - index) * 60000,
  }));
}
function extract(atrPercent, priorVolume) {
  return FeatureExtractor.extract({
    indicators: { rsi: 20, trend: 'up', atrPercent, bbPercentB: 20,
      macd: 0, macdSignal: 0 },
    candles: candles(priorVolume),
  });
}
const observationA = extract(1, 1);
const observationB = extract(4.25, 49 / 19);
assert.equal(observationA.available, true);
assert.equal(observationB.available, true);
assert.equal(observationA.featureSchema, observationB.featureSchema);
assert.notDeepEqual(observationA.features, observationB.features);

const scope = {
  symbol: 'SYNTH', brokerId: 'synthetic', accountId: 'synthetic-account',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper',
  timeframe: '1m', featureSchema: observationA.featureSchema,
  featureDefinition: observationA.featureDefinition,
};
function bank(name) {
  config.paths.dataDir = `${baselineConfig.paths.dataDir}/${name}`;
  return new UnifiedPatternMemory();
}
function outcome(tradeId, pnl, overrides = {}) {
  return { ...scope, outcomeStatus: 'complete', tradeId, direction: 'long',
    timestamp: clock, pnl, pnlPercent: pnl, netPnlDollars: pnl,
    holdTimeMs: 60000, exitReason: 'synthetic_complete', strategy: 'Synthetic',
    ...overrides };
}
function train(memory, vector, wins, losses, prefix) {
  for (let index = 0; index < wins + losses; index++) {
    assert.equal(memory.recordOutcome(vector, outcome(`${prefix}-${index}`, index < wins ? 1 : -1)), true);
  }
}

try {
  const matching = bank('matching');
  train(matching, observationA.features, 10, 0, 'matching');
  const exact = matching.getConfidence(observationA.features, scope);
  const warped = matching.getConfidence(observationB.features, scope);
  const controls = {
    differentTimeframe: matching.getConfidence(observationA.features, { ...scope, timeframe: '5m' }),
    differentAccount: matching.getConfidence(observationA.features, { ...scope, accountId: 'other-synthetic' }),
    differentSchema: matching.getConfidence(observationA.features, { ...scope, featureSchema: 'other-schema' }),
    invalidFeature: matching.recordOutcome([Number.NaN], outcome('invalid', 1)),
  };
  assert.equal(controls.differentTimeframe, null);
  assert.equal(controls.differentAccount, null);
  assert.equal(controls.differentSchema, null);
  assert.equal(controls.invalidFeature, false);

  const flat = bank('flat-outcomes');
  train(flat, observationA.features, 10, 0, 'flat-wins');
  for (let index = 0; index < 10; index++) {
    assert.equal(flat.recordOutcome(observationA.features, outcome(`flat-${index}`, 0)), true);
  }
  const flatScore = flat.getConfidence(observationA.features, scope);

  const duplicate = bank('duplicate');
  const sameOutcome = outcome('same-completed-trade', 1);
  const duplicateReturns = [
    duplicate.recordOutcome(observationA.features, sameOutcome),
    duplicate.recordOutcome(observationA.features, sameOutcome),
  ];
  const duplicateScore = duplicate.getConfidence(observationA.features, scope);

  const retention = bank('retention');
  train(retention, observationA.features, 10, 0, 'promoted');
  clock += 1000;
  train(retention, observationB.features, 5, 5, 'neutral');
  const beforePrune = Object.values(retention.patterns).map(p => ({
    features: p.features, status: p.status, wins: p.wins, losses: p.losses,
  }));
  config.patternMemory.maxPatterns = 1;
  retention.prune();
  const afterPrune = Object.values(retention.patterns).map(p => ({
    features: p.features, status: p.status, wins: p.wins, losses: p.losses,
  }));
  config.patternMemory.maxPatterns = baselineConfig.patternMemory.maxPatterns;

  config.mode = { execution: 'backtest', backtest: true };
  const harvest = bank('backtest');
  const harvestScope = { ...scope, executionMode: 'backtest' };
  const harvested = harvest.recordOutcome(observationA.features, outcome('harvest-1', 1, harvestScope));
  const harvestRead = harvest.getConfidence(observationA.features, harvestScope);
  assert.equal(harvested, true);
  assert.equal(harvestRead, null);
  assert.equal(harvest.getStats().policy, 'backtest_harvest_only');

  console.log('LEARNING_CONTRACT_RESULT ' + JSON.stringify({
    proofLevel: 'isolated actual methods with synthetic ConfigLoader and inputs',
    syntheticConfiguration: baselineConfig,
    matching: {
      inputA: { atrPercent: 1, priorVolume: 1 },
      inputB: { atrPercent: 4.25, priorVolume: 49 / 19 },
      featureDefinition: observationA.featureDefinition,
      featureSchema: observationA.featureSchema,
      featuresA: observationA.features, featuresB: observationB.features,
      exact, warped, controls,
    },
    flatOutcomes: { recordedCompletedPositions: 20, rawStats: flat.getStats(), score: flatScore },
    duplicate: { directApiReturns: duplicateReturns, rawStats: duplicate.getStats(), score: duplicateScore,
      limit: 'This does not establish a duplicate production caller.' },
    retention: { testedCap: 1, beforePrune, afterPrune },
    backtestControl: { recorded: harvested, decisionRead: harvestRead, stats: harvest.getStats() },
  }));
} finally {
  Date.now = originalNow;
}
