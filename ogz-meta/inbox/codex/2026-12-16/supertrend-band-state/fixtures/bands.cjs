'use strict';

// Author regression fixture adapted from the retained independent counterexample. Synthetic OHLC and sandbox-only credentials.
// Actual IndicatorEngine public methods and CandlePatternDetector.detect;
// no replaced methods, hand-injected accumulator state or retained source copy.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex');
const phase = process.argv[2];
assert(['before','after'].includes(phase));
const before = phase === 'before';
const pinned = {
  'core/CandlePatternDetector.js': '583bb1f46049967b475d211ee873b7395091b89e7b2e894aa7eb3f798c8d9114',
  'core/dto/IndicatorSnapshotDTO.js': '77e2e0d313aedff1bf606fb39b4e4e802e658d0cedcf022b6994cd9c8f98b00e',
  'core/CandleHelper.js': '33195306d283e2d0e23868849c87953ee5a6cecbbb74d1cb8c619af16701e5f3',
  'core/ogzTwoPoleOscillator.js': 'de3d5d551f310630558a1864e5b73ecf603a69aad63e9944b4a6f51c0adfe1a1',
  'config/internals.json': '07298e42eca88f463ba81459919dfd34135aae67bfd86c4540c7568eed06925c',
};
for (const [file, expected] of Object.entries(pinned)) assert.equal(sha(file), expected, file);
const settings = JSON.parse(fs.readFileSync(path.join(root, 'config/settings.json'), 'utf8'));
const internals = JSON.parse(fs.readFileSync(path.join(root, 'config/internals.json'), 'utf8'));
assert.equal(settings.indicators.engine.atrPeriod, 14);
assert.equal(settings.indicators.engine.superTrendPeriod, 10);
assert.equal(settings.indicators.engine.superTrendMultiplier, 3);
assert.equal(settings.confidence.candlePatternMinConfidence, 0.7);
assert.equal(internals.candlePatterns.engulfing.trendBonus, 0.15);

const fixtureEnv = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'trend-review-')), 'fixture.env');
fs.writeFileSync(fixtureEnv, [
  'ALPACA_API_KEY=synthetic-review-key',
  'ALPACA_API_SECRET=synthetic-review-secret',
  'KRAKEN_API_KEY=synthetic-review-key',
  'KRAKEN_API_SECRET=synthetic-review-secret',
  'WEBSOCKET_AUTH_TOKEN=synthetic-review-dashboard-token',
].join('\n') + '\n');
process.env.DOTENV_CONFIG_PATH = fixtureEnv;
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader.js'));
ConfigLoader.load({ silent: true });
assert.deepEqual(ConfigLoader.get('indicators.engine'), settings.indicators.engine);
assert.equal(ConfigLoader.get('confidence.candlePatternMinConfidence'), 0.7);
const IndicatorEngine = require(path.join(root, 'core/indicators/IndicatorEngine.js'));
const CandlePatternDetector = require(path.join(root, 'core/CandlePatternDetector.js'));
const checks = [];
function check(name, observed, expected) {
  let passed = true;
  try { assert.deepEqual(observed, expected); } catch { passed = false; }
  checks.push({ name, passed, observed, expected });
}

function market() {
  const engine = new IndicatorEngine({
    ...ConfigLoader.get('indicators.engine'),
    ...ConfigLoader.get('internals.indicators.engine'),
    symbol: 'TSLA', tf: '15m',
  });
  const detector = new CandlePatternDetector();
  const history = [];
  const rows = [];
  function send(open, high, low, close) {
    const candle = { t: 1797292800000 + history.length * 900000,
      o: open, h: high, l: low, c: close, v: 100 };
    assert(Number.isFinite(close) && low > 0);
    assert(high >= Math.max(open, close));
    assert(low <= Math.min(open, close));
    history.push(candle);
    const indicators = engine.updateCandle(candle).indicators;
    const trend = indicators.superTrendDirection ?? null;
    const patterns = detector.detect(history, { rsi: indicators.rsi, trend,
      macd: indicators.macd, volume: indicators.volume });
    const superTrend = structuredClone(engine.getRawState().superTrend);
    const row = { index: history.length - 1, candle, superTrend, trend, patterns };
    rows.push(row);
    return row;
  }
  const flat = price => send(price, price + 0.1, price - 0.1, price);
  for (let i = 0; i < 30; i++) flat(100);
  for (let i = 1; i <= 30; i++) {
    const previous = 100 + (i - 1) * 0.2;
    const close = 100 + i * 0.2;
    send(previous, close + 0.1, previous - 0.1, close);
  }
  for (let i = 0; i < 30; i++) flat(106);
  return { engine, detector, history, rows, send, flat };
}

const steady = market();
for (let i = 0; i < 8; i++) steady.flat(103);
const steadyTail = steady.rows.slice(-8);
check('valid-steady-bars-between-inverted-bands', steadyTail.every(row =>
  row.superTrend.upper < row.candle.c && row.candle.c < row.superTrend.lower), before);
check('steady-closes-do-not-move', new Set(steadyTail.map(row => row.candle.c)).size, 1);
check('inherited-producer-alternates-on-every-steady-bar', steadyTail.slice(1).every((row, index) =>
  row.trend !== steadyTail[index].trend), before);
check('steady-tail-has-one-direction-after-repair', new Set(steadyTail.map(row => row.trend)).size, before ? 2 : 1);

const admissionCases = [];
for (const extraSteadyBars of [0, 1]) {
  const run = market();
  for (let i = 0; i < 8 + extraSteadyBars; i++) run.flat(103);
  run.send(103, 103.07, 102.99, 103.05);
  const decision = run.send(103.05, 103.06, 102.96, 102.975);
  const pattern = decision.patterns.find(row => row.name === 'bearish_engulfing');
  check(`bearish-engulfing-present-${extraSteadyBars}`, Boolean(pattern), true);
  const admitted = Boolean(pattern && pattern.confidence >= ConfigLoader.get('confidence.candlePatternMinConfidence'));
  admissionCases.push({ extraSteadyBars, decision, pattern, admitted,
    precedingRows: run.rows.slice(-5) });
}
check('same-final-OHLC', admissionCases.map(item => {
  const { t, ...ohlcv } = item.decision.candle;
  return ohlcv;
})[0], admissionCases.map(item => {
  const { t, ...ohlcv } = item.decision.candle;
  return ohlcv;
})[1]);
check('confidence-difference-is-configured-trend-bonus',
  Math.abs(Math.abs(admissionCases[0].pattern.confidence - admissionCases[1].pattern.confidence) - (before ? 0.15 : 0)) < 1e-10, true);
check('one-extra-steady-bar-flips-pattern-admission', admissionCases[0].admitted !== admissionCases[1].admitted, before);

const loadedSources = Object.keys(require.cache).filter(file => file.startsWith(root + path.sep)
  && !file.includes(path.sep + 'node_modules' + path.sep)).map(file => ({
  file: path.relative(root, file), sha256: sha(path.relative(root, file)),
}));
const report = {
  question: 'How can trend-dependent candle-pattern confidence used by TradingLoop fail or cost money in this source version?',
  phase, engineSha256: sha('core/indicators/IndicatorEngine.js'),
  base: 'b059a78d04b8181803bc3eae70321157ba934d4b',
  findingOrigin: 'Retained independent valid-candle counterexample',
  executionLimit: 'Exact pinned producer/detector/helper dependencies and internals; working ConfigLoader/settings scaffold is separately identified. No TradingLoop, orchestrator, broker, paper process or provider executed.',
  settingsSha256: sha('config/settings.json'), configLoaderSha256: sha('foundation/ConfigLoader.js'),
  pinnedSources: pinned, loadedSources,
  configuration: { indicators: ConfigLoader.get('indicators.engine'),
    patternFloor: ConfigLoader.get('confidence.candlePatternMinConfidence'),
    engulfing: internals.candlePatterns.engulfing },
  steadyRows: steadyTail, admissionCases, checks,
  result: checks.every(row => row.passed) ? (before ? 'defect-reproduced' : 'corrected-behavior-verified') : 'inconclusive',
};
console.log('TREND_REVIEW_RESULT=' + JSON.stringify(report, null, 2));
process.exitCode = checks.every(row => row.passed) ? 0 : 1;
