'use strict';
// Execute real pattern producers and candidate selection with synthetic history.
// This fixture never submits orders or imports an operator bank.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const req = file => require(path.resolve(file));
req('test/helpers/require-isolation.cjs')();
const identity = require(path.resolve(process.argv[2]));
const phase = process.argv[3];
assert(['before', 'after'].includes(phase));
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const verifySource = () => {
  for (const [file, expected] of Object.entries(identity.hashes)) {
    assert.equal(sha(file), expected, `source identity: ${file}`);
  }
};
verifySource();
const scratch = fs.mkdtempSync('/tmp/learned-authority-');
process.env.DOTENV_CONFIG_PATH = path.join(scratch, 'synthetic.env');
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH,
  'ALPACA_API_KEY=synthetic-offline-key\nALPACA_API_SECRET=synthetic-offline-secret\nKRAKEN_API_KEY=synthetic-offline-key\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline-token\n');
process.env.PROFILE = 'paper';
const Config = req('foundation/ConfigLoader');
Config.load({ silent: true });
const Extractor = req('core/FeatureExtractor');
const { EnhancedPatternChecker } = req('core/EnhancedPatternRecognition');
const { StrategyOrchestrator } = req('core/StrategyOrchestrator');
const checker = new EnhancedPatternChecker();
const memory = checker.memory;
clearInterval(memory._saveTimer);
assert.equal(Object.keys(memory.patterns).length, 0);
const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
const candleCandidate = orchestrator.strategies.find(strategy => strategy.name === 'CandlePattern');
assert(candleCandidate);
const now = Date.now();
const candles = Array.from({ length: 120 }, (_, i) => {
  const close = 100 - i * 0.02;
  return { t: now - (120 - i) * 60000, o: close + 0.01,
    h: close + 0.05, l: close - 0.04, c: close, v: 1000 + i,
    symbol: 'MARA', timeframe: '1m' };
});
const featureRecord = Extractor.extract({ candles,
  indicators: { rsi: 35, macd: -0.2, macdSignal: -0.1,
    trend: 'downtrend', atrPercent: 1, bbPercentB: 25 } });
assert.equal(featureRecord.available, true);
const scope = { symbol: 'MARA', brokerId: 'alpaca', accountId: 'synthetic-empty',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper', timeframe: '1m' };
const sourcePaths = ['normal', 'fastPath', 'scalperMode'];
const observations = [];
const qualify = (caseScope, route) => ({ ...caseScope, featureRecord,
  ...(route === 'normal' ? {} : { [route]: true }) });
const summary = value => value ? { direction: value.direction, confidence: value.confidence } : null;

function inspect(caseName, caseScope, history) {
  const outcomesBefore = JSON.stringify(memory.patterns);
  const pooled = memory.getConfidence(featureRecord.features, {
    ...caseScope, featureSchema: featureRecord.featureSchema,
  });
  const normalEvaluation = memory.evaluatePattern(featureRecord.features, {
    ...caseScope, featureSchema: featureRecord.featureSchema,
  });
  const routes = [];
  for (const route of sourcePaths) {
    const patterns = checker.analyzePatterns(qualify(caseScope, route));
    assert.equal(patterns.length, 1, 'observation retained');
    assert.deepEqual(patterns[0].features, featureRecord.features);
    assert.equal(patterns[0].featureSchema, featureRecord.featureSchema);
    const learnedOnly = candleCandidate.evaluate({ patterns });
    const withNamed = {};
    for (const direction of ['bullish', 'bearish']) {
      const named = { name: `synthetic_named_${direction}`, direction, confidence: 0.55,
        features: featureRecord.features, featureSchema: featureRecord.featureSchema };
      const withoutLearning = candleCandidate.evaluate({ patterns: [named] });
      const withLearning = candleCandidate.evaluate({ patterns: [...patterns, named] });
      withNamed[direction] = { original: summary(withoutLearning), withHistory: summary(withLearning) };
      if (phase === 'after') {
        assert.deepEqual(withLearning, withoutLearning, 'history cannot replace a directional candidate');
      }
    }
    if (phase === 'after') {
      assert.equal(patterns[0].direction, 'neutral');
      assert.equal(patterns[0].directionAuthority, 'none');
      assert.equal(patterns[0].confidenceMeaning, 'historical_outcome_score');
      assert.equal(learnedOnly, null, 'history alone cannot propose a trade');
    }
    routes.push({ route, observation: {
      direction: patterns[0].direction, confidence: patterns[0].confidence,
      directionAuthority: patterns[0].directionAuthority ?? null,
      confidenceMeaning: patterns[0].confidenceMeaning ?? null,
      reason: patterns[0].reason,
    }, learnedOnly: summary(learnedOnly), withNamed });
  }
  if (phase === 'after') {
    assert.equal(normalEvaluation.direction, 'neutral');
    assert.equal(normalEvaluation.directionAuthority, 'none');
    assert.equal(normalEvaluation.confidenceMeaning, 'historical_outcome_score');
  }
  assert.equal(JSON.stringify(memory.patterns), outcomesBefore, 'queries preserve stored history');
  observations.push({ caseName, history, pooled, normalEvaluation, routes });
}

inspect('unknown', scope, { samples: 0 });
const samples = Math.max(20, Config.get('patternMemory.minSamples'));
for (const strategy of ['RSI', 'EMA']) {
  for (const direction of ['long', 'short']) {
    for (const outcomeSet of ['wins', 'losses', 'mixed', 'flat']) {
      const caseName = `${strategy}-${direction}-${outcomeSet}`;
      const caseScope = { ...scope, accountId: `synthetic-${caseName}` };
      for (let i = 0; i < samples; i++) {
        assert(memory.recordObservation(featureRecord.features, {
          ...caseScope, featureSchema: featureRecord.featureSchema,
          featureDefinition: featureRecord.featureDefinition, timestamp: now,
          strategy, price: 100,
        }));
        const pnl = outcomeSet === 'wins' ? 1 : outcomeSet === 'losses' ? -1
          : outcomeSet === 'flat' ? 0 : (i % 2 === 0 ? 1 : -1);
        assert(memory.recordOutcome(featureRecord.features, {
          ...caseScope, featureSchema: featureRecord.featureSchema,
          featureDefinition: featureRecord.featureDefinition, outcomeStatus: 'complete',
          tradeId: `${caseName}-${i}`, direction, strategy, timestamp: now,
          netPnlDollars: pnl * 10, pnl, pnlPercent: pnl, holdTimeMs: 60000,
          exitReason: 'synthetic_completed_position',
        }));
      }
      inspect(caseName, caseScope, { strategy, direction, samples, outcomeSet });
    }
  }
}
const insufficient = { ...scope, accountId: 'synthetic-insufficient' };
assert(memory.recordOutcome(featureRecord.features, { ...insufficient,
  featureSchema: featureRecord.featureSchema, featureDefinition: featureRecord.featureDefinition,
  outcomeStatus: 'complete', tradeId: 'one-completion', direction: 'short', strategy: 'RSI',
  timestamp: now, netPnlDollars: 10, pnl: 1, pnlPercent: 1, holdTimeMs: 60000,
  exitReason: 'synthetic_completed_position' }));
inspect('insufficient', insufficient, { samples: 1 });

if (phase === 'before') {
  const shortWins = observations.find(row => row.caseName === 'RSI-short-wins');
  assert.equal(shortWins.normalEvaluation.direction, 'buy');
  for (const route of shortWins.routes) {
    assert.equal(route.observation.direction, 'buy');
    assert.equal(route.learnedOnly.direction, 'buy');
    assert.equal(route.withNamed.bearish.withHistory.direction, 'buy');
  }
}
const loadedSources = Object.fromEntries(Object.keys(require.cache)
  .filter(file => file.startsWith(process.cwd() + path.sep) && !file.includes('/node_modules/'))
  .map(file => [path.relative(process.cwd(), file), sha(file)]));
verifySource();
console.log('LEARNED_AUTHORITY_RESULT=' + JSON.stringify({ phase, capturedAt: new Date().toISOString(),
  head: identity.head, sourceFilesVerifiedBeforeAndAfter: Object.keys(identity.hashes).length,
  loadedSources, candidateMinimumConfidence: orchestrator.minStrategyConfidence,
  configuredMinimumSamples: Config.get('patternMemory.minSamples'), observations,
  limits: 'Synthetic completed histories and named signals; actual extractor, memory, checker and registered CandlePattern candidate methods. No full strategy competition, sizing, execution, fills, broker transport, live banks, persistence reload or profitability proof.',
}));
process.exit(0);
