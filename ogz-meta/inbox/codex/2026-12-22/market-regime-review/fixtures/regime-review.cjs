'use strict';
// Independent bounded fixture. It never rewrites a setting or enables a strategy.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'));
const variant = process.argv[2];
const hashes = {};
const tracked = ['core/StrategyOrchestrator.js', 'core/TradingLoop.js', 'core/RegimeDetector.js',
  'core/indicators/IndicatorEngine.js', 'config/settings.json', 'config/internals.json', 'foundation/ConfigLoader.js'];
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex');
for (const file of tracked) hashes[file] = sha(file);
const settings = JSON.parse(fs.readFileSync(path.join(root, 'config/settings.json')));
process.env.PROFILE = 'backtest-all';
process.env.WEBSOCKET_AUTH_TOKEN = 'synthetic-independent-review-only';
fs.writeFileSync('/tmp/regime-candles.json', '[]');
fs.writeFileSync('/tmp/regime-run.json', JSON.stringify({
  schemaVersion: 1, launchProfile: 'backtest-all',
  identity: { broker: 'alpaca', assetClass: 'stocks', tradingPair: 'SPY', symbols: ['SPY'], candleTimeframe: '1m' },
  data: { candleFile: '/tmp/regime-candles.json' },
  report: { tag: 'independent-regime', outputDir: '/tmp/regime-report' },
  state: { stateFile: '/tmp/regime-state.json', dataDir: '/tmp/regime-data', freshStart: true },
  services: { dashboard: false, notifications: false, sentry: false, webhookOrders: false },
  feeProfile: settings.feeProfiles.defaultProfile,
}));
process.env.BACKTEST_RUN_DESCRIPTOR_PATH = '/tmp/regime-run.json';
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
const config = ConfigLoader.load({ silent: true, loadDotenv: false });
const IndicatorEngine = require(path.join(root, 'core/indicators/IndicatorEngine'));
const { StrategyOrchestrator } = require(path.join(root, 'core/StrategyOrchestrator'));
const TradingLoop = require(path.join(root, 'core/TradingLoop'));
const { RegimeDetector } = require(path.join(root, 'core/RegimeDetector'));
const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
const strategy = orchestrator.registeredStrategies.find(row => row.name === 'MarketRegime');
assert(strategy, 'real builtin registration must exist');
assert.equal(ConfigLoader.get('pipeline.enableMarketRegime'), false);
assert(!orchestrator.strategies.includes(strategy), 'unchanged switch must exclude real registration');
let normalRoutingCalls = 0;
const actualEvaluate = strategy.evaluate;
strategy.evaluate = ctx => { normalRoutingCalls++; return actualEvaluate(ctx); };
const rows = [];
const startMs = Date.UTC(2026, 11, 1, 14, 30);
const linear = (initial, step, count = 80) => Array.from({ length: count }, (_, index) => initial + step * index);
function candles(closes, wick = 0.05) {
  return closes.map((close, index) => {
    const open = index ? closes[index - 1] : close;
    return { t: startMs + index * 60000, etime: startMs + (index + 1) * 60000,
      o: open, h: Math.max(open, close) + wick, l: Math.min(open, close) - wick,
      c: close, v: 10000 + index, symbol: 'SPY', timeframe: '1m', brokerId: 'alpaca', historyComplete: true };
  });
}
function runNative(name, closes, wick = 0.05, normalRoute = false) {
  const history = candles(closes, wick);
  const engine = new IndicatorEngine({ ...ConfigLoader.get('indicators.engine'),
    ...ConfigLoader.get('internals.indicators.engine'), symbol: 'SPY', tf: '1m' });
  for (const candle of history) engine.updateCandle(candle);
  const frame = { priceHistory: history, retainedHistory: history, indicatorEngine: engine,
    marketData: { symbol: 'SPY' }, volumeProfile: { getProfile: () => null },
    emaCrossoverSignal: null, maDynamicSRSignal: null, fibonacciDetector: null };
  const ctx = { strategyOrchestrator: orchestrator,
    getSymbolTimeframeContext: () => frame,
    regimeDetection: ConfigLoader.get('regimeDetection'),
    config: { brokerId: 'alpaca', assetClass: 'stocks', accountId: 'synthetic-regime-account',
      executionMode: 'backtest', enableBacktestMode: true },
    patternChecker: { analyzePatterns: () => [] },
    broadcastPatternAnalysis: () => {}, backtestFast: true };
  const loop = new TradingLoop(ctx);
  const captured = loop.captureDecisionInput('SPY', '1m');
  const gathered = loop._gatherData(history.at(-1).c, frame, 'SPY', captured.marketData, '1m', captured);
  const detector = new RegimeDetector(ConfigLoader.get('regimeDetection'));
  const independentDetection = detector.detect(captured.indicators, captured.priceHistory, captured.regimeInputContext);
  assert.equal(gathered.regime.currentRegime, independentDetection.regime);
  assert.equal(gathered.regime.confidence, independentDetection.confidence);
  assert.equal(gathered.indicators.trend, engine.getSnapshot().indicators.superTrendDirection ?? null);
  const vote = actualEvaluate({ indicators: gathered.indicators, regime: gathered.regime });
  const row = { name, kind: 'native-producer-consumer', candles: history.length,
    lastClose: history.at(-1).c, producerTrend: engine.getSnapshot().indicators.superTrendDirection ?? null,
    projectedTrend: gathered.indicators.trend, regime: gathered.regime, vote,
    regimeInputContext: captured.regimeInputContext };
  if (normalRoute) {
    const before = normalRoutingCalls;
    const result = orchestrator.evaluate(gathered.indicators, gathered.patterns, gathered.regime, captured.priceHistory,
      { ...captured, price: history.at(-1).c, symbol: 'SPY', timeframe: '1m', patternMemory: null });
    assert.equal(normalRoutingCalls, before, 'disabled strategy must not run through normal evaluate');
    row.normalRouting = { marketRegimeCalls: normalRoutingCalls - before,
      action: result.action, winnerStrategy: result.winnerStrategy, direction: result.direction,
      allResultStrategies: (result.allResults || []).map(result => result.strategyName) };
  }
  rows.push(row);
  console.log('REGIME_CASE ' + JSON.stringify({ name, regime: row.regime.currentRegime,
    trend: row.projectedTrend, available: row.regime.input.available,
    vote: vote && { direction: vote.direction, confidence: vote.confidence, reason: vote.reason },
    normalRouting: row.normalRouting }));
}

runNative('steady-up', linear(100, 0.6), 0.05, true);
runNative('steady-down', linear(200, -0.6), 0.05, true);
runNative('moderate-up', linear(100, 0.04));
runNative('moderate-down', linear(110, -0.04));
runNative('sideways', Array.from({ length: 80 }, (_, i) => 100 + [0.02, -0.02, -0.02, 0.02][i % 4]));
runNative('volatile-sideways', Array.from({ length: 80 }, (_, i) => 100 + [-2, 2, 2, -2][i % 4]), 2);
const upReverse = linear(100, 0.6); upReverse[79] = upReverse[78] - 8;
runNative('up-regime-down-supertrend', upReverse);
const downReverse = linear(200, -0.6); downReverse[79] = downReverse[78] + 8;
runNative('down-regime-up-supertrend', downReverse);
runNative('insufficient-regime-history', linear(100, 0.6, 8));
runNative('supertrend-warmup', linear(100, 0.6, 10));
for (const [name, regimeLabel, trend] of [
  ['legacy-bull-aligned', 'bullish', 'bullish'], ['legacy-bear-aligned', 'bearish', 'bearish'],
  ['legacy-bull-conflict', 'uptrend', 'downtrend'], ['legacy-bear-conflict', 'downtrend', 'uptrend'],
  ['legacy-accumulation', 'accumulation', null], ['legacy-distribution', 'distribution', null],
  ['legacy-regime-native-up', 'bullish', 'up'], ['legacy-regime-native-down', 'bearish', 'down'],
  ['unknown-regime', 'unknown', 'up'], ['canonical-unknown-trend', 'trending_up', null],
]) {
  const vote = actualEvaluate({ regime: { currentRegime: regimeLabel, confidence: 0.75 }, indicators: { trend } });
  rows.push({ name, kind: 'consumer-boundary', regimeLabel, trend, vote });
}
for (const regime of [null, {}, { currentRegime: '' }]) {
  const vote = actualEvaluate({ regime, indicators: { trend: 'up' } });
  assert.equal(vote, null);
  rows.push({ name: 'absent-regime-' + rows.length, kind: 'consumer-boundary', regime, vote });
}
const profileEnables = Object.fromEntries(Object.entries(settings.launchProfiles)
  .filter(([, value]) => typeof value === 'object').map(([name, value]) => [name, value.pipeline.enableMarketRegime]));
assert(Object.values(profileEnables).every(value => value === false));
for (const file of tracked) assert.equal(sha(file), hashes[file], 'source/config changed: ' + file);
const report = { variant, sourceHashes: hashes, configFingerprint: config.fingerprint,
  settingsUnchanged: true, profileEnables, votePolicy: ConfigLoader.get('internals.orchestrator.marketRegimeVote'),
  warmupCandles: ConfigLoader.get('entryLogic.warmupCandles'),
  activeStrategies: orchestrator.strategies.map(row => row.name), normalRoutingCalls,
  rows };
console.log('REGIME_REPORT ' + JSON.stringify(report));
process.exit(0);
