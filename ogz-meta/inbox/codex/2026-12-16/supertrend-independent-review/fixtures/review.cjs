'use strict';

// Independent lifecycle review: no author fixture/results, no replaced methods.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex');
const pinned = {
  'core/indicators/IndicatorEngine.js': '5d795aff23a042dc86ccfbb0a269535d2f111a4a1d9cb6246c79739d422d96ca',
  'core/CandlePatternDetector.js': '583bb1f46049967b475d211ee873b7395091b89e7b2e894aa7eb3f798c8d9114',
  'core/CandleHelper.js': '33195306d283e2d0e23868849c87953ee5a6cecbbb74d1cb8c619af16701e5f3',
  'core/dto/IndicatorSnapshotDTO.js': '77e2e0d313aedff1bf606fb39b4e4e802e658d0cedcf022b6994cd9c8f98b00e',
  'core/ogzTwoPoleOscillator.js': 'de3d5d551f310630558a1864e5b73ecf603a69aad63e9944b4a6f51c0adfe1a1',
  'config/internals.json': '07298e42eca88f463ba81459919dfd34135aae67bfd86c4540c7568eed06925c',
};
for (const [file, expected] of Object.entries(pinned)) assert.equal(sha(file), expected, file);
const settings = JSON.parse(fs.readFileSync(path.join(root, 'config/settings.json'), 'utf8'));
const envFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'supertrend-review-')), 'fixture.env');
fs.writeFileSync(envFile, [
  'ALPACA_API_KEY=synthetic-review-key', 'ALPACA_API_SECRET=synthetic-review-secret',
  'KRAKEN_API_KEY=synthetic-review-key', 'KRAKEN_API_SECRET=synthetic-review-secret',
  'WEBSOCKET_AUTH_TOKEN=synthetic-review-dashboard-token',
].join('\n') + '\n');
process.env.DOTENV_CONFIG_PATH = envFile;
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader.js'));
ConfigLoader.load({ silent: true });
assert.deepEqual(ConfigLoader.get('indicators.engine'), settings.indicators.engine);
const IndicatorEngine = require(path.join(root, 'core/indicators/IndicatorEngine.js'));
const CandlePatternDetector = require(path.join(root, 'core/CandlePatternDetector.js'));
const configuredCapacity = ConfigLoader.get('internals.indicators.engine.maxCandles');
const checks = [];
const cases = [];
const state = engine => {
  const published = engine.getSnapshot().indicators;
  return { bands: structuredClone(engine.superTrendState),
    publishedDirection: published.superTrendDirection ?? null,
    publishedValue: published.superTrend ?? null };
};
function check(name, actual, expected) {
  let pass = true;
  try { assert.deepEqual(actual, expected); } catch { pass = false; }
  checks.push({ name, pass, actual, expected });
}
function engine(capacity = configuredCapacity) {
  return new IndicatorEngine({ ...ConfigLoader.get('indicators.engine'),
    ...ConfigLoader.get('internals.indicators.engine'), symbol: 'TSLA', tf: '15m', maxCandles: capacity });
}
function bar(index, values, mirror = false, offset = 0) {
  const [open, high, low, close] = values;
  const row = mirror ? { o: 200 - open, h: 200 - low, l: 200 - high, c: 200 - close, v: 100 }
    : { o: open, h: high, l: low, c: close, v: 100 };
  row.t = 1797292800000 + offset + index * 900000;
  assert(row.l > 0 && row.h >= Math.max(row.o, row.c) && row.l <= Math.min(row.o, row.c));
  return row;
}
function counterexample(mirror, extraSteadyBars) {
  const rows = [];
  const add = values => rows.push(bar(rows.length, values, mirror));
  const flat = price => add([price, price + 0.1, price - 0.1, price]);
  for (let i = 0; i < 30; i++) flat(100);
  for (let i = 1; i <= 30; i++) add([100 + (i - 1) * 0.2, 100 + i * 0.2 + 0.1,
    100 + (i - 1) * 0.2 - 0.1, 100 + i * 0.2]);
  for (let i = 0; i < 30; i++) flat(106);
  for (let i = 0; i < 8 + extraSteadyBars; i++) flat(103);
  add([103, 103.07, 102.99, 103.05]);
  add([103.05, 103.06, 102.96, 102.975]);
  return rows;
}

for (const mirror of [false, true]) {
  const outcomes = [];
  for (const extra of [0, 1]) {
    const input = counterexample(mirror, extra);
    const actual = engine();
    const stream = [];
    for (const candle of input) {
      actual.updateCandle(candle);
      stream.push({ candle, ...state(actual) });
    }
    const steady = stream.slice(90, -2);
    check(`steady-direction-${mirror}-${extra}`, [...new Set(steady.map(row => row.publishedDirection))], [mirror ? 'up' : 'down']);
    const indicators = actual.getSnapshot().indicators;
    const patterns = new CandlePatternDetector().detect(input, { trend: indicators.superTrendDirection,
      rsi: indicators.rsi, macd: indicators.macd, volume: indicators.volume });
    const pattern = patterns.find(row => row.name === (mirror ? 'bullish_engulfing' : 'bearish_engulfing'));
    check(`pattern-remains-detected-${mirror}-${extra}`, Boolean(pattern), true);
    outcomes.push({ extraSteadyBars: extra, steady, final: state(actual), pattern,
      admitted: Boolean(pattern && pattern.confidence >= ConfigLoader.get('confidence.candlePatternMinConfidence')) });
  }
  check(`steady-padding-preserves-confidence-${mirror}`, outcomes[0].pattern?.confidence, outcomes[1].pattern?.confidence);
  check(`steady-padding-preserves-admission-${mirror}`, outcomes[0].admitted, outcomes[1].admitted);
  cases.push({ name: mirror ? 'mirrored-counterexample' : 'original-counterexample', outcomes });
}

function waves(count, offset = 0) {
  const rows = [];
  for (let i = 0; i < count; i++) {
    const close = 100 + 2.8 * Math.sin(i / 35) + 0.8 * Math.sin(i / 6);
    const open = rows.at(-1)?.c ?? close;
    rows.push(bar(i, [open, Math.max(open, close) + 0.12 + (i % 7) * 0.01,
      Math.min(open, close) - 0.08 - (i % 5) * 0.01, close], false, offset));
  }
  return rows;
}

// Actual configured capacity, compared to an otherwise identical control that
// has enough room not to roll over. State is never assigned by this fixture.
{
  const input = waves(configuredCapacity + 3);
  const bounded = engine();
  const control = engine(configuredCapacity + 10);
  const differences = [];
  const boundary = [];
  for (let i = 0; i < input.length; i++) {
    bounded.updateCandle(input[i]); control.updateCandle(input[i]);
    const a = state(bounded), b = state(control);
    if (JSON.stringify(a) !== JSON.stringify(b)) differences.push({ index: i, bounded: a, control: b });
    if (i >= configuredCapacity - 2) boundary.push({ index: i, state: a });
  }
  check('configured-capacity-stream-equivalence', differences, []);
  check('configured-capacity-reached-actual-rollover',
    [bounded._previousCandleChunk.length, bounded._currentCandleChunk.length, bounded.candles.length],
    [configuredCapacity, 3, configuredCapacity]);
  cases.push({ name: 'configured-capacity-rollover', configuredCapacity,
    controlFixtureOnlyCapacity: configuredCapacity + 10, candles: input.length, boundary });
}

// A smaller fixture-only capacity exercises several retained checkpoints with
// bounded replay cost. Fresh batch controls use the configured production cap.
{
  let input = waves(269);
  const bounded = engine(64);
  for (const candle of input) bounded.updateCandle(candle);
  const compareFresh = name => {
    const fresh = engine(); fresh.computeBatch(input);
    check(name, state(bounded), state(fresh));
    cases.push({ name, fixtureOnlyCapacity: 64, referenceCapacity: configuredCapacity,
      candleCount: input.length, state: state(bounded),
      retainedChunks: [bounded._previousCandleChunk.length, bounded._currentCandleChunk.length] });
  };
  compareFresh('multiple-retained-rollovers-match-fresh-batch');
  const revised = { ...input.at(-1), c: input.at(-1).c + 0.7,
    h: Math.max(input.at(-1).h, input.at(-1).c + 0.8) };
  input[input.length - 1] = revised;
  bounded.updateCandle(revised);
  compareFresh('latest-candle-revision-matches-fresh-batch');
  const beforeRepeat = state(bounded);
  bounded.updateCandle(revised);
  check('repeated-latest-candle-is-idempotent', state(bounded), beforeRepeat);
  input[210] = { ...input[210], c: input[210].c - 0.5, l: Math.min(input[210].l, input[210].c - 0.6) };
  bounded.updateCandle(input[210]);
  compareFresh('retained-older-revision-matches-fresh-batch');
  input[204] = { ...input[204], c: input[204].c + 0.4, h: Math.max(input[204].h, input[204].c + 0.5) };
  input[260] = { ...input[260], c: input[260].c - 0.4, l: Math.min(input[260].l, input[260].c - 0.5) };
  bounded.updateCandles([input[260], input[204]]);
  compareFresh('historical-batch-revision-matches-fresh-batch');
  const beforeDuplicate = state(bounded);
  bounded.updateCandles([input[260], input[204]]);
  check('duplicate-hydration-is-idempotent', state(bounded), beforeDuplicate);
  input = waves(100, 400000000);
  bounded.computeBatch(input);
  compareFresh('batch-reset-discards-old-band-state');
  bounded.computeBatch([]);
  check('empty-batch-reset-clears-trend', state(bounded), {
    bands: { upper: null, lower: null, trend: null, value: null }, publishedDirection: null, publishedValue: null });
}

{
  const input = waves(269);
  const delayed = engine(64);
  for (let i = 0; i < input.length; i++) if (i !== 230) delayed.updateCandle(input[i]);
  delayed.updateCandle(input[230]);
  const fresh = engine(); fresh.computeBatch(input);
  check('late-missing-retained-candle-matches-fresh-batch', state(delayed), state(fresh));
  cases.push({ name: 'late-missing-retained-candle', delayedIndex: 230, state: state(delayed) });
}

const report = { candidate: 'c3bb6dd6d88aa46900dcbb75a8bc25cb1b2b6341',
  base: '0374364ac55189c2a09eaddd1a8e0c771e2e6798', pinnedSources: pinned,
  formulaReference: 'https://www.tradingview.com/support/solutions/43000634738-supertrend/',
  verification: 'Actual public engine/detector methods; independent counterexamples and lifecycle equivalence; no replacement of methods or state.',
  fixtureSha256: sha(path.relative(root, __filename)),
  settingsSha256: sha('config/settings.json'), configLoaderSha256: sha('foundation/ConfigLoader.js'),
  settings: { engine: ConfigLoader.get('indicators.engine'), patternFloor: ConfigLoader.get('confidence.candlePatternMinConfidence') },
  checks, cases, checked: checks.length, passed: checks.filter(row => row.pass).length,
  loadedSources: Object.keys(require.cache).filter(file => file.startsWith(root + path.sep)
    && !file.includes(path.sep + 'node_modules' + path.sep)).map(file => ({ file: path.relative(root, file), sha256: sha(path.relative(root, file)) })),
};
console.log('SUPERTREND_INDEPENDENT_REVIEW=' + JSON.stringify(report, null, 2));
process.exitCode = checks.every(row => row.pass) ? 0 : 1;
