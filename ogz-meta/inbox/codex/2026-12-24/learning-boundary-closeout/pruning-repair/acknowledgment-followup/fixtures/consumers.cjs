'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const settingsPath = path.join(root, 'config/settings.json');
const originalSettings = JSON.parse(fs.readFileSync(settingsPath));
const settings = structuredClone(originalSettings);
settings.patternMemory.persistToDisk = false;
settings.launchProfiles.paper.strategies.soloFilter = ['EMASMACrossover'];
fs.writeFileSync(settingsPath, JSON.stringify(settings));
process.env.PROFILE = 'paper';
for (const key of ['ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET', 'WEBSOCKET_AUTH_TOKEN']) {
  process.env[key] = 'synthetic-retained-acknowledgment';
}
const C = require(path.join(root, 'foundation/ConfigLoader'));
C.load({ role: 'bot', loadDotenv: false, silent: true });
assert.equal(C.get('features.enableLearning'), true);
assert.equal(C.get('positionSizing.learningSizing.enabled'), false);
const { UnifiedPatternMemory, getInstance } = require(path.join(root, 'core/UnifiedPatternMemory'));
const { EnhancedPatternChecker } = require(path.join(root, 'core/EnhancedPatternRecognition'));
const TradingLoop = require(path.join(root, 'core/TradingLoop'));
const OrderExecutor = require(path.join(root, 'core/OrderExecutor'));
const TRAICore = require(path.join(root, 'core/trai_core'));
const IndicatorEngine = require(path.join(root, 'core/indicators/IndicatorEngine'));
const FeatureExtractor = require(path.join(root, 'core/FeatureExtractor'));
const scope = { symbol: 'TSLA', timeframe: '15m', brokerId: 'alpaca', accountId: 'synthetic-retained-acknowledgment',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper' };
const checks = [], cases = [], memories = [], logs = [];
for (const level of ['log', 'warn', 'error']) {
  const original = console[level].bind(console);
  console[level] = (...args) => { logs.push({ level, text: args.map(String).join(' ') }); original(...args); };
}
function check(name, actual, expected) {
  let passed = true;
  try { assert.deepEqual(actual, expected); } catch { passed = false; }
  checks.push({ name, actual, expected, passed });
}
function configure(cap) {
  const next = JSON.parse(fs.readFileSync(settingsPath));
  next.patternMemory.maxPatterns = cap;
  fs.writeFileSync(settingsPath, JSON.stringify(next));
  C.load({ role: 'bot', loadDotenv: false, silent: true, force: true });
}
const end = Date.now() - 900000;
const history = Array.from({ length: 300 }, (_, i) => {
  const p = (i < 210 ? 200 - i * .25 : 147.5 + (i - 210) * 1.5) / 10;
  const t = end + (i - 299) * 900000;
  return { ...scope, t, etime: t + 900000, o: p, h: p + .01, l: p - .01,
    c: p, v: 10000, historyComplete: true };
});
const engine = new IndicatorEngine({ ...C.get('indicators.engine'), ...C.get('internals.indicators.engine'),
  symbol: scope.symbol, tf: scope.timeframe });
engine.updateCandles(history);
const indicators = engine.getSnapshot().indicators;
indicators.volatility = indicators.atr ?? null;
indicators.trend = indicators.superTrendDirection ?? null;
const feature = FeatureExtractor.extract({ indicators, candles: history });
assert(feature.available);
const incoming = feature.features;
const other = incoming.map((value, i) => i === 0 ? .11 : value);
const metadata = { ...scope, featureSchema: feature.featureSchema, featureDefinition: feature.featureDefinition };
function outcome(index, pnl = 1) {
  return { ...metadata, pnl, pnlPercent: pnl, holdTimeMs: 60000, exitReason: 'synthetic-complete',
    strategy: 'EMASMACrossover', timestamp: Date.now(), tradeId: `synthetic-seed-${index}`,
    direction: 'long', outcomeStatus: 'complete', netPnlDollars: pnl };
}
function compactBank(m) { return Object.values(m.patterns).map(p => ({ signature: p.signature,
  status: p.status, timesSeen: p.timesSeen, wins: p.wins, losses: p.losses,
  outcomes: p.outcomes.map(o => ({ tradeId: o.tradeId, outcomeStatus: o.outcomeStatus, pnl: o.pnl })) })); }
function setup(status, same = false, cap = 1) {
  configure(10000);
  const memory = new UnifiedPatternMemory(); memories.push(memory);
  const checker = new EnhancedPatternChecker(); checker.memory = memory;
  const features = same ? incoming : other;
  const realNow = Date.now, old = realNow() - 2000;
  Date.now = () => old;
  try {
    if (status === 'learning') assert(memory.recordObservation(features, metadata));
    else if (status) {
      for (let i = 0; i < 10; i++) {
        const pnl = status === 'promoted' ? 1 : status === 'quarantined' ? -1 : i < 5 ? 1 : -1;
        assert.equal(memory.recordOutcome(features, outcome(i, pnl)), true);
      }
    }
  } finally { Date.now = realNow; }
  if (status) assert.equal(Object.values(memory.patterns)[0].status, status);
  configure(cap);
  return { memory, checker };
}
function targetStats(m) { return m.getPatternStats(incoming, metadata); }
function expectAdmission(status, same) { return same || status === null || status === 'learning' || status === 'quarantined'; }
function observationCase(status, same = false) {
  const name = `gather_${status || 'empty'}${same ? '_existing' : '_new'}`;
  const { memory, checker } = setup(status, same);
  const before = memory.getStats(), beforeBank = compactBank(memory), startLog = logs.length;
  const broadcasts = [];
  const loop = new TradingLoop({ config: scope, patternChecker: checker,
    regimeDetection: C.get('regimeDetection'), backtestFast: false,
    broadcastPatternAnalysis: (patterns, values, symbol) => broadcasts.push({ symbol, count: patterns.length }) });
  const input = { priceHistory: structuredClone(history), indicators: structuredClone(indicators),
    regimeInputContext: { timeframe: scope.timeframe, atrPeriod: engine.config.atrPeriod },
    structure: engine.getRawState().sr };
  let result = null, error = null;
  try { result = loop._gatherData(history.at(-1).c, { fibonacciDetector: null }, scope.symbol,
    { timestamp: history.at(-1).t, volume: history.at(-1).v }, scope.timeframe, input); }
  catch (caught) { error = caught.message; }
  const after = memory.getStats(), retained = targetStats(memory), admitted = expectAdmission(status, same);
  const patterns = result?.patterns.map(p => ({ name: p.name, featureCount: p.features?.length,
    sampleCount: p.sampleCount ?? null, maturity: p.maturity ?? null,
    matchesActualFeature: JSON.stringify(p.features) === JSON.stringify(incoming) })) || [];
  check(name + '_completed', error, null);
  check(name + '_admission', Boolean(retained), admitted);
  check(name + '_reported_observation_count', loop._patternObservationCount || 0,
    admitted ? patterns.length : 0);
  check(name + '_bank_counter', after.totalObservations - before.totalObservations,
    admitted ? patterns.length : 0);
  check(name + '_broadcast_completed', broadcasts.length, 1);
  if (!admitted && result) check(name + '_no_invented_maturity', patterns.every(p => p.sampleCount === null && p.maturity === null), true);
  cases.push({ name, error, expectedAdmission: admitted, before, after, beforeBank, bank: compactBank(memory),
    targetStats: retained, callerObservationCount: loop._patternObservationCount || 0, patterns, broadcasts,
    receiptLogs: logs.slice(startLog).filter(l => /not retained|PATTERN\]\[OBSERVE/.test(l.text)) });
}
function tradeInput(id, features = incoming) {
  return { ...scope, orderId: id, entryStrategy: 'EMASMACrossover', patterns: [{ name: 'synthetic-entry',
    features, featureSchema: feature.featureSchema, featureDefinition: feature.featureDefinition }] };
}
function completedInput(id) { return { tradeId: id, outcomeStatus: 'complete', direction: 'long',
  closedAt: Date.now(), netPnlDollars: 1, netPnlPercent: 1, holdMs: 60000,
  exitReason: 'synthetic-complete', strategy: 'EMASMACrossover' }; }
function closedOutcomeCase(status, same = false, mode = 'ordinary') {
  const name = `closed_${status || 'empty'}${same ? '_existing' : '_new'}_${mode}`;
  const { memory, checker } = setup(status, same), before = memory.getStats(), startLog = logs.length;
  const executor = new OrderExecutor({ config: { tradingMode: mode === 'disabled' ? 'TEST' : 'PAPER' }, patternChecker: checker });
  const trade = tradeInput(name, mode === 'invalid_features' ? [] : incoming);
  const completed = mode === 'no_completed_position' ? null : completedInput(name);
  if (mode === 'invalid_economics') completed.netPnlDollars = NaN;
  const eligibility = executor._patternOutcomeEvidence(trade).eligibility;
  const returned = executor._recordClosedTradePatternOutcome(trade, completed);
  const after = memory.getStats(), retained = targetStats(memory);
  const rejectedBeforeHealth = executor.patternOutcomeRejectedSinceHealth || 0;
  const health = executor._checkPatternOutcomeHealth();
  const admitted = mode === 'ordinary' && expectAdmission(status, same);
  const expectedRejected = admitted || mode === 'disabled' || mode === 'no_completed_position' ? 0 : 1;
  check(name + '_acknowledgment', returned, admitted);
  check(name + '_outcome_counter', after.totalOutcomes - before.totalOutcomes, admitted ? 1 : 0);
  check(name + '_checker_counter', checker.stats.tradeResults, admitted ? 1 : 0);
  check(name + '_executor_refusal_count', rejectedBeforeHealth, expectedRejected);
  if (expectedRejected) check(name + '_health_refusal_receipt', health?.issues.some(i => i.includes('1 pattern outcome recording rejection(s)')), true);
  if (admitted) check(name + '_completed_record_retained',
    Object.values(memory.patterns).some(p => p.outcomes.some(o => o.tradeId === name && o.outcomeStatus === 'complete')), true);
  else check(name + '_no_fabricated_completed_record',
    Object.values(memory.patterns).some(p => p.outcomes.some(o => o.tradeId === name)), false);
  cases.push({ name, expectedAdmission: admitted, eligibility, returned, before, after, bank: compactBank(memory),
    targetStats: retained, checkerTradeResults: checker.stats.tradeResults, rejectedBeforeHealth,
    rejectedAfterHealth: executor.patternOutcomeRejectedSinceHealth || 0, health,
    receiptLogs: logs.slice(startLog).filter(l => /not retained|PATTERN\]\[OUTCOME|PATTERN SYSTEM|Pattern RECORDED/.test(l.text)) });
}
function compatibilityCase(route, status, same = false) {
  const name = `${route}_${status || 'empty'}${same ? '_existing' : '_new'}`;
  const { memory, checker } = setup(status, same), before = memory.getStats();
  let returned;
  if (route === 'compat_observation') returned = memory.recordPattern(incoming, metadata);
  if (route === 'checker_trade') returned = checker.recordTradeResult(incoming, outcome(name));
  const after = memory.getStats(), admitted = expectAdmission(status, same);
  check(name + '_acknowledgment', returned, admitted);
  const counter = route === 'compat_observation' ? 'totalObservations' : 'totalOutcomes';
  check(name + '_counter', after[counter] - before[counter], admitted ? 1 : 0);
  if (route === 'checker_trade') check(name + '_checker_counter', checker.stats.tradeResults, admitted ? 1 : 0);
  cases.push({ name, expectedAdmission: admitted, returned, before, after,
    checkerTradeResults: checker.stats.tradeResults, targetStats: targetStats(memory), bank: compactBank(memory) });
}
function traiCases() {
  configure(10000);
  const memory = getInstance();
  assert.equal(Object.keys(memory.patterns).length, 0);
  for (let i = 0; i < 10; i++) assert.equal(memory.recordOutcome(other, outcome(i, i < 5 ? 1 : -1)), true);
  configure(1);
  // Execute the real record method, feature helper and singleton getter while
  // leaving provider/LLM initialization in the constructor uncalled.
  const trai = Object.create(TRAICore.prototype);
  assert.equal(trai.patternMemory, memory);
  for (const [name, features, admitted] of [
    ['trai_result_neutral_new', incoming, false],
    ['trai_result_neutral_existing', other, true],
  ]) {
    const before = memory.getStats();
    const returned = trai.recordTradeResult({ ...outcome(name), features });
    const after = memory.getStats();
    check(name + '_acknowledgment', returned, admitted);
    check(name + '_counter', after.totalOutcomes - before.totalOutcomes, admitted ? 1 : 0);
    cases.push({ name, expectedAdmission: admitted, returned, before, after,
      targetStats: memory.getPatternStats(features, metadata), bank: compactBank(memory) });
  }
}
async function main() {
  for (const status of [null, 'promoted', 'neutral', 'learning', 'quarantined']) observationCase(status);
  observationCase('promoted', true);
  for (const status of [null, 'promoted', 'neutral', 'learning', 'quarantined']) closedOutcomeCase(status);
  closedOutcomeCase('promoted', true);
  for (const mode of ['invalid_features', 'invalid_economics', 'disabled', 'no_completed_position']) {
    closedOutcomeCase('promoted', false, mode);
  }
  for (const route of ['compat_observation', 'checker_trade']) {
    compatibilityCase(route, 'neutral');
    compatibilityCase(route, 'promoted', true);
  }
  traiCases();
  configure(10000);
  for (const memory of memories) await memory.cleanup();
  await getInstance().cleanup();
  const failed = checks.filter(c => !c.passed);
  console.log('CONSUMER_RESULT ' + JSON.stringify({ version: process.argv[2], feature,
    originalHostPolicy: { maxPatterns: originalSettings.patternMemory.maxPatterns,
      learningSizingEnabled: originalSettings.positionSizing.learningSizing.enabled },
    cases, checks, failedCount: failed.length,
    limits: ['Isolated synthetic histories/banks only; no operator state or broker execution.',
      'OrderExecutor receives a controlled completed-position DTO; full StateManager close/accounting not run.',
      'TRAI record method uses its real prototype without provider initialization.',
      'Matching, unknown-status acceptance and broader custody policy are unchanged.'] }));
  process.exit(failed.length ? 1 : 0);
}
main().catch(error => { console.error(error.stack); process.exit(2); });
