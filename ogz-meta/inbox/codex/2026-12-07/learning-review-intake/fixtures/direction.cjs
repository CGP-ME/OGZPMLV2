'use strict';
// Diagnostic reproduction only. Assertions describe current behavior, not an
// approved trading policy or acceptance criteria for the future repair.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const req = name => require(path.resolve(name));
req('test/helpers/require-isolation.cjs')();
const identity = require('./source-identity.json');
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
for (const [file, hash] of Object.entries(identity.hashes)) assert.equal(sha(file), hash, file);

const scratch = fs.mkdtempSync('/tmp/learning-direction-');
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
const candidateProducer = orchestrator.strategies.find(s => s.name === 'CandlePattern');
assert(candidateProducer);
const now = Date.now();
const candles = Array.from({ length: 120 }, (_, i) => {
  const close = 100 - i * 0.02;
  return { t: now - (120 - i) * 60000, o: close + 0.01,
    h: close + 0.05, l: close - 0.04, c: close, v: 1000 + i,
    symbol: 'MARA', timeframe: '1m' };
});
const indicators = { rsi: 35, macd: -0.2, macdSignal: -0.1,
  trend: 'downtrend', atrPercent: 1, bbPercentB: 25 };
const featureRecord = Extractor.extract({ indicators, candles });
assert.equal(featureRecord.available, true);
const scope = { symbol: 'MARA', brokerId: 'alpaca', accountId: 'synthetic-direction',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper', timeframe: '1m' };
const minimumSamples = Config.get('patternMemory.minSamples');
assert(Number.isInteger(minimumSamples) && minimumSamples > 0);
const samples = Math.max(20, minimumSamples);
const observations = [];
const unknown = checker.analyzePatterns({ ...scope, featureRecord });
assert.equal(unknown[0].direction, 'hold');
assert.equal(candidateProducer.evaluate({ patterns: unknown }), null);

for (const strategy of ['RSI', 'EMA']) {
  for (const direction of ['long', 'short']) {
    for (const netPnlPercent of [1, -1]) {
      const caseName = `${strategy}-${direction}-${netPnlPercent > 0 ? 'wins' : 'losses'}`;
      const caseScope = { ...scope, accountId: `synthetic-${caseName}` };
      for (let i = 0; i < samples; i++) {
        assert(memory.recordOutcome(featureRecord.features, {
          ...caseScope, featureSchema: featureRecord.featureSchema,
          featureDefinition: featureRecord.featureDefinition,
          outcomeStatus: 'complete', tradeId: `${caseName}-${i}`, direction, strategy,
          timestamp: now, netPnlDollars: netPnlPercent * 10,
          pnl: netPnlPercent, pnlPercent: netPnlPercent, holdTimeMs: 60000,
          exitReason: 'synthetic_completed_position',
        }));
      }
      const patterns = checker.analyzePatterns({ ...caseScope, featureRecord });
      const candidate = candidateProducer.evaluate({ patterns });
      const expectedConfidence = netPnlPercent > 0 ? 1 : 0;
      assert.equal(patterns[0].confidence, expectedConfidence);
      assert.equal(patterns[0].direction, netPnlPercent > 0 ? 'buy' : 'sell');
      assert.equal(candidate?.direction ?? null, netPnlPercent > 0 ? 'buy' : null);
      const qualifiedQueries = [];
      for (const requestedStrategy of ['RSI', 'EMA']) {
        for (const requestedDirection of ['long', 'short']) {
          // These fields currently do not qualify memory queries. Supplying
          // them here demonstrates that; the normal producer is tested above.
          const result = memory.evaluatePattern(featureRecord.features, {
            ...caseScope, featureSchema: featureRecord.featureSchema,
            strategy: requestedStrategy, direction: requestedDirection,
          });
          assert.equal(result.confidence, expectedConfidence);
          assert.equal(result.direction, patterns[0].direction);
          qualifiedQueries.push({ requestedStrategy, requestedDirection,
            returnedDirection: result.direction, confidence: result.confidence });
        }
      }
      observations.push({ caseName, history: { strategy, direction, samples, netPnlPercent },
        learned: { direction: patterns[0].direction, confidence: patterns[0].confidence,
          reason: patterns[0].reason },
        candidate: candidate ? { direction: candidate.direction, confidence: candidate.confidence } : null,
        qualifiedQueries });
    }
  }
}
const loadedSources = Object.fromEntries(Object.keys(require.cache)
  .filter(file => file.startsWith(process.cwd() + path.sep) && !file.includes('/node_modules/'))
  .map(file => [path.relative(process.cwd(), file), sha(file)]));
for (const [file, hash] of Object.entries(identity.hashes)) assert.equal(sha(file), hash, file);
console.log('DIRECTION_REPRODUCTION_JSON=' + JSON.stringify({
  capturedAt: new Date().toISOString(), head: identity.head,
  sourceFilesVerifiedBeforeAndAfter: Object.keys(identity.hashes).length, loadedSources,
  configuredMinimumSamples: minimumSamples,
  candidateMinimumConfidence: orchestrator.minStrategyConfidence,
  featureSchema: featureRecord.featureSchema,
  unknown: { direction: unknown[0].direction, confidence: unknown[0].confidence, candidate: null },
  observations,
  limits: 'Synthetic completed outcomes and market input; real extraction, memory query, checker and CandlePattern candidate methods. No full strategy competition, sizing, execution, fills, live bank, broker or profitability proof. Current defect reproduced; no production repair made.',
}));
process.exit(0);
