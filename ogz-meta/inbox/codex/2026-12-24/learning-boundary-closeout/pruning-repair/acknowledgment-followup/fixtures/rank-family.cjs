'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
require(path.join(process.cwd(), 'test/helpers/require-isolation.cjs'))();
const settingsPath = path.join(process.cwd(), 'config/settings.json');
const settings = JSON.parse(fs.readFileSync(settingsPath));
const originalPolicy = { patternMemory: structuredClone(settings.patternMemory),
  learningSizing: structuredClone(settings.positionSizing.learningSizing) };
settings.patternMemory.persistToDisk = false;
settings.launchProfiles.paper.strategies.soloFilter = ['EMASMACrossover'];
fs.writeFileSync(settingsPath, JSON.stringify(settings));
process.env.PROFILE = 'paper';
for (const key of ['ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET', 'WEBSOCKET_AUTH_TOKEN']) {
  process.env[key] = 'synthetic-pruning-repair';
}
const C = require(path.join(process.cwd(), 'foundation/ConfigLoader'));
C.load({ role: 'bot', loadDotenv: false, silent: true });
const { UnifiedPatternMemory } = require(path.join(process.cwd(), 'core/UnifiedPatternMemory'));
const { StrategyOrchestrator } = require(path.join(process.cwd(), 'core/StrategyOrchestrator'));
const IndicatorEngine = require(path.join(process.cwd(), 'core/indicators/IndicatorEngine'));
const FeatureExtractor = require(path.join(process.cwd(), 'core/FeatureExtractor'));
const { RegimeDetector } = require(path.join(process.cwd(), 'core/RegimeDetector'));
const scope = { symbol: 'TSLA', timeframe: '15m', brokerId: 'alpaca', accountId: 'synthetic-pruning-repair',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper' };
const checks = [], cases = [], memories = [];
function check(name, actual, expected) {
  let passed = true;
  try { assert.deepEqual(actual, expected); } catch { passed = false; }
  checks.push({ name, actual, expected, passed });
}
function configure(change) {
  const next = JSON.parse(fs.readFileSync(settingsPath)); change(next);
  fs.writeFileSync(settingsPath, JSON.stringify(next));
  C.load({ role: 'bot', loadDotenv: false, silent: true, force: true });
}
function memory() { const m = new UnifiedPatternMemory(); memories.push(m); return m; }
function seed(m, feature, wins = 10, count = 10) {
  assert(feature.available);
  for (let i = 0; i < count; i++) {
    const pnl = i < wins ? 1 : -1;
    assert(m.recordOutcome(feature.features, { ...scope, featureSchema: feature.featureSchema,
      featureDefinition: feature.featureDefinition, pnl, pnlPercent: pnl, netPnlDollars: pnl,
      holdTimeMs: 900000, exitReason: 'synthetic-close', strategy: 'EMASMACrossover',
      timestamp: Date.now() - i - 1000, tradeId: `synthetic-${memories.indexOf(m)}-${m.stats.outcomes}-${i}`,
      direction: 'long', outcomeStatus: 'complete' }));
  }
}
function observe(m, f) { return m.recordObservation(f.features, { ...scope,
  featureSchema: f.featureSchema, featureDefinition: f.featureDefinition }); }
function rows(m) { return Object.values(m.patterns).map(p => ({ signature: p.signature,
  status: p.status, firstSeen: p.firstSeen, lastSeen: p.lastSeen, wins: p.wins, losses: p.losses })); }
function variant(f, value) { return { ...f, features: f.features.map((v, i) => i === 0 ? value : v) }; }
function wave() {
  const end = Date.now() - 900000;
  return Array.from({ length: 300 }, (_, i) => {
    const price = (i < 210 ? 200 - i * .25 : 147.5 + (i - 210) * 1.5) / 10;
    const t = end + (i - 299) * 900000;
    return { ...scope, t, etime: t + 900000, o: price, h: price + .01, l: price - .01,
      c: price, v: 10000, historyComplete: true };
  });
}
function evaluate(history, m = null) {
  const orch = new StrategyOrchestrator({ mtfBaseTimeframe: '15m' });
  for (let i = 199; i < history.length; i++) {
    const h = history.slice(0, i + 1);
    const engine = new IndicatorEngine({ ...C.get('indicators.engine'), ...C.get('internals.indicators.engine'),
      symbol: scope.symbol, tf: scope.timeframe });
    engine.updateCandles(h);
    const indicators = engine.getSnapshot().indicators;
    indicators.trend = indicators.superTrendDirection ?? null;
    h.forEach(c => orch.ingestMarketCandle(scope.symbol, c));
    const mtf = orch.captureDecisionMtf(scope.symbol, h.at(-1));
    const detected = new RegimeDetector(C.get('regimeDetection')).detect(indicators, h,
      { timeframe: scope.timeframe, atrPeriod: engine.config.atrPeriod });
    const regime = { currentRegime: detected.regime, confidence: detected.confidence,
      parameters: detected.details, input: detected.input };
    const feature = FeatureExtractor.extract({ indicators, candles: h });
    const patterns = feature.available ? [{ ...feature, name: 'synthetic-feature-observation', confidence: .75 }] : [];
    const row = orch.evaluate(indicators, patterns, regime, h, { price: h.at(-1).c, timeframe: scope.timeframe,
      symbol: scope.symbol, mtf, patternMemory: m, patternScope: scope });
    if (row.winnerStrategy === 'EMASMACrossover' && row.direction === 'buy') return { row, feature, history: h };
  }
  throw new Error('Current registered EMA did not produce the intended synthetic entry');
}
function selection(r) { return { strategy: r.row.winnerStrategy, direction: r.row.direction,
  confidence: r.row.confidence, sizingMultiplier: r.row.sizingMultiplier,
  learningSnapshot: r.row.learningSnapshot, sizingContributors: r.row.sizingContributors }; }
function fourStatuses(feature) {
  const m = memory();
  const realNow = Date.now; let now = realNow(); Date.now = () => now;
  try {
    seed(m, variant(feature, .11), 10); now++;
    seed(m, variant(feature, .22), 5); now++;
    observe(m, variant(feature, .33)); now++;
    seed(m, variant(feature, .44), 0);
  } finally { Date.now = realNow; }
  assert.deepEqual(rows(m).map(p => p.status), ['promoted', 'neutral', 'learning', 'quarantined']);
  return m;
}

async function main() {
  const ordinary = evaluate(wave());
  const feature = ordinary.feature;
  for (const cap of [1, 2, 3, 4]) {
    configure(s => { s.patternMemory.maxPatterns = 10000; });
    const m = fourStatuses(feature), before = rows(m);
    configure(s => { s.patternMemory.maxPatterns = cap; });
    m.prune();
    check(`priority_cap_${cap}`, rows(m).map(p => p.status), ['promoted', 'neutral', 'learning', 'quarantined'].slice(0, cap));
    cases.push({ name: `priority_cap_${cap}`, before, after: rows(m) });
  }
  configure(s => { s.patternMemory.maxPatterns = 10000; });
  const recency = memory();
  const realNow = Date.now; const base = realNow();
  Date.now = () => base - 1000; const older = observe(recency, variant(feature, .51));
  Date.now = () => base; const newer = observe(recency, variant(feature, .52)); Date.now = realNow;
  configure(s => { s.patternMemory.maxPatterns = 1; }); recency.prune();
  check('same_rank_recency', rows(recency).map(p => p.signature), [newer]);
  cases.push({ name: 'same_rank_recency', older, newer, retained: rows(recency) });

  configure(s => { s.patternMemory.maxPatterns = 10000; });
  const age = memory(), maxAge = C.get('patternMemory.maxAgeDays') * 86400000;
  const expectedAge = [], removedAge = [];
  try {
    Date.now = () => base - maxAge - 1; removedAge.push(observe(age, variant(feature, .61)));
    Date.now = () => base - maxAge; expectedAge.push(observe(age, variant(feature, .62)));
    Date.now = () => base - maxAge - 1; seed(age, variant(feature, .63));
    Date.now = () => base; expectedAge.push(observe(age, variant(feature, .63)));
    Date.now = () => base - maxAge * 2 - 1; seed(age, variant(feature, .64));
    removedAge.push(Object.keys(age.patterns).at(-1));
    Date.now = () => base - maxAge * 2; seed(age, variant(feature, .65));
    expectedAge.push(Object.keys(age.patterns).at(-1));
    Date.now = () => base; const before = rows(age); age.prune();
    check('age_boundaries_and_dense_recent', rows(age).map(p => p.signature).sort(), expectedAge.sort());
    cases.push({ name: 'age_boundaries_and_dense_recent', maxAge, before, retained: rows(age), removedAge });
  } finally { Date.now = realNow; }

  for (const trigger of ['observation', 'outcome', 'pruneAndSave']) {
    configure(s => { s.patternMemory.maxPatterns = 10000; });
    const m = fourStatuses(feature), before = rows(m);
    configure(s => { s.patternMemory.maxPatterns = 1; });
    let returned;
    if (trigger === 'observation') returned = observe(m, variant(feature, .71));
    else if (trigger === 'outcome') returned = m.recordOutcome(variant(feature, .72).features, {
      ...scope, featureSchema: feature.featureSchema, featureDefinition: feature.featureDefinition,
      pnl: 1, pnlPercent: 1, holdTimeMs: 900000, exitReason: 'synthetic-close', strategy: 'EMASMACrossover',
      timestamp: Date.now(), tradeId: 'capacity-refusal', direction: 'long', outcomeStatus: 'complete', netPnlDollars: 1 });
    else returned = m.pruneAndSave();
    if (trigger !== 'pruneAndSave') check(`runtime_${trigger}_retained_acknowledgment`, returned, trigger === 'observation' ? null : false);
    check(`runtime_${trigger}`, rows(m).map(p => p.status), ['promoted']);
    if (trigger === 'pruneAndSave') check('persistence_disabled_receipt', returned,
      { success: true, skipped: true, reason: 'pattern persistence disabled' });
    cases.push({ name: `runtime_${trigger}`, before, after: rows(m), returned });
  }

  configure(s => { s.patternMemory.maxPatterns = 10000; });
  const unknown = memory();
  seed(unknown, variant(feature, .81), 5); observe(unknown, variant(feature, .82));
  seed(unknown, variant(feature, .83), 0); const unknownSignature = observe(unknown, variant(feature, .84));
  const snapshot = { version: 2, patterns: unknown.patterns, stats: { ...unknown.stats } };
  snapshot.patterns[unknownSignature].status = 'synthetic-unknown-status';
  snapshot.patterns[unknownSignature].lastSeen = Date.now() + 1000;
  const syntheticPath = path.join(unknown.dataDir, 'synthetic-unknown-status.json');
  fs.mkdirSync(unknown.dataDir, { recursive: true }); fs.writeFileSync(syntheticPath, JSON.stringify(snapshot));
  const loaded = memory(); const loadResult = loaded._loadFromPathOrThrow(syntheticPath);
  configure(s => { s.patternMemory.maxPatterns = 2; }); loaded.prune();
  check('existing_unknown_rank_behavior', rows(loaded).map(p => p.status), ['neutral', 'synthetic-unknown-status']);
  cases.push({ name: 'existing_unknown_rank_behavior', loadResult, retained: rows(loaded),
    limit: 'Synthetic existing-reader acceptance only; no validation/migration repair is claimed.' });

  configure(s => { s.patternMemory.maxPatterns = 10000; s.positionSizing.learningSizing.enabled = true; });
  const consumer = memory(); seed(consumer, feature); seed(consumer, variant(feature, .01), 5);
  const consumerBefore = evaluate(ordinary.history, consumer);
  check('before_prune_qualified_sizing', consumerBefore.row.sizingContributors.learningMultiplier, 2);
  configure(s => { s.patternMemory.maxPatterns = 1; }); consumer.prune();
  const consumerAfter = evaluate(ordinary.history, consumer);
  check('after_prune_qualified_sizing', consumerAfter.row.sizingContributors.learningMultiplier, 2);
  check('selected_strategy_preserved', [consumerAfter.row.winnerStrategy, consumerAfter.row.direction, consumerAfter.row.confidence],
    [consumerBefore.row.winnerStrategy, consumerBefore.row.direction, consumerBefore.row.confidence]);
  configure(s => { s.positionSizing.learningSizing.enabled = false; });
  const disabled = evaluate(ordinary.history, consumer);
  check('disabled_sizing_preserved', disabled.row.sizingContributors.learningMultiplier, 1);
  cases.push({ name: 'actual_indicator_sizing_consumer', feature, before: selection(consumerBefore),
    after: selection(consumerAfter), disabled: selection(disabled) });

  configure(s => { s.patternMemory.maxPatterns = 10000; });
  const timer = fourStatuses(feature);
  configure(s => { s.patternMemory.maxPatterns = 3; s.patternMemory.persistToDisk = true;
    s.patternMemory.saveIntervalMs = 20; });
  timer.refreshPersistenceSchedule();
  await new Promise(resolve => setTimeout(resolve, 65));
  const saved = JSON.parse(fs.readFileSync(timer.storagePath));
  check('actual_timer_retention', rows(timer).map(p => p.status), ['promoted', 'neutral', 'learning']);
  check('timer_persisted_retention', Object.values(saved.patterns).map(p => p.status), ['promoted', 'neutral', 'learning']);
  configure(s => { s.patternMemory.persistToDisk = false; }); timer.refreshPersistenceSchedule();
  const restored = memory();
  check('restored_retention', rows(restored).map(p => p.status), ['promoted', 'neutral', 'learning']);
  const restoredEvidence = restored.getConfidence(variant(feature, .11).features, { ...scope, featureSchema: feature.featureSchema });
  check('restored_promoted_outcomes', [restoredEvidence?.source, restoredEvidence?.stats?.totalTrades], ['learned_success', 10]);
  cases.push({ name: 'actual_timer_save_and_restore', savedStatuses: Object.values(saved.patterns).map(p => p.status),
    restored: rows(restored), restoredEvidence });

  configure(s => { s.patternMemory.maxPatterns = 10000; s.patternMemory.persistToDisk = false;
    s.positionSizing.learningSizing.enabled = false; });
  for (const m of memories) await m.cleanup();
  const failed = checks.filter(c => !c.passed);
  fs.writeSync(1, 'RESULT ' + JSON.stringify({ originalPolicy, checks, cases, failedCount: failed.length,
    limits: ['No real bank, live runtime, broker order or customer proof.',
      'Snapshot compatibility and crash-window durability are unchanged and are not accepted by this test.',
      'Synthetic statuses/outcomes and low caps test mechanism; profitable retention or calibrated learning is not claimed.'] }) + '\n');
  process.exitCode = failed.length ? 1 : 0;
}
main().then(() => process.exit(process.exitCode || 0), error => { console.error(error.stack); process.exit(2); });
