'use strict';

// Synthetic OHLCV mechanism probe. No broker feed, order, or profit claim.
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const assert = require('assert/strict');
const phase = process.argv[2];
assert.ok(['before', 'after'].includes(phase), 'phase must be before or after');

// These explicit synthetic credentials exist only inside the disposable sandbox.
for (const key of ['ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET', 'WEBSOCKET_AUTH_TOKEN']) {
  process.env[key] = 'synthetic-candle-pattern-contract-only';
}
process.env.PROFILE = 'paper';
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
ConfigLoader.load({ role: 'bot', loadDotenv: false, silent: true });
const IndicatorEngine = require(path.join(root, 'core/indicators/IndicatorEngine'));
const CandlePatternDetector = require(path.join(root, 'core/CandlePatternDetector'));
const TradingLoop = require(path.join(root, 'core/TradingLoop'));

const sourceFiles = [
  'core/CandlePatternDetector.js', 'core/indicators/IndicatorEngine.js',
  'core/TradingLoop.js', 'core/FeatureExtractor.js', 'core/RegimeDetector.js',
  'core/StateManager.js', 'foundation/ConfigLoader.js',
  'config/settings.json', 'config/internals.json',
  path.relative(root, __filename),
];
const sourceSha256 = Object.fromEntries(sourceFiles.map(file => [
  file, crypto.createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex'),
]));
const policy = ConfigLoader.getInternalsFileValue('candlePatterns');
const threshold = ConfigLoader.get('confidence.candlePatternMinConfidence');
const failures = [];
const rows = [];
const check = (condition, description) => { if (!condition) failures.push(description); };
const approximately = (left, right) => Math.abs(left - right) < 1e-12;

const cases = [
  { name: 'hammer', trend: 'down', prefixEnd: 102.5,
    prev: { o: 102, h: 102.5, l: 99.5, c: 100 },
    curr: { o: 100, h: 101.2, l: 97, c: 101 }, family: 'single' },
  { name: 'shooting_star', trend: 'up', prefixEnd: 99.5,
    prev: { o: 100, h: 102.5, l: 99.5, c: 102 },
    curr: { o: 101, h: 104, l: 99.8, c: 100 }, family: 'single' },
  { name: 'bullish_engulfing', trend: 'down', prefixEnd: 101.5,
    prev: { o: 101, h: 101.2, l: 99.8, c: 100 },
    curr: { o: 99.75, h: 101.5, l: 99.5, c: 101.25 }, family: 'engulfing' },
  { name: 'bearish_engulfing', trend: 'up', prefixEnd: 99.5,
    prev: { o: 100, h: 101.2, l: 99.8, c: 101 },
    curr: { o: 101.25, h: 101.5, l: 99.5, c: 99.75 }, family: 'engulfing' },
];

function historyFor(spec) {
  const prefixCount = 258;
  const step = spec.trend === 'up' ? 0.2 : -0.2;
  const prices = Array.from({ length: prefixCount }, (_, index) => {
    const close = spec.prefixEnd - (prefixCount - 1 - index) * step;
    return { o: close - step / 2, h: close + 0.6, l: close - 0.6, c: close };
  });
  return [...prices, spec.prev, spec.curr].map((candle, index) => ({
    ...candle, v: 1000 + index, t: Date.UTC(2026, 11, 1) + index * 60000,
    etime: Date.UTC(2026, 11, 1) + (index + 1) * 60000,
    symbol: 'SYNTH', timeframe: '1m', brokerId: 'synthetic-fixture',
    historyComplete: true,
  }));
}

for (const spec of cases) {
  const history = historyFor(spec);
  const engine = new IndicatorEngine({
    ...ConfigLoader.get('indicators.engine'),
    ...ConfigLoader.get('internals.indicators.engine'),
    symbol: 'SYNTH', tf: '1m',
  });
  const snapshot = engine.computeBatch(history);
  check(snapshot.indicators.superTrendDirection === spec.trend, `${spec.name}: real producer trend`);
  const indicators = { ...snapshot.indicators, trend: snapshot.indicators.superTrendDirection ?? null };
  const detector = new CandlePatternDetector();
  const named = input => detector.detect(history, input).find(pattern => pattern.name === spec.name);
  const canonical = named(indicators);
  const unavailable = named({ ...indicators, trend: null });
  const omitted = named({ ...indicators, trend: undefined });
  const opposite = named({ ...indicators, trend: spec.trend === 'up' ? 'down' : 'up' });
  check(!!canonical && !!unavailable && !!opposite && !!omitted, `${spec.name}: geometry recognized`);
  assert.ok(canonical && unavailable && opposite && omitted, 'probe geometry must be valid');
  const expectedBonus = phase === 'before' ? 0 : policy[spec.family].trendBonus;
  check(approximately(canonical.confidence - unavailable.confidence, expectedBonus), `${spec.name}: configured trend bonus`);
  check(approximately(opposite.confidence, unavailable.confidence), `${spec.name}: opposite trend unboosted`);
  check(approximately(omitted.confidence, unavailable.confidence), `${spec.name}: absent trend unboosted`);
  check(canonical.direction === (spec.trend === 'down' ? 'buy' : 'sell'), `${spec.name}: reversal direction preserved`);
  check(canonical.confidence <= policy[spec.family].confidenceCap, `${spec.name}: existing cap retained`);

  // Real gather path: only external memory lookup and broadcast are fixture ports.
  // backtestFast is the existing no-observation route; no learned bank is loaded.
  let broadcast = null;
  const loop = new TradingLoop({
    backtestFast: true,
    config: { brokerId: 'synthetic-fixture', accountId: 'synthetic-account', assetClass: 'stocks', executionMode: 'paper' },
    patternChecker: { analyzePatterns: () => [] },
    broadcastPatternAnalysis: (patterns, values, symbol) => { broadcast = { patterns, trend: values.trend, symbol }; },
    regimeDetection: ConfigLoader.get('regimeDetection'),
  });
  const marketData = { ...history.at(-1), volume: history.at(-1).v, timestamp: history.at(-1).t };
  const gathered = loop._gatherData(history.at(-1).c, { fibonacciDetector: null }, 'SYNTH', marketData, '1m', {
    priceHistory: history, indicators: structuredClone(snapshot.indicators), structure: engine.getRawState().sr,
  });
  const included = gathered.patterns.find(pattern => pattern.name === spec.name);
  check(gathered.indicators.trend === spec.trend, `${spec.name}: gather preserves producer vocabulary`);
  check(gathered.featureRecord.available === true, `${spec.name}: complete measured feature vector`);
  check(!!included === (canonical.confidence >= threshold), `${spec.name}: real configured inclusion boundary`);
  check(!!broadcast?.patterns.find(pattern => pattern.name === spec.name) === !!included, `${spec.name}: broadcast receives filtered result`);
  if (included) check(approximately(included.confidence, canonical.confidence), `${spec.name}: gather preserves measured confidence`);
  if (spec.family === 'engulfing') {
    check(approximately(unavailable.confidence, 0.65), `${spec.name}: declared 1.5 body-ratio fixture`);
    check(!!included === (phase === 'after'), `${spec.name}: 0.65 to 0.80 crosses unchanged 0.70 threshold`);
  }
  rows.push({
    pattern: spec.name, candleCount: history.length, producerTrend: snapshot.indicators.superTrendDirection,
    rsi: snapshot.indicators.rsi, confidence: canonical.confidence,
    unavailableTrendConfidence: unavailable.confidence, oppositeTrendConfidence: opposite.confidence,
    actualBonus: canonical.confidence - unavailable.confidence, configuredBonus: policy[spec.family].trendBonus,
    includedByRealGather: !!included, featureVectorAvailable: gathered.featureRecord.available,
    direction: canonical.direction, lastTwoCandles: history.slice(-2),
  });
}

console.log('CANDLE_PATTERN_TREND_RECEIPT=' + JSON.stringify({
  phase, inputKind: 'synthetic valid OHLCV', threshold, sourceSha256, rows, failures,
  limits: 'Isolated producer/gather/detector behavior only; no broker, order, profit, live activation, or browser proof.',
}, null, 2));
assert.deepEqual(failures, [], 'contract probe failures');
