'use strict';
// Observe the actual outcome writer and learned candidate with disposable data.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const req = name => require(path.join(process.cwd(), name));
req('test/helpers/require-isolation.cjs')();
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const source = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-identity.json')));
for (const [name, expected] of Object.entries(source.paths)) {
  assert.equal(sha(fs.readFileSync(name)), expected, `source changed: ${name}`);
}
const scratch = fs.mkdtempSync('/tmp/learned-direction-fixture-');
process.env.DOTENV_CONFIG_PATH = path.join(scratch, 'synthetic.env');
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH,
  'ALPACA_API_KEY=synthetic-offline-key\nALPACA_API_SECRET=synthetic-offline-secret\nKRAKEN_API_KEY=synthetic-offline-key\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline-token\n');
process.env.PROFILE = 'paper';
const Config = req('foundation/ConfigLoader');
Config.load({ silent: true });
const { UnifiedPatternMemory } = req('core/UnifiedPatternMemory');
const { EnhancedPatternChecker, FeatureExtractor } = req('core/EnhancedPatternRecognition');
const Executor = req('core/OrderExecutor');
const { StrategyOrchestrator } = req('core/StrategyOrchestrator');
const fixedNow = Date.UTC(2026, 11, 4, 19);
Date.now = () => fixedNow;
const scope = { symbol: 'MARA', brokerId: 'alpaca', accountId: 'synthetic-direction-account',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper', timeframe: '1m' };
const candles = Array.from({ length: 120 }, (_, i) => {
  const close = 20 - i * 0.02;
  return { t: fixedNow - (120 - i) * 60000, o: close + 0.01,
    h: close + 0.05, l: close - 0.04, c: close, v: 1000 + i };
});
const market = { ...scope, candles, trend: -1, macd: -0.2, macdSignal: -0.1, rsi: 45, volume: 1119 };
const features = FeatureExtractor.extract({ candles, trend: -1, macd: -0.2, signal: -0.1, rsi: 45 });
assert.equal(FeatureExtractor.isUnavailable(features), false);
assert.ok(Array.isArray(features) && features.length > 0);
const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
const candidate = orchestrator.registeredStrategies.find(strategy => strategy.name === 'CandlePattern');
assert.ok(candidate, 'CandlePattern must be registered in the current paper configuration');
const observations = [];
function emit(row) { observations.push(row); console.log('LEARNED_DIRECTION ' + JSON.stringify(row)); }
function setup() {
  const checker = new EnhancedPatternChecker();
  clearInterval(checker.memory._saveTimer);
  checker.memory = new UnifiedPatternMemory();
  clearInterval(checker.memory._saveTimer);
  assert.equal(Object.keys(checker.memory.patterns).length, 0, 'fixture must start with empty disposable memory');
  return { checker, memory: checker.memory,
    executor: new Executor({ config: { tradingMode: 'PAPER' }, patternChecker: checker, backtestMode: false }) };
}
function trade(direction, strategy, id) {
  return { ...scope, direction, action: direction === 'long' ? 'BUY' : 'SELL_SHORT',
    orderId: id, entryStrategy: strategy, frozenExitPolicy: { policyHash: 'synthetic-exit-policy' },
    patterns: [{ name: 'synthetic-entry-pattern', features }] };
}
function query(checker) {
  const patterns = checker.analyzePatterns(market);
  const selected = candidate.evaluate({ patterns });
  return { patterns: patterns.map(p => ({ name: p.name, direction: p.direction, confidence: p.confidence, features: p.features })),
    candidate: selected && { direction: selected.direction, confidence: selected.confidence, reason: selected.reason } };
}
function record(context, direction, pnl, count, strategy = 'CandlePattern') {
  for (let i = 0; i < count; i++) {
    const accepted = context.executor._recordClosedTradePatternOutcome(
      trade(direction, strategy, `synthetic-${strategy}-${direction}-${pnl}-${i}`),
      { exitReason: pnl > 0 ? 'take_profit' : 'stop_loss', exitTime: fixedNow }, pnl, 60000);
    assert.equal(accepted, true, 'real writer rejected complete synthetic outcome');
  }
}
const configuredMinimum = Config.get('patternMemory.minSamples');
emit({ kind: 'identity', source, features, configuredMinimum,
  configuredDirectionThresholds: Config.get('internals.patternMemory.matching'),
  checkerOptions: Config.get('patternRecognition'), observedScope: scope });
for (const direction of ['long', 'short']) {
  for (const pnl of [1, -1]) {
    const context = setup();
    const unknown = query(context.checker);
    assert.equal(unknown.candidate, null);
    record(context, direction, pnl, configuredMinimum);
    const stored = Object.values(context.memory.patterns);
    assert.equal(stored.length, 1);
    assert.equal(stored[0].outcomes.length, configuredMinimum);
    const output = query(context.checker);
    emit({ kind: 'completed-trade-writer', suppliedDirection: direction, suppliedPnlPercent: pnl,
      acceptedOutcomes: configuredMinimum, unknown, output,
      stored: { wins: stored[0].wins, losses: stored[0].losses, status: stored[0].status,
        scopeKey: stored[0].scopeKey, firstOutcome: stored[0].outcomes[0] } });
  }
}
{
  const context = setup();
  record(context, 'long', 1, configuredMinimum, 'RSI');
  record(context, 'short', -1, configuredMinimum, 'CandlePattern');
  const stored = Object.values(context.memory.patterns);
  const queries = ['long', 'short'].map(direction => ({ requestedDirection: direction,
    result: context.memory.getConfidence(features, { ...scope, direction,
      strategy: direction === 'long' ? 'RSI' : 'CandlePattern' }) }));
  emit({ kind: 'pooled-direction-strategy', patternCount: stored.length,
    wins: stored[0].wins, losses: stored[0].losses,
    retainedStrategies: [...new Set(stored[0].outcomes.map(item => item.strategy))], queries });
}
{
  const { memory } = setup();
  for (let i = 0; i < configuredMinimum; i++) assert.equal(memory.recordOutcome(features, {
    ...scope, direction: 'short', tradeId: `synthetic-direct-short-${i}`, strategy: 'CandlePattern',
    pnl: 1, pnlPercent: 1, holdTimeMs: 60000, exitReason: 'take_profit',
  }), true);
  const stored = Object.values(memory.patterns)[0];
  emit({ kind: 'direct-writer-control', suppliedDirection: 'short',
    output: memory.evaluatePattern(features, scope), storedOutcome: stored.outcomes[0] });
}
const root = process.cwd() + path.sep;
const loaded = Object.keys(require.cache).filter(file => file.startsWith(root) && !file.includes('/node_modules/'))
  .sort().map(file => ({ path: path.relative(process.cwd(), file), sha256: sha(fs.readFileSync(file)) }));
console.log('LEARNED_DIRECTION_COMPLETE ' + JSON.stringify({ observationCount: observations.length,
  actualOrdersPlaced: 0, actualFills: 0, loaded }));
process.exit(0);
