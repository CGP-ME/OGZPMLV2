'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const pin = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-pin.json')));
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const originalSettingsBytes = fs.readFileSync('config/settings.json');
for (const [name, expected] of Object.entries(pin.files)) {
  if (hash(fs.readFileSync(path.join(root, name))) !== expected) throw new Error(`Source mismatch: ${name}`);
}
// Disposable sandbox only. No real credentials, bank or host settings are used.
fs.writeFileSync('.env', 'WEBSOCKET_AUTH_TOKEN=isolated-review-token-not-real\nKRAKEN_API_KEY=isolated\nKRAKEN_API_SECRET=aXNvbGF0ZWQ=\nALPACA_API_KEY=isolated\nALPACA_API_SECRET=isolated\nBROKER_ACCOUNT_ID=independent-fixture\n');
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
ConfigLoader.load({ silent: true });
const FeatureExtractor = require(path.join(root, 'core/FeatureExtractor'));
const { UnifiedPatternMemory } = require(path.join(root, 'core/UnifiedPatternMemory'));
const { EnhancedPatternChecker } = require(path.join(root, 'core/EnhancedPatternRecognition'));
const { StrategyOrchestrator } = require(path.join(root, 'core/StrategyOrchestrator'));
const TradingLoop = require(path.join(root, 'core/TradingLoop'));
const out = { source: pin.head, assumptions: [
  'Synthetic valid OHLC and controlled canonical indicator measurements, not a natural market replay.',
  'Synthetic completed outcomes use the real recordOutcome writer; no order execution or real bank.',
  'Whole orchestrator consumer uses its public strategy API with one controlled RSI-named candidate.',
  'Only isolated settings copies are changed for the enabled/disabled control contrast.'
], config: { matching: ConfigLoader.get('internals.patternMemory.matching'), memory: ConfigLoader.get('patternMemory'), sizing: ConfigLoader.get('positionSizing.learningSizing'), featureExtraction: ConfigLoader.get('featureExtraction') }, checks: [], cases: {} };
function check(name, ok, actual) { out.checks.push({ name, pass: Boolean(ok), ...(actual === undefined ? {} : { actual }) }); }
const scope = { symbol: 'BTC-USD', brokerId: 'kraken', accountId: 'independent-fixture', accountIdSource: 'fixture', assetClass: 'crypto', executionMode: 'paper', timeframe: '15m' };
const selection = { sameDirectionOnly: true, sameStrategyOnly: false, direction: 'long', strategy: 'RSI' };
const memories = [];
function memory() { const m = new UnifiedPatternMemory(); memories.push(m); return m; }
function featuresFromMeasurements(values) {
  const [rsi, trend, atr, bb, volume, body, change, momentum, direction] = values;
  if (trend !== 0.5 || direction !== 0.5) throw new Error('This fixture only constructs neutral trend and no prior-trade bias');
  const close = 100;
  const previousClose = close / (1 + (change - 0.5) / 10);
  const ratio = volume * 2;
  const latestVolume = ratio * 1900 / (20 - ratio);
  const candles = Array.from({length: 20}, (_, i) => ({
    t: 1798800000000 + i * 900000, timeframe: '15m', symbol: 'BTC-USD',
    o: previousClose, h: previousClose + 0.5, l: previousClose - 0.5, c: previousClose, v: 100
  }));
  candles[19] = { ...candles[19], o: close - body, h: close + 0.1, l: close - 0.9, c: close, v: latestVolume };
  const indicators = { rsi: rsi * 100, rsiNormalized: rsi, trend: 'neutral', superTrendDirection: 'neutral', atrNormalized: atr, atr: atr * 5, bbPercentB: bb * 100, macd: (momentum - 0.5) * 1000, macdSignal: 0, sma200: 90 };
  const record = FeatureExtractor.extract({ indicators, candles });
  return { input: { indicators, candles }, record };
}
function train(m, producer, count = 12, wins = count, overrides = {}) {
  const record = producer.record || producer;
  const tagged = { ...scope, featureSchema: record.featureSchema, featureDefinition: record.featureDefinition };
  const signature = m.recordObservation(record.features, tagged);
  for (let i = 0; i < count; i++) {
    const pnl = i < wins ? 10 : -10;
    if (!m.recordOutcome(record.features, { ...tagged, pnl, pnlPercent: pnl / 10, holdTimeMs: 900000, exitReason: 'fixture_close', strategy: 'RSI', outcomeStatus: 'complete', tradeId: `fixture-${signature}-${i}`, direction: 'long', timestamp: Date.now(), netPnlDollars: pnl, ...overrides })) throw new Error('Fixture outcome refused');
  }
  return signature;
}
function query(m, p, overrides = {}) { return m.getConfidence(p.record.features, { ...scope, featureSchema: p.record.featureSchema, ...overrides }, selection); }
function checker(m) { const c = new EnhancedPatternChecker(); c.memory = m; return c; }
function reportPattern(m, p) { return checker(m).analyzePatterns({ ...scope, featureRecord: p.record }); }
function consumer(m, p, patterns = reportPattern(m,p)) {
  const o = new StrategyOrchestrator({ mtfBaseTimeframe: '15m' });
  for (const s of [...o.registeredStrategies]) o.removeStrategy(s.name);
  o.registerStrategy({ name: 'RSI', evaluate: () => ({ direction: 'buy', confidence: 0.9, timeframe: '15m', reason: 'Controlled independent consumer input' }) });
  const mtf = o.captureDecisionMtf(scope.symbol, p.input.candles.at(-1));
  const r = o.evaluate(p.input.indicators, patterns, null, p.input.candles, { ...scope, price: 100, patternScope: scope, patternMemory: m, mtf });
  return { action: r.action, direction: r.direction, confidence: r.confidence, winnerStrategy: r.winnerStrategy, sizingMultiplier: r.sizingMultiplier, sizingContributors: r.sizingContributors, learningSnapshot: r.learningSnapshot, filteredResults: r.filteredResults, unavailableStrategies: r.unavailableStrategies };
}
function enableSizing(enabled) {
  const settings = JSON.parse(fs.readFileSync('config/settings.json'));
  settings.positionSizing.learningSizing.enabled = enabled;
  fs.writeFileSync('config/settings.json', JSON.stringify(settings));
  ConfigLoader.load({ force: true, silent: true });
}
try {
  const warpA = featuresFromMeasurements([0.2,0.5,0.5,0.8,0.8,0.8,0.5,0.5,0.5]);
  const warpB = featuresFromMeasurements([0.2,0.5,0.8,0.8,0.8,0.5,0.5,0.5,0.5]);
  out.producers = { warpA, warpB };
  check('Two actual feature records are available under one definition', [warpA,warpB].every(p => p.record.available && p.record.featureSchema === warpA.record.featureSchema));
  const warpMemory = memory(); const warpSignature = train(warpMemory, warpA);
  const warpResult = query(warpMemory, warpB);
  out.cases.crossCoordinate = { storedSignature: warpSignature, exactStatsForQuery: warpMemory.getPatternStats(warpB.record.features, {...scope,featureSchema:warpB.record.featureSchema}), result: warpResult, similar: warpMemory.findSimilarPatterns({...scope,featureSchema:warpB.record.featureSchema,features:warpB.record.features}), checker: reportPattern(warpMemory,warpB) };
  check('Distinct volatility/body producer coordinates take fuzzy path', warpResult?.source === 'dtw_success' && out.cases.crossCoordinate.exactStatsForQuery === null, warpResult);
  check('Cross-coordinate repetition receives similarity one within floating-point tolerance', Math.abs(warpResult?.similarity - 1) < 1e-12, warpResult?.similarity);
  out.cases.boundaries = {
    otherSchema: query(warpMemory, warpB, {featureSchema: 'different-schema'}),
    otherScope: query(warpMemory, warpB, {accountId: 'another-fixture-account'}),
    missingSchema: query(warpMemory, warpB, {featureSchema: null}),
    exactStored: query(warpMemory,warpA),
    empty: query(memory(),warpB)
  };
  check('Scope/schema/empty boundaries return no learned evidence', ['otherSchema','otherScope','missingSchema','empty'].every(k=>out.cases.boundaries[k] === null));
  check('Exact stored vector remains exact', out.cases.boundaries.exactStored?.source === 'learned_success' && out.cases.boundaries.exactStored?.similarity === 1);
  out.cases.consumerDisabled = consumer(warpMemory,warpB);
  check('Current customer-disabled learned sizing remains neutral', out.cases.consumerDisabled.sizingContributors?.learningMultiplier === 1 && out.cases.consumerDisabled.learningSnapshot?.sizingQualification?.reason === 'disabled_by_customer_setting', out.cases.consumerDisabled);
  enableSizing(true);
  out.cases.consumerEnabledBeforeObservation = consumer(warpMemory,warpB);
  check('Enabled isolated consumer qualifies fuzzy completed evidence', out.cases.consumerEnabledBeforeObservation.sizingContributors?.learningMultiplier === 2, out.cases.consumerEnabledBeforeObservation);
  check('Enabled control does not change direction/ranking confidence', out.cases.consumerEnabledBeforeObservation.action === out.cases.consumerDisabled.action && out.cases.consumerEnabledBeforeObservation.confidence === out.cases.consumerDisabled.confidence);
  const broadcast = [];
  const c = checker(warpMemory);
  const loop = new TradingLoop({ config: scope, patternChecker: c, regimeDetection: ConfigLoader.get('regimeDetection'), broadcastPatternAnalysis: patterns => broadcast.push(structuredClone(patterns)) });
  const gathered = loop._gatherData(100, { fibonacciDetector: null }, scope.symbol, { symbol: scope.symbol, volume: warpB.input.candles.at(-1).v }, '15m', { indicators: structuredClone(warpB.input.indicators), priceHistory: structuredClone(warpB.input.candles), structure: null, regimeInputContext: { timeframe: '15m' } });
  const after = query(warpMemory,warpB);
  out.cases.actualGatherThenConsumer = { patternScope: loop._patternScope(scope.symbol,'15m'), broadcast, gathered: { featureRecord: gathered.featureRecord, patterns: gathered.patterns }, after, consumer: consumer(warpMemory,warpB,gathered.patterns) };
  check('Actual gather records current observation before sizing', after?.source === 'insufficient_data' && after?.stats?.completedEvidence?.sampleCount === 0, after);
  check('Gather-before-sizing prevents unrelated fuzzy completed outcomes sizing this new current signature', out.cases.actualGatherThenConsumer.consumer.sizingContributors?.learningMultiplier === 1 && out.cases.actualGatherThenConsumer.consumer.learningSnapshot?.sizingQualification?.reason === 'insufficient_completed_outcomes', out.cases.actualGatherThenConsumer.consumer);
  const sparse = memory(); train(sparse, warpA, 2);
  out.cases.sparse = query(sparse,warpB);
  check('Below current fuzzy candidate minimum returns no match', out.cases.sparse === null);
  enableSizing(false);
} catch (error) {
  out.failure = { message: error.message, stack: error.stack };
} finally {
  fs.writeFileSync('config/settings.json', originalSettingsBytes);
  for (const m of memories) clearInterval(m._saveTimer);
  const singleton = require(path.join(root,'core/UnifiedPatternMemory')).getInstance(); clearInterval(singleton._saveTimer);
  out.loadedSources = Object.keys(require.cache).filter(p => p.startsWith(root + '/') && !p.includes('/node_modules/') && !p.includes('/independent/')).sort().map(p => ({path:path.relative(root,p),sha256:hash(fs.readFileSync(p))}));
  out.summary = {checks:out.checks.length, failed:out.checks.filter(x=>!x.pass).length, completed:!out.failure};
  process.stdout.write('\nINDEPENDENT_RESULT=' + JSON.stringify(out) + '\n');
  process.exit(out.failure || out.summary.failed ? 1 : 0);
}
