'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
require(path.join(process.cwd(), 'test/helpers/require-isolation.cjs'))();

const settingsPath = path.join(process.cwd(), 'config/settings.json');
const originalSettings = JSON.parse(fs.readFileSync(settingsPath));
const settings = structuredClone(originalSettings);
settings.patternMemory.persistToDisk = false;
settings.launchProfiles.paper.strategies.soloFilter = ['EMASMACrossover'];
fs.writeFileSync(settingsPath, JSON.stringify(settings));
process.env.PROFILE = 'paper';
for (const key of ['ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET', 'WEBSOCKET_AUTH_TOKEN']) {
  process.env[key] = 'synthetic-learning-boundary';
}
const C = require(path.join(process.cwd(), 'foundation/ConfigLoader'));
C.load({ role: 'bot', loadDotenv: false, silent: true });
const { UnifiedPatternMemory } = require(path.join(process.cwd(), 'core/UnifiedPatternMemory'));
const { StrategyOrchestrator } = require(path.join(process.cwd(), 'core/StrategyOrchestrator'));
const IndicatorEngine = require(path.join(process.cwd(), 'core/indicators/IndicatorEngine'));
const FeatureExtractor = require(path.join(process.cwd(), 'core/FeatureExtractor'));
const { RegimeDetector } = require(path.join(process.cwd(), 'core/RegimeDetector'));
const scope = { symbol: 'TSLA', timeframe: '15m', brokerId: 'alpaca', accountId: 'synthetic-learning-boundary',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper' };
const rows = [];
const memories = [];
function changeSettings(change) {
  const next = JSON.parse(fs.readFileSync(settingsPath));
  change(next);
  fs.writeFileSync(settingsPath, JSON.stringify(next));
  C.load({ role: 'bot', loadDotenv: false, silent: true, force: true });
}
function memory() { const m = new UnifiedPatternMemory(); memories.push(m); return m; }
function seed(m, feature, wins = 10, count = 10, direction = 'long') {
  assert(feature.available);
  for (let i = 0; i < count; i++) {
    const pnl = i < wins ? 1 : -1;
    assert(m.recordOutcome(feature.features, { ...scope, featureSchema: feature.featureSchema,
      featureDefinition: feature.featureDefinition, pnl, pnlPercent: pnl, netPnlDollars: pnl,
      holdTimeMs: 900000, exitReason: 'synthetic-close', strategy: 'EMASMACrossover',
      timestamp: Date.now() - i - 1000, tradeId: `synthetic-${memories.indexOf(m)}-${m.stats.outcomes}-${i}`,
      direction, outcomeStatus: 'complete' }));
  }
}
function query(m, feature, overrides = {}) {
  return m.getConfidence(feature.features, { ...scope, featureSchema: feature.featureSchema, ...overrides },
    { sameDirectionOnly: true, sameStrategyOnly: false, direction: 'long', strategy: 'EMASMACrossover' });
}
function compact(result) {
  if (!result) return null;
  return { source: result.source, confidence: result.confidence, similarity: result.similarity,
    status: result.status, completedEvidence: result.stats?.completedEvidence };
}
function retained(m) {
  return Object.values(m.patterns).map(p => ({ signature: p.signature, status: p.status,
    features: p.features, lastSeen: p.lastSeen, wins: p.wins, losses: p.losses }));
}
function wave() {
  const end = Date.now() - 900000;
  return Array.from({ length: 300 }, (_, i) => {
    const price = (i < 210 ? 200 - i * .25 : 147.5 + (i - 210) * 1.5) / 10;
    const t = end + (i - 299) * 900000;
    return { ...scope, t, etime: t + 900000, o: price, h: price + .01, l: price - .01,
      c: price, v: 10000, historyComplete: true };
  });
}
// Uses current registered strategy/indicator/regime methods. The optional final
// indicator transform is explicitly a controlled DTO boundary experiment.
function evaluate(history, m = null, transform = null) {
  const orch = new StrategyOrchestrator({ mtfBaseTimeframe: '15m' });
  let last;
  for (let i = 199; i < history.length; i++) {
    const h = history.slice(0, i + 1);
    const engine = new IndicatorEngine({ ...C.get('indicators.engine'), ...C.get('internals.indicators.engine'),
      symbol: scope.symbol, tf: scope.timeframe });
    engine.updateCandles(h);
    let indicators = engine.getSnapshot().indicators;
    indicators.trend = indicators.superTrendDirection ?? null;
    if (transform && i === history.length - 1) indicators = transform(indicators);
    h.forEach(candle => orch.ingestMarketCandle(scope.symbol, candle));
    const mtf = orch.captureDecisionMtf(scope.symbol, h.at(-1));
    const detected = new RegimeDetector(C.get('regimeDetection')).detect(indicators, h,
      { timeframe: scope.timeframe, atrPeriod: engine.config.atrPeriod });
    const regime = { currentRegime: detected.regime, confidence: detected.confidence,
      parameters: detected.details, input: detected.input };
    const feature = FeatureExtractor.extract({ indicators, candles: h });
    const patterns = feature.available ? [{ ...feature, name: 'synthetic-feature-observation', confidence: .75 }] : [];
    const row = orch.evaluate(indicators, patterns, regime, h, { price: h.at(-1).c, timeframe: scope.timeframe,
      symbol: scope.symbol, mtf, patternMemory: m, patternScope: scope });
    last = { row, feature, indicators, history: h };
    if (row.winnerStrategy === 'EMASMACrossover' && row.direction === 'buy') return last;
  }
  throw new Error('Synthetic history did not produce the intended current EMA entry: ' + JSON.stringify(last?.row));
}
function selection(result) {
  return { strategy: result.row.winnerStrategy, direction: result.row.direction,
    confidence: result.row.confidence, sizingMultiplier: result.row.sizingMultiplier,
    learningSnapshot: result.row.learningSnapshot, sizingContributors: result.row.sizingContributors };
}

async function main() {
  const ordinary = evaluate(wave());
  const ordinaryMemory = memory(); seed(ordinaryMemory, ordinary.feature);
  const ordinaryDisabled = evaluate(ordinary.history, ordinaryMemory);
  assert.equal(ordinaryDisabled.row.sizingContributors.learningMultiplier, 1);
  changeSettings(s => { s.positionSizing.learningSizing.enabled = true; });
  const ordinaryEnabled = evaluate(ordinary.history, ordinaryMemory);
  assert.equal(ordinaryEnabled.row.sizingContributors.learningMultiplier, 2);
  rows.push({ case: 'actual_indicator_history_exact_control', feature: ordinary.feature,
    disabled: selection(ordinaryDisabled), enabled: selection(ordinaryEnabled) });

  const historyA = ordinary.history.map(c => ({ ...c, v: 1000 }));
  const tailA = historyA.at(-1);
  tailA.o = tailA.c - .01; tailA.h = tailA.c + .005; tailA.l = tailA.c - .015;
  const historyB = historyA.map(c => ({ ...c }));
  historyB.at(-1).v = 7600 / 19.6;
  const controlled = volatility => indicators => ({ ...indicators, rsiNormalized: .2,
    trend: 'up', atrNormalized: volatility, bb: { percentB: .2 } });
  const a = FeatureExtractor.extract({ indicators: controlled(.2)(ordinary.indicators), candles: historyA });
  const b = FeatureExtractor.extract({ indicators: controlled(.85)(ordinary.indicators), candles: historyB });
  assert.equal(a.featureSchema, b.featureSchema);
  assert.notDeepEqual(a.features, b.features);
  const matchMemory = memory(); seed(matchMemory, a);
  const swapped = compact(query(matchMemory, b));
  const near = { ...a, features: a.features.map((v, i) => i === 0 ? v + .03 : v) };
  const controls = {
    exact: compact(query(matchMemory, a)), near: compact(query(matchMemory, near)),
    accountMismatch: compact(query(matchMemory, b, { accountId: 'different-synthetic-account' })),
    timeframeMismatch: compact(query(matchMemory, b, { timeframe: '1h' })),
    schemaMismatch: compact(query(matchMemory, b, { featureSchema: 'different-synthetic-schema' })),
    missingCoordinate: compact(query(matchMemory, { ...b, features: b.features.slice(0, 8) })),
    nonfinite: compact(query(matchMemory, { ...b, features: b.features.map((v, i) => i === 2 ? NaN : v) })),
  };
  assert.equal(controls.accountMismatch, null); assert.equal(controls.timeframeMismatch, null);
  assert.equal(controls.schemaMismatch, null); assert.equal(controls.nonfinite, null);
  assert.equal(controls.missingCoordinate, null);
  const matchedEnabled = evaluate(historyB, matchMemory, controlled(.85));
  changeSettings(s => { s.positionSizing.learningSizing.enabled = false; });
  const matchedDisabled = evaluate(historyB, matchMemory, controlled(.85));
  assert.equal(matchedEnabled.row.winnerStrategy, matchedDisabled.row.winnerStrategy);
  assert.equal(matchedEnabled.row.direction, matchedDisabled.row.direction);
  assert.equal(matchedEnabled.row.confidence, matchedDisabled.row.confidence);
  rows.push({ case: 'L01_controlled_indicator_label_correspondence', a, b, result: swapped, controls,
    enabled: selection(matchedEnabled), disabled: selection(matchedDisabled),
    limit: 'RSI, trend, normalized ATR and BB fields are controlled DTO inputs; not all recomputed from these candles. Current registered EMA, extractor, UPM and sizing consumer execute.' });

  const alternate = { ...ordinary.feature, features: ordinary.feature.features.map((v, i) => i === 0 ? .01 : v) };
  changeSettings(s => { s.positionSizing.learningSizing.enabled = true; });
  const pruneMemory = memory(); seed(pruneMemory, ordinary.feature); seed(pruneMemory, alternate, 5);
  const before = retained(pruneMemory);
  const beforeConsumer = evaluate(ordinary.history, pruneMemory);
  changeSettings(s => { s.patternMemory.maxPatterns = 1; });
  pruneMemory.prune();
  const after = retained(pruneMemory);
  const afterConsumer = evaluate(ordinary.history, pruneMemory);
  assert.equal(before.length, 2); assert.equal(after.length, 1);
  rows.push({ case: 'L02_explicit_prune_and_actual_indicator_sizing', diagnosticCap: 1,
    configuredProductionCap: originalSettings.patternMemory.maxPatterns, before, after,
    beforeConsumer: selection(beforeConsumer), afterConsumer: selection(afterConsumer) });

  for (const trigger of ['observation', 'outcome', 'pruneAndSave']) {
    changeSettings(s => { s.patternMemory.maxPatterns = 10000; });
    const m = memory(); seed(m, ordinary.feature); seed(m, alternate, 5);
    const initial = retained(m);
    changeSettings(s => { s.patternMemory.maxPatterns = 1; });
    const newFeature = ordinary.feature.features.map((v, i) => i === 0 ? .99 : v);
    let returned;
    if (trigger === 'observation') returned = m.recordObservation(newFeature, { ...scope,
      featureSchema: ordinary.feature.featureSchema, featureDefinition: ordinary.feature.featureDefinition });
    else if (trigger === 'outcome') returned = m.recordOutcome(newFeature, { ...scope,
      featureSchema: ordinary.feature.featureSchema, pnl: 1, pnlPercent: 1, holdTimeMs: 1,
      exitReason: 'synthetic', strategy: 'EMASMACrossover' });
    else returned = m.pruneAndSave();
    rows.push({ case: 'L02_runtime_caller_' + trigger, before: initial, after: retained(m), returned });
    assert.equal(retained(m).length, 1);
  }
  changeSettings(s => { s.patternMemory.maxPatterns = 10000; });
  const ranks = memory();
  const rankFeatures = [.11, .22, .33, .44, .55].map(v => ({ ...ordinary.feature,
    features: ordinary.feature.features.map((value, i) => i === 0 ? v : value) }));
  seed(ranks, rankFeatures[0], 10); seed(ranks, rankFeatures[1], 5); seed(ranks, rankFeatures[2], 0);
  ranks.recordObservation(rankFeatures[3].features, { ...scope, featureSchema: ordinary.feature.featureSchema });
  await new Promise(resolve => setTimeout(resolve, 5));
  ranks.recordObservation(rankFeatures[4].features, { ...scope, featureSchema: ordinary.feature.featureSchema });
  const rankBefore = retained(ranks);
  changeSettings(s => { s.patternMemory.maxPatterns = 3; });
  ranks.prune();
  rows.push({ case: 'L02_four_produced_statuses_and_recency', before: rankBefore, after: retained(ranks) });

  changeSettings(s => { s.patternMemory.maxPatterns = 10000; });
  const timer = memory(); seed(timer, ordinary.feature); seed(timer, alternate, 5);
  changeSettings(s => { s.patternMemory.maxPatterns = 1; s.patternMemory.persistToDisk = true;
    s.patternMemory.saveIntervalMs = 20; });
  timer.refreshPersistenceSchedule();
  await new Promise(resolve => setTimeout(resolve, 65));
  const timerSaved = JSON.parse(fs.readFileSync(timer.storagePath));
  rows.push({ case: 'L02_actual_timer_callback', remaining: retained(timer),
    persistedStatuses: Object.values(timerSaved.patterns).map(p => p.status) });
  assert.equal(retained(timer).length, 1);
  changeSettings(s => { s.patternMemory.persistToDisk = false; s.patternMemory.maxPatterns = 10000;
    s.positionSizing.learningSizing.enabled = false; });
  for (const m of memories) await m.cleanup();
  fs.writeSync(1, 'RESULT ' + JSON.stringify({ initialLearningSizing: originalSettings.positionSizing.learningSizing,
    initialPatternMemory: originalSettings.patternMemory, rows,
    limits: ['Synthetic outcomes only; no private bank prevalence, runtime activation, broker fill, profitability or customer-visible proof.',
      'Low diagnostic caps exercise ordering; no evidence that the current 10000 cap binds in a real bank.',
      'Crash-window persistence, legacy-bank migration and broader custody are outside this bounded reproduction.'] }) + '\n');
}
main().then(() => process.exit(0), error => { console.error(error.stack); process.exit(1); });
