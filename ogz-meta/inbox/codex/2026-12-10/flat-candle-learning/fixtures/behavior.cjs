'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('node:assert/strict');
const req = file => require(path.resolve(file));
req('test/helpers/require-isolation.cjs')();
const before = process.argv.includes('--before');
if (before) fs.copyFileSync(path.join(__dirname, 'FeatureExtractor-before.js'), 'core/FeatureExtractor.js');
const scratch = fs.mkdtempSync('/tmp/flat-learning-fixture-');
process.env.DOTENV_CONFIG_PATH = path.join(scratch, 'synthetic.env');
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH,
  'ALPACA_API_KEY=synthetic-offline\nALPACA_API_SECRET=synthetic-offline\nKRAKEN_API_KEY=synthetic-offline\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline\n');
process.env.PROFILE = 'paper';
const Config = req('foundation/ConfigLoader');
Config.load({ silent: true });
const Extractor = req('core/FeatureExtractor');
const { EnhancedPatternChecker } = req('core/EnhancedPatternRecognition');
const { UnifiedPatternMemory } = req('core/UnifiedPatternMemory');
const TradingLoop = req('core/TradingLoop');
const OrderExecutor = req('core/OrderExecutor');
const checker = new EnhancedPatternChecker();
const memory = checker.memory;
clearInterval(memory._saveTimer);
const scope = { symbol: 'RIOT', brokerId: 'alpaca', accountId: 'synthetic-flat-learning',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper', timeframe: '15m' };
const now = Date.now();
const candles = Array.from({ length: 120 }, (_, i) => ({ t: now - (120 - i) * 900000,
  o: 100, h: 101, l: 99, c: 100, v: 100 + i, complete: true }));
const indicators = { rsi: 35, macd: -0.2, macdSignal: -0.1, atr: 1,
  trend: 'downtrend', superTrendDirection: 'downtrend', atrPercent: 1, bbPercentB: 25 };
const full = Extractor.extract({ indicators, candles });
const flatCandles = structuredClone(candles);
Object.assign(flatCandles.at(-1), { o: 100, h: 100, l: 100, c: 100 });
const flat = Extractor.extract({ indicators, candles: flatCandles });
const executor = new OrderExecutor({ config: { tradingMode: 'PAPER' }, patternChecker: checker });
const ctx = { config: scope, patternChecker: checker, regimeDetection: Config.get('regimeDetection'),
  broadcastPatternAnalysis() {} };
const loop = new TradingLoop(ctx);
const gathered = loop._gatherData(100, { fibonacciDetector: null }, scope.symbol,
  { timestamp: now, volume: 219 }, scope.timeframe,
  { priceHistory: flatCandles, indicators: { ...indicators }, structure: null });
const trade = { ...scope, orderId: 'fixture-flat-long', entryStrategy: 'EMATrend',
  patterns: structuredClone(gathered.patterns) };
const completed = { tradeId: trade.orderId, outcomeStatus: 'complete', direction: 'long',
  closedAt: now, netPnlDollars: -2, netPnlPercent: -1, holdMs: 900000,
  exitReason: 'fixture_close', strategy: 'EMATrend' };
const result = { before, full, flat, gatheredPatterns: gathered.patterns,
  loadedExtractorSha256: crypto.createHash('sha256').update(fs.readFileSync('core/FeatureExtractor.js')).digest('hex') };
assert.equal(full.available, true);
assert.equal(full.features.length, 9);
if (before) {
  assert.equal(flat.available, false);
  assert.deepEqual(flat.unavailableFields, ['priceAction']);
  assert.equal(executor._recordClosedTradePatternOutcome(trade, completed), false);
  result.recorded = memory.stats.outcomes;
  assert.equal(result.recorded, 0);
} else {
  assert.equal(flat.available, true);
  assert.equal(flat.status, 'partial');
  assert.deepEqual(flat.unavailableFields, ['priceAction']);
  assert.deepEqual(flat.features, full.features.filter((_, i) => i !== 5));
  assert.deepEqual(flat.labels, full.labels.filter(label => label !== 'priceAction'));
  assert.deepEqual(flat.featureDefinition.labels, flat.labels);
  assert.equal(flat.featureDefinition.unavailableFeatures.priceAction, 'zero_candle_range');
  assert.notEqual(flat.featureSchema, full.featureSchema);
  const fullScope = { ...scope, featureSchema: full.featureSchema, featureDefinition: full.featureDefinition };
  const flatScope = { ...scope, featureSchema: flat.featureSchema, featureDefinition: flat.featureDefinition };
  for (let i = 0; i < 20; i++) assert(memory.recordOutcome(full.features, { ...fullScope,
    outcomeStatus: 'complete', tradeId: `full-${i}`, direction: 'long', netPnlDollars: 1,
    pnl: 1, pnlPercent: 1, holdTimeMs: 900000, exitReason: 'fixture_close', strategy: 'EMATrend', timestamp: now }));
  assert.equal(memory.getConfidence(full.features, fullScope).source, 'learned_success');
  assert.equal(memory.getConfidence(flat.features, flatScope).source, 'insufficient_data');
  const similar = memory.findSimilarPatterns({ ...flatScope, features: flat.features });
  assert(similar.every(match => match.featureSchema === flat.featureSchema));
  for (const [index, direction] of ['long', 'short'].entries()) {
    const id = `flat-${direction}`;
    assert(executor._recordClosedTradePatternOutcome({ ...trade, orderId: id }, { ...completed,
      tradeId: id, direction, netPnlDollars: index ? 3 : -2, netPnlPercent: index ? 1.5 : -1 }));
  }
  const flatPattern = Object.values(memory.patterns).find(p => p.featureSchema === flat.featureSchema);
  assert.equal(flatPattern.outcomes.length, 2);
  assert.deepEqual(flatPattern.outcomes.map(o => [o.tradeId, o.direction, o.netPnlDollars]),
    [['flat-long', 'long', -2], ['flat-short', 'short', 3]]);
  assert.deepEqual(flatPattern.features, flat.features);
  assert.equal(memory.getPatternStats(full.features, fullScope).wins, 20);
  const partialBefore = memory.stats.outcomes;
  assert.equal(executor._recordClosedTradePatternOutcome(trade, null), false);
  assert.equal(memory.stats.outcomes, partialBefore);
  const malformed = [
    { h: 99, l: 101 }, { o: 102 }, { c: 98 }, { h: NaN }, { c: Infinity },
    { o: null }, { o: 0, h: 0, l: 0, c: 0 }, { o: -1, h: -1, l: -1, c: -1 }
  ];
  for (const change of malformed) {
    const bad = structuredClone(candles);
    Object.assign(bad.at(-1), change);
    assert.equal(Extractor.extract({ indicators, candles: bad }).available, false, JSON.stringify(change));
  }
  for (const change of [{ rsi: null }, { rsi: Infinity }, { atrPercent: null }, { macd: null }]) {
    assert.equal(Extractor.extract({ indicators: { ...indicators, ...change }, candles: flatCandles }).available, false);
  }
  const aliases = flatCandles.map(c => ({ timestamp: c.t, open: c.o, high: c.h, low: c.l,
    close: c.c, volume: c.v, complete: true }));
  assert.deepEqual(Extractor.extract({ indicators, candles: aliases }).features, flat.features);
  assert.equal(Extractor.extract({ indicators, candles: aliases }).featureSchema, flat.featureSchema);
  memory.saveOrThrow();
  const reloaded = new UnifiedPatternMemory();
  clearInterval(reloaded._saveTimer);
  assert.deepEqual(reloaded.patterns, memory.patterns);
  const beforeScope = memory.storagePath;
  const backtestScope = { ...flatScope, executionMode: 'backtest' };
  memory.switchSessionScope(backtestScope, { reason: 'fixture_harvest_only' });
  assert.notEqual(memory.storagePath, beforeScope);
  assert.equal(memory.getConfidence(flat.features, backtestScope), null);
  assert(memory.recordOutcome(flat.features, { ...backtestScope, outcomeStatus: 'complete',
    tradeId: 'harvest-flat', direction: 'short', netPnlDollars: 1, pnl: 1, pnlPercent: 1,
    holdTimeMs: 900000, exitReason: 'fixture_close', strategy: 'EMATrend', timestamp: now }));
  memory.saveOrThrow();
  const harvested = JSON.parse(fs.readFileSync(memory.storagePath, 'utf8'));
  assert.deepEqual(harvested.patterns, memory.patterns);
  assert.deepEqual(Object.values(harvested.patterns).flatMap(pattern => pattern.outcomes).map(row => row.tradeId), ['harvest-flat']);
  result.recorded = { flat: flatPattern.outcomes, full: 20, harvest: memory.stats.outcomes };
  result.persistence = { paper: beforeScope, backtest: memory.storagePath, reloaded: true, harvestSnapshotMatches: true };
  result.invalidCases = malformed.length + 4;
}
console.log('FLAT_LEARNING_RESULT=' + JSON.stringify(result));
process.exit(0);
