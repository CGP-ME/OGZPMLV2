'use strict';
// Real classes and their real methods, with synthetic entry/outcome DTOs only.
const assert = require('node:assert/strict');
const ConfigLoader = require(process.cwd() + '/foundation/ConfigLoader');
const runtime = ConfigLoader.load({ silent: true }).config;
const { EnhancedPatternChecker } = require(process.cwd() + '/core/EnhancedPatternRecognition');
const OrderExecutor = require(process.cwd() + '/core/OrderExecutor');
const patternChecker = new EnhancedPatternChecker();
const memory = patternChecker.memory;
const executor = new OrderExecutor({
  config: { tradingMode: runtime.mode.execution.toUpperCase() },
  testMode: false,
  backtestMode: runtime.mode.backtest,
  patternChecker,
});
const candidate = process.env.ZERO_REVIEW_VARIANT === 'candidate';
const scope = {
  symbol: 'TSLA', brokerId: 'alpaca', accountId: 'backtest', accountIdSource: 'backtest',
  assetClass: 'stocks', executionMode: 'backtest', timeframe: '15m',
  scopeKey: 'backtest:alpaca:backtest:stocks:TSLA:15m',
};
const features = n => [n, .2, .3, .4, .5, .6, .7, .8, .9];
const cases = [
  { name: 'zero_profit', hold: 0, pnl: .5, expected: candidate },
  { name: 'zero_loss', hold: 0, pnl: -.5, expected: candidate },
  { name: 'zero_flat', hold: 0, pnl: 0, expected: candidate },
  { name: 'positive_one_ms', hold: 1, pnl: .5, expected: true },
  { name: 'negative', hold: -1, pnl: .5, expected: false },
  { name: 'null', hold: null, pnl: .5, expected: false },
  { name: 'undefined', hold: undefined, pnl: .5, expected: false },
  { name: 'nan', hold: NaN, pnl: .5, expected: false },
  { name: 'infinity', hold: Infinity, pnl: .5, expected: false },
  { name: 'numeric_string', hold: '0', pnl: .5, expected: false },
  { name: 'missing_strategy', hold: 0, pnl: .5, expected: false, strategy: null },
  { name: 'missing_scope', hold: 0, pnl: .5, expected: false, brokenScope: true },
  { name: 'missing_features', hold: 0, pnl: .5, expected: false, noFeatures: true },
  { name: 'nonfinite_pnl', hold: 0, pnl: NaN, expected: false },
];
const results = [];
for (let i = 0; i < cases.length; i++) {
  const item = cases[i], vector = features(i + 1);
  const trade = { ...scope, id: item.name, entryStrategy: item.strategy === null ? null : 'SyntheticStrategy',
    patterns: item.noFeatures ? [] : [{ name: 'SyntheticPattern', features: vector }] };
  if (item.brokenScope) trade.accountId = null;
  const before = memory.getStats().totalOutcomes;
  const actual = executor._recordClosedTradePatternOutcome(trade, { exitReason: 'synthetic_exit' }, item.pnl, item.hold);
  const delta = memory.getStats().totalOutcomes - before;
  assert.equal(actual, item.expected, item.name);
  assert.equal(delta, actual ? 1 : 0, item.name);
  results.push({ name: item.name, accepted: actual, outcomeDelta: delta,
    stats: memory.getPatternStats(vector, scope) });
}
const direct = [];
for (const [name, hold, expected] of [['zero', 0, candidate], ['positive', 1, true], ['negative', -1, false], ['nan', NaN, false]]) {
  const actual = memory.recordPattern(features(50 + direct.length), {
    ...scope, pnl: .5, holdTimeMs: hold, exitReason: 'synthetic_exit', strategy: 'SyntheticStrategy',
  });
  assert.equal(actual, expected, 'direct_' + name);
  direct.push({ name, accepted: actual });
}
const confidence = [];
for (const [label, pnl, id] of [['wins', .5, 80], ['losses', -.5, 90]]) {
  const vector = features(id), count = memory.config.minSamples;
  for (let i = 0; i < count; i++) {
    const actual = executor._recordClosedTradePatternOutcome({ ...scope, id: label + i,
      entryStrategy: 'SyntheticStrategy', patterns: [{ name: 'SyntheticPattern', features: vector }] },
    { exitReason: 'synthetic_exit' }, pnl, 0);
    assert.equal(actual, candidate);
  }
  const learned = memory.getConfidence(vector, scope);
  if (candidate) {
    assert.ok(Number.isFinite(learned.confidence));
    assert.equal(learned.status, label === 'wins' ? 'promoted' : 'quarantined');
    assert.equal(memory.shouldAvoid(vector, scope), label === 'losses');
  }
  confidence.push({ label, samples: count, learned });
}
const result = { variant: process.env.ZERO_REVIEW_VARIANT, methodsUnmodified: true,
  sourceRef: candidate ? 'b75ad0f66a30802a94b410a3b96ffacadc5b11e3' : 'dd4e7cce8b54994d565a3383f8d7184e19148912',
  scope, cases: results, direct, confidence, stats: memory.getStats(),
  rejectedSinceHealth: executor.patternOutcomeRejectedSinceHealth,
  patternCheckerTradeResults: patternChecker.stats.tradeResults,
  patterns: memory.patterns,
  limitation: 'Actual outcome methods with synthetic DTOs; no full broker or replay close was executed.' };
console.log('ZERO_DURATION_RESULT ' + JSON.stringify(result));
memory.cleanup().then(() => console.log('ZERO_DURATION_CLEANUP complete'));
