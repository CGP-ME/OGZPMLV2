'use strict';

// Exercise the production memory producer, CandlePattern and global selector.
// All credentials, observations and configuration writes are disposable fixtures.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const req = name => require(path.resolve(name));
req('test/helpers/require-isolation.cjs')();
const variant = process.argv[2];
assert(['before', 'after'].includes(variant));
const sha = filename => crypto.createHash('sha256').update(fs.readFileSync(filename)).digest('hex');
let sourceIdentity = null;
if (process.argv[3]) {
  const frozen = JSON.parse(fs.readFileSync(process.argv[3]));
  for (const [filename, content] of Object.entries(frozen.overlays)) fs.writeFileSync(filename, content);
  for (const [filename, expected] of Object.entries(frozen.hashes)) assert.equal(sha(filename), expected, filename);
  sourceIdentity = { tree: frozen.tree, verifiedPaths: Object.keys(frozen.hashes).length };
}
const scratch = fs.mkdtempSync('/tmp/candle-pattern-actionability-');
process.env.DOTENV_CONFIG_PATH = path.join(scratch, 'synthetic.env');
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH,
  'ALPACA_API_KEY=synthetic-offline-key\nALPACA_API_SECRET=synthetic-offline-secret\nKRAKEN_API_KEY=synthetic-offline-key\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline-token\n');
process.env.PROFILE = 'paper';
const Config = req('foundation/ConfigLoader');
Config.load({ silent: true });
const { StrategyOrchestrator } = req('core/StrategyOrchestrator');
const { EnhancedPatternChecker, FeatureExtractor } = req('core/EnhancedPatternRecognition');
const orch = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
const candidate = orch.registeredStrategies.find(strategy => strategy.name === 'CandlePattern');
assert(candidate);
for (const strategy of [...orch.registeredStrategies]) {
  if (strategy !== candidate) orch.removeStrategy(strategy.name);
}
const settingsBefore = Config.getReceipt();
const configuredThreshold = Config.get('confidence.minStrategyConfidence');
const observations = [];
function direct(name, patterns) {
  const preserved = JSON.stringify(patterns);
  const result = candidate.evaluate({ patterns });
  assert.equal(JSON.stringify(patterns), preserved, 'input patterns must not be mutated');
  if (result) assert(patterns.includes(result.signalData), 'retain original pattern identity');
  observations.push({ name, method: 'CandlePattern.evaluate', patterns, result });
  return result;
}
function pattern(name, direction, confidence) { return { name, direction, confidence }; }
const buy = pattern('valid-buy', 'buy', 0.7);
const sell = pattern('valid-sell', 'sell', 0.8);
const hold = pattern('non-entry-hold', 'hold', 0.9);
const neutral = pattern('non-entry-neutral', 'neutral', 0.95);
assert.equal(direct('empty', []), null);
assert.equal(direct('neutral-only', [neutral]), null);
const holdOnly = direct('hold-only', [hold]);
const highHold = direct('higher-hold-lower-buy', [hold, buy]);
const highNeutral = direct('higher-neutral-lower-sell', [neutral, sell]);
const reversed = direct('valid-before-higher-hold', [sell, hold]);
const nonEntries = direct('hold-and-neutral-only', [hold, neutral]);
assert.equal(nonEntries, null);
if (variant === 'before') {
  assert.equal(holdOnly.direction, 'hold');
  assert.equal(highHold.direction, 'hold');
  assert.equal(highNeutral, null);
  assert.equal(reversed.direction, 'hold');
} else {
  assert.equal(holdOnly, null);
  assert.equal(highHold.signalData, buy);
  assert.equal(highNeutral.signalData, sell);
  assert.equal(reversed.signalData, sell);
}
assert.equal(direct('highest-actionable', [buy, sell]).signalData, sell);
const tieFirst = pattern('tie-first', 'buy', 0.8);
assert.equal(direct('actionable-tie-preserves-order', [tieFirst, sell]).signalData, tieFirst);
assert.equal(direct('bullish-alias', [pattern('bullish', 'bullish', 0.7)]).direction, 'buy');
assert.equal(direct('bearish-alias', [pattern('bearish', 'bearish', 0.7)]).direction, 'sell');
assert.equal(direct('below-configured-threshold', [pattern('below', 'buy', configuredThreshold - 0.01)]), null);
assert.equal(direct('at-configured-threshold', [pattern('at', 'buy', configuredThreshold)]).confidence, configuredThreshold);

const fixedNow = Date.UTC(2026, 11, 6, 12);
const candles = Array.from({ length: 120 }, (_, i) => {
  const close = 100 - i * 0.02;
  return { t: fixedNow - (120 - i) * 60000, o: close + 0.01,
    h: close + 0.05, l: close - 0.04, c: close, v: 1000 + i,
    symbol: 'MARA', timeframe: '1m' };
});
const scope = { symbol: 'MARA', brokerId: 'alpaca', accountId: 'synthetic-actionability-account',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper', timeframe: '1m' };
const market = { ...scope, candles, trend: -1, macd: -0.2, macdSignal: -0.1, rsi: 45 };
const features = FeatureExtractor.extract({ candles, trend: -1, macd: -0.2, signal: -0.1, rsi: 45 });
assert(Array.isArray(features));
const checker = new EnhancedPatternChecker();
clearInterval(checker.memory._saveTimer);
assert.equal(Object.keys(checker.memory.patterns).length, 0);
assert(checker.memory.recordObservation(features, scope));
const learned = checker.analyzePatterns(market);
assert.equal(learned.length, 1);
assert.equal(learned[0].direction, 'hold');
assert.equal(learned[0].confidence, 0.5);
const realHold = direct('actual-memory-insufficient-data', learned);
assert.equal(variant === 'before' ? realHold.direction : realHold, variant === 'before' ? 'hold' : null);

const context = { indicators: { atr: 1, rsi: 45, trend: 'ranging' },
  extras: { symbol: 'MARA', timeframe: '1m', price: candles.at(-1).c,
    volumeProfile: null, mtf: { confluence: null, indicators: {}, candles: {} } } };
function select(name, patterns) {
  const result = orch.evaluate(context.indicators, patterns, null, candles, context.extras);
  observations.push({ name, method: 'StrategyOrchestrator.evaluate', patterns, result });
  return result;
}
const holdSelection = select('selector-actual-memory-hold-only', learned);
assert.equal(holdSelection.action, 'HOLD');
assert.equal(holdSelection.winnerStrategy, variant === 'before' ? 'CandlePattern' : null);
const neutralSelection = select('selector-neutral-above-buy', [neutral, buy]);
assert.equal(neutralSelection.action, variant === 'before' ? 'HOLD' : 'BUY');
const competingSignal = { name: 'FixtureDirectional', evaluate: () => ({
  direction: 'sell', confidence: 0.45, reason: 'Declared controlled directional competitor' }) };
orch.registerStrategy(competingSignal);
const competition = select('selector-actual-memory-vs-directional-competitor', learned);
assert.equal(competition.winnerStrategy, variant === 'before' ? 'CandlePattern' : 'FixtureDirectional');
assert.equal(competition.action, variant === 'before' ? 'HOLD' : 'SELL');
orch.removeStrategy(competingSignal.name);

// The earlier 45% competitor proves selection only. This separately exercises
// a directional score above paper's configured entry minimum, without orders.
for (let i = 0; i < 20; i++) {
  const pnl = i < 11 ? 1 : -1;
  assert.equal(checker.memory.recordOutcome(features, { ...scope, outcomeStatus: 'complete',
    tradeId: `synthetic-history-${i}`, direction: 'long', netPnlDollars: pnl,
    pnl, pnlPercent: pnl, holdTimeMs: 60000, exitReason: pnl > 0 ? 'take_profit' : 'stop_loss',
    strategy: 'FixtureCompletedHistory', timestamp: fixedNow }), true);
}
const neutralHistory = checker.analyzePatterns(market);
assert.equal(neutralHistory[0].direction, 'hold');
assert(neutralHistory[0].confidence > 0.52 && neutralHistory[0].confidence < 0.6);
assert(0.52 > Config.get('confidence.minTradeConfidence'));
competingSignal.evaluate = () => ({ direction: 'buy', confidence: 0.52,
  reason: 'Declared competitor above configured paper entry-confidence minimum' });
orch.registerStrategy(competingSignal);
const eligibleCompetition = select('selector-neutral-history-vs-entry-confidence-eligible-direction', neutralHistory);
assert.equal(eligibleCompetition.winnerStrategy, variant === 'before' ? 'CandlePattern' : 'FixtureDirectional');
assert.equal(eligibleCompetition.action, variant === 'before' ? 'HOLD' : 'BUY');
orch.removeStrategy(competingSignal.name);

// Prove the existing adjustable threshold reaches this same instance.
function threshold(value, id) {
  const receipt = Config.getReceipt();
  const saved = Config.saveSettings({ requestId: id, expectedRevision: receipt.settings,
    expectedSettingsHash: receipt.settingsHash, changes: { 'confidence.minStrategyConfidence': value } });
  assert.equal(saved.success, true, JSON.stringify(saved));
  return Config.getReceipt();
}
const settingsHigh = threshold(0.85, 'fixture-actionability-high');
assert.equal(direct('hot-threshold-excludes-0.8', [sell]), null);
const settingsLow = threshold(0.65, 'fixture-actionability-low');
assert.equal(direct('hot-threshold-allows-0.8', [sell]).signalData, sell);
assert.equal(orch.registeredStrategies.find(s => s.name === 'CandlePattern'), candidate);
const loadedSource = Object.fromEntries(Object.keys(require.cache)
  .filter(filename => filename.startsWith(process.cwd() + path.sep) && !filename.includes('/node_modules/'))
  .sort().map(filename => [path.relative(process.cwd(), filename), sha(filename)]));
console.log('ACTIONABILITY_RESULT ' + JSON.stringify({ variant, observations, loadedSource,
  sourceIdentity, configuredThreshold, configuredEntryMinimum: Config.get('confidence.minTradeConfidence'),
  settingsBefore, settingsHigh, settingsLow,
  productionOrdersPlaced: 0, syntheticFills: 0,
  limits: 'Production methods with disposable synthetic inputs; controlled competitor is not a real strategy; no broker, dashboard or profitability proof.' }));
process.exit(0);
