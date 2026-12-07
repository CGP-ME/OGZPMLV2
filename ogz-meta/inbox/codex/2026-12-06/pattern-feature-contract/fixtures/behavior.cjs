'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const req = name => require(path.resolve(name));
req('test/helpers/require-isolation.cjs')();
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
let sourceIdentity = null;
if (process.argv[2]) {
  const source = req(process.argv[2]);
  for (const [f, text] of Object.entries(source.overlays)) fs.writeFileSync(f, text);
  for (const [f, hash] of Object.entries(source.hashes)) assert.equal(sha(f), hash, f);
  sourceIdentity = { tree: source.tree, verifiedPaths: Object.keys(source.hashes).length };
}
const scratch = fs.mkdtempSync('/tmp/pattern-feature-contract-');
process.env.DOTENV_CONFIG_PATH = path.join(scratch, 'synthetic.env');
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH,
  'ALPACA_API_KEY=synthetic-offline-key\nALPACA_API_SECRET=synthetic-offline-secret\nKRAKEN_API_KEY=synthetic-offline-key\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline-token\n');
process.env.PROFILE = 'paper';
const Config = req('foundation/ConfigLoader');
Config.load({ silent: true });
const Extractor = req('core/FeatureExtractor');
const { EnhancedPatternChecker } = req('core/EnhancedPatternRecognition');
const { UnifiedPatternMemory } = req('core/UnifiedPatternMemory');
const TradingLoop = req('core/TradingLoop');
const OrderExecutor = req('core/OrderExecutor');
const TRAI = req('core/TRAIDecisionModule');
const TRAICore = req('core/trai_core');
const { StrategyOrchestrator } = req('core/StrategyOrchestrator');
const checker = new EnhancedPatternChecker();
const memory = checker.memory;
clearInterval(memory._saveTimer);
const observations = [];
const scope = { symbol: 'MARA', brokerId: 'alpaca', accountId: 'synthetic-feature-account',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper', timeframe: '1m' };
const now = Date.now();
const candles = Array.from({ length: 120 }, (_, i) => {
  const close = 100 - i * 0.02;
  return { t: now - (120 - i) * 60000, o: close + 0.01, h: close + 0.05,
    l: close - 0.04, c: close, v: 1000 + i, symbol: scope.symbol, timeframe: '1m' };
});
Object.assign(candles.at(-1), { o: 97.5, c: 97.6, h: 97.62, l: 97.1 });
const indicators = { rsi: 35, macd: -0.2, macdSignal: -0.1, atr: 1,
  trend: 'downtrend', superTrendDirection: 'downtrend', atrPercent: 100 / candles.at(-1).c,
  bbPercentB: 25, bbWidth: 0.01 };
const record = Extractor.extract({ indicators, candles });
assert.equal(record.available, true);
const query = { ...scope, featureSchema: record.featureSchema };
const outcome = { ...scope, outcomeStatus: 'complete', direction: 'long',
  netPnlDollars: 1, pnl: 1, pnlPercent: 1, holdTimeMs: 60000,
  exitReason: 'fixture_close', strategy: 'Fixture', timestamp: now };
assert.equal(Object.keys(memory.patterns).length, 0);

// Historical records with unknown definitions remain intact but cannot answer
// a classified decision query, even when all nine numbers match exactly.
for (let i = 0; i < 20; i++) assert(memory.recordOutcome(record.features, { ...outcome, tradeId: `legacy-${i}` }));
const legacyBefore = memory.patterns;
assert.equal(memory.getConfidence(record.features, query), null);
assert.equal(memory.getConfidence(record.features, scope), null);
assert.deepEqual(memory.findSimilarPatterns({ ...query, features: record.features }), []);
assert.equal(memory.getStats().unclassifiedFeatures, 1);
observations.push({ name: 'unclassified-history-preserved-and-excluded', records: 1, outcomes: 20 });

// A different explicit definition also cannot satisfy exact or fuzzy matching.
const incompatible = { ...scope, featureSchema: 'fixture-incompatible-layout-v0',
  featureDefinition: { version: 'fixture-incompatible-layout-v0' } };
for (let i = 0; i < 20; i++) assert(memory.recordOutcome(record.features,
  { ...outcome, ...incompatible, tradeId: `incompatible-${i}` }));
assert.equal(memory.getConfidence(record.features, query), null);
assert.equal(memory.findSimilarPatterns({ ...query, features: record.features }).length, 0);
observations.push({ name: 'different-definition-cannot-match-identical-numbers', outcomes: 20 });

// Actual intake, detector, memory checker, recorder and maturity readback.
const broadcasts = [];
const ctx = { config: scope, patternChecker: checker, regimeDetection: Config.get('regimeDetection'),
  broadcastPatternAnalysis: (...args) => broadcasts.push(args) };
const loop = new TradingLoop(ctx);
const gathered = loop._gatherData(candles.at(-1).c, { fibonacciDetector: null }, scope.symbol,
  { timestamp: now, volume: candles.at(-1).v }, scope.timeframe,
  { priceHistory: candles, indicators: { ...indicators }, structure: null });
assert(gathered.patterns.some(p => p.name === 'hammer'));
assert(gathered.patterns.some(p => p.name === 'Learning Pattern'));
for (const p of gathered.patterns) {
  assert.deepEqual(p.features, record.features);
  assert.equal(p.featureSchema, record.featureSchema);
  assert.deepEqual(p.featureDefinition, record.featureDefinition);
}
assert.equal(broadcasts.length, 1);
assert.equal(memory.getConfidence(record.features, query).source, 'insufficient_data');
observations.push({ name: 'production-intake-shares-one-measurement', patterns: gathered.patterns,
  readback: memory.getPatternStats(record.features, query) });

// The completed-position writer carries the entry definition with its values.
const executor = new OrderExecutor({ config: { tradingMode: 'PAPER' }, patternChecker: checker });
const entry = { ...scope, orderId: 'fixture-entry', entryStrategy: 'CandlePattern',
  patterns: structuredClone(gathered.patterns) };
function complete(id, direction = 'long') {
  return executor._recordClosedTradePatternOutcome({ ...entry, orderId: id }, {
    tradeId: id, outcomeStatus: 'complete', direction, closedAt: now,
    netPnlDollars: 1, netPnlPercent: 1, holdMs: 60000,
    exitReason: 'fixture_close', strategy: 'CandlePattern' });
}
for (let i = 0; i < 20; i++) assert(complete(`canonical-${i}`, i % 2 ? 'short' : 'long'));
assert.equal(memory.getConfidence(record.features, query).source, 'learned_success');
const nearby = [...record.features]; nearby[0] += 0.03;
assert.equal(memory.getConfidence(nearby, query).source, 'dtw_success');
for (const changedScope of [{ symbol: 'OTHER' }, { timeframe: '5m' }, { accountId: 'other-account' }]) {
  assert.equal(memory.getConfidence(record.features, { ...query, ...changedScope }), null);
}
assert.deepEqual(Object.fromEntries(Object.entries(memory.patterns).filter(([key]) => key in legacyBefore)), legacyBefore);
observations.push({ name: 'completed-position-exact-fuzzy-and-scope', exact: memory.getConfidence(record.features, query),
  fuzzy: memory.getConfidence(nearby, query) });

// TRAI receives the original decision record rather than constructing a vector.
let traiContext;
ctx.trai = { processDecision: async (_signal, context) => { traiContext = context; return null; } };
loop._runTRAI('buy', { confidence: 0.8 }, indicators, gathered.patterns,
  { currentRegime: 'trending_down' }, candles.at(-1).c, scope.symbol, {}, scope.timeframe, gathered.featureRecord);
assert.equal(traiContext.featureRecord, gathered.featureRecord);

(async () => {
  const learnedConfidence = await TRAI.prototype.calculateConfidence.call({},
    { action: 'buy', confidence: 0.8 }, traiContext, {}, {});
  assert(learnedConfidence > 0.99);
  const traiRecord = executor._entryPatternRecordForTrai(entry);
  const traiCore = Object.create(TRAICore.prototype);
  assert.equal(traiCore.recordTradeResult({ ...scope, ...traiRecord, entry: { ...traiRecord },
    pnl: 1, pnlPercent: 1, holdTimeMs: 60000, exitReason: 'fixture_close', strategy: 'FixtureTRAI' }), true);
  assert.equal(traiCore.recordTradeResult({ ...scope, indicators, trend: 'downtrend', volatility: 0.02,
    pnl: 1, pnlPercent: 1, holdTimeMs: 60000, exitReason: 'fixture_close', strategy: 'FixtureTRAI' }), false);
  observations.push({ name: 'trai-query-and-outcome-retain-definition', learnedConfidence, traiRecord });

  // Existing shadow receipts also query with the supplied feature definition.
  const orch = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
  for (const s of [...orch.registeredStrategies]) if (s.name !== 'CandlePattern') orch.removeStrategy(s.name);
  const selection = orch.evaluate(indicators, gathered.patterns, null, candles, {
    ...scope, price: candles.at(-1).c, patternMemory: memory, patternScope: scope,
    mtf: { confluence: null, indicators: {}, candles: {} } });
  assert(JSON.stringify(selection).includes(record.featureSchema));
  assert(JSON.stringify(selection).includes('learned_success'));
  const refreshedPatterns = checker.analyzePatterns({ ...scope, featureRecord: record });
  const selected = orch.evaluate(indicators, refreshedPatterns, null, candles, {
    ...scope, price: candles.at(-1).c, patternMemory: memory, patternScope: scope,
    mtf: { confluence: null, indicators: {}, candles: {} } });
  assert.equal(selected.winnerStrategy, 'CandlePattern');
  assert(JSON.stringify(selected).includes(record.featureSchema));
  observations.push({ name: 'orchestrator-shadow-receipt', selection, selected });

  const receipt = Config.getReceipt();
  const originalRange = Config.get('featureExtraction.macdDeltaRange');
  const changed = Config.saveSettings({ requestId: 'fixture-feature-definition-change',
    expectedRevision: receipt.settings, expectedSettingsHash: receipt.settingsHash,
    changes: { 'featureExtraction.macdDeltaRange': originalRange * 2 } });
  assert.equal(changed.success, true, JSON.stringify(changed));
  const changedRecord = Extractor.extract({ indicators, candles });
  assert.notEqual(changedRecord.featureSchema, record.featureSchema);
  assert.equal(memory.getConfidence(changedRecord.features,
    { ...scope, featureSchema: changedRecord.featureSchema }), null);
  assert(complete('closed-after-configuration-change'));
  assert.equal(memory.getPatternStats(record.features, query).wins, 22);
  assert.equal(memory.getPatternStats(changedRecord.features,
    { ...scope, featureSchema: changedRecord.featureSchema }), null);
  observations.push({ name: 'open-trade-retains-entry-definition-after-setting-change',
    oldSchema: record.featureSchema, newSchema: changedRecord.featureSchema });

  const flat = candles.map(c => ({ ...c }));
  Object.assign(flat.at(-1), { o: 97.6, h: 97.6, l: 97.6, c: 97.6 });
  const unavailable = Extractor.extract({ indicators, candles: flat });
  assert.equal(unavailable.available, false);
  assert(unavailable.unavailableFields.includes('priceAction'));
  assert.deepEqual(checker.analyzePatterns({ ...scope, featureRecord: unavailable }), []);
  observations.push({ name: 'unavailable-measurement-not-fabricated', unavailable });

  const beforeSave = memory.patterns;
  memory.saveOrThrow();
  const reloaded = new UnifiedPatternMemory(); clearInterval(reloaded._saveTimer);
  assert.deepEqual(reloaded.patterns, beforeSave);
  assert.equal(reloaded.getConfidence(record.features, query).source, 'learned_success');
  assert.equal(reloaded.getStats().unclassifiedFeatures, 1);
  observations.push({ name: 'disk-roundtrip-preserves-classified-and-historical-records', stats: reloaded.getStats() });
  const backtestScope = { ...scope, executionMode: 'backtest' };
  const switched = memory.switchSessionScope(backtestScope, { reason: 'fixture_harvest_only' });
  assert.equal(switched.mode, 'backtest');
  assert(memory.recordOutcome(record.features, { ...outcome, ...backtestScope,
    featureSchema: record.featureSchema, featureDefinition: record.featureDefinition, tradeId: 'harvest-only' }));
  assert.equal(memory.getConfidence(record.features, query), null);
  observations.push({ name: 'backtest-harvest-retains-definition-and-decision-reads-remain-disabled', switched });
  const loadedSource = Object.fromEntries(Object.keys(require.cache).filter(f => f.startsWith(process.cwd() + path.sep)
    && !f.includes('/node_modules/')).sort().map(f => [path.relative(process.cwd(), f), sha(f)]));
  console.log('FEATURE_BEHAVIOR_JSON=' + JSON.stringify({ sourceIdentity, observations, loadedSource,
    orders: 0, fills: 0, synthetic: true,
    limits: 'Actual production methods; synthetic candles, scopes and completion records. No broker calls, full replay, browser proof, or profitable-parameter claim.' }));
  process.exit(0);
})().catch(error => { console.error(error); process.exit(1); });
