'use strict';

// Actual native ingestion, immutable decision capture and registered ORB callback.
// Supplied rows and disposable credentials are synthetic; no real state is loaded.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const mode = process.argv[2];
assert(['before', 'after'].includes(mode));
const source = Object.fromEntries([
  'modules/OpeningRangeBreakout.js', 'modules/FairValueGapDetector.js',
  'core/StrategyOrchestrator.js', 'modules/MultiTimeframeAdapter.js',
  'core/CandleProcessor.js', 'core/TradingLoop.js', 'core/BacktestRunner.js',
  'run-empire-v2.js', 'foundation/ConfigLoader.js', 'config/settings.json',
  'config/internals.json', 'scripts/test-isolated.py', 'test/helpers/require-isolation.cjs',
].map(file => {
  const bytes = fs.readFileSync(path.join(root, file));
  return [file, { sha256: crypto.createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length }];
}));
const env = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'orb-native-window-')), 'fixture.env');
fs.writeFileSync(env, 'ALPACA_API_KEY=synthetic-orb-key\nALPACA_API_SECRET=synthetic-orb-secret\nKRAKEN_API_KEY=synthetic-orb-key\nKRAKEN_API_SECRET=synthetic-orb-secret\nWEBSOCKET_AUTH_TOKEN=synthetic-orb-token\n');
process.env.DOTENV_CONFIG_PATH = env;
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
ConfigLoader.load({ silent: true });
const { StrategyOrchestrator } = require(path.join(root, 'core/StrategyOrchestrator'));
const OpeningRangeBreakout = require(path.join(root, 'modules/OpeningRangeBreakout'));
const policy = ConfigLoader.get('strategies.OpeningRangeBreakout');
const exits = ConfigLoader.get('exitContracts.OpeningRangeBreakout');
assert.equal(policy.sessionOpenET, '09:30');
assert.equal(policy.sessionTimeZone, 'America/New_York');
assert.equal(policy.orDurationMinutes, 15);
assert.equal(policy.orMinWidthAtr, 0);
const MIN = 60000;
const OPEN = Date.parse('2026-12-16T14:30:00Z');
const scope = { symbol: 'BTC-USD', brokerId: 'kraken', accountId: 'synthetic-orb-account',
  accountIdSource: 'fixture', assetClass: 'crypto', executionMode: 'paper' };
const checks = [];
const cases = [];
function check(name, actual, expected) {
  let pass = true;
  try { assert.deepEqual(actual, expected); } catch { pass = false; }
  checks.push({ name, pass, actual, expected });
}
function bar(offset, minutes, values, timeframe, extra = {}, open = OPEN) {
  const [o, h, l, c] = values;
  assert(h >= Math.max(o, c) && l <= Math.min(o, c) && l > 0);
  return { ...scope, o, h, l, c, v: 1000, t: open + offset * MIN,
    etime: open + (offset + minutes) * MIN, timeframe, historyComplete: true,
    historyOrigin: 'broker_rest', historyObservedAt: open + 120 * MIN, ...extra };
}
function minuteHistory(extra = {}) {
  return Array.from({ length: 15 }, (_, i) => bar(i, 1,
    [100, i === 1 ? 105 : 101, i === 12 ? 95 : 99, 100], '1m', extra));
}
const opening5m = () => [bar(0, 5, [100, 105, 99, 100], '5m'),
  bar(5, 5, [100, 101, 99, 100], '5m'), bar(10, 5, [100, 101, 95, 100], '5m')];
const after5m = () => bar(15, 5, [100, 101, 99, 100], '5m');
function harness(nativeRows, timeframe, entriesEnabled = true) {
  const orch = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
  const callback = orch.strategies.find(s => s.name === 'OpeningRangeBreakout');
  assert(callback);
  for (const row of nativeRows) orch.ingestMarketCandle(scope.symbol, row);
  const history = [];
  const captures = [];
  const results = [];
  function evaluate(row) {
    history.push(row);
    orch.ingestMarketCandle(scope.symbol, row);
    const mtf = orch.captureDecisionMtf(scope.symbol, row);
    const original = JSON.stringify(mtf);
    captures.push({ cutoff: mtf.candleEndTime,
      nativeCounts: Object.fromEntries(Object.entries(mtf.candles).map(([tf, rows]) => [tf, rows.length])) });
    const result = callback.evaluate({ priceHistory: history, entriesEnabled,
      extras: { symbol: scope.symbol, timeframe, mtf } });
    assert.equal(JSON.stringify(mtf), original, 'Strategy cannot mutate the captured native packet');
    results.push(result);
    return result;
  }
  const instance = () => orch.symbolStrategyModules.get('OpeningRangeBreakout').get(scope.symbol).get(timeframe);
  return { orch, evaluate, instance, captures, results };
}
function inspect(module) {
  const state = module.getState();
  return { ...state, openingRangeCoverage: state.openingRangeCoverage ?? null,
    fvgFrames: module.fvgScanCandles.map(row => row.timeframe),
    fvgTimes: module.fvgScanCandles.map(row => row.t) };
}
function runRangeCase(name, nativeRows, entryRows, before, afterReady, chosenFrame = null) {
  const h = harness(nativeRows, entryRows[0].timeframe);
  for (const row of entryRows) h.evaluate(row);
  const state = inspect(h.instance());
  const observedRange = state.openingRange ? [state.openingRange.high, state.openingRange.low] : null;
  check(`${name}: exact range`, observedRange, mode === 'before' ? before.range : afterReady ? [105, 95] : null);
  check(`${name}: no entry from range collection`, h.results.every(result => result === null), true);
  if (mode === 'before') check(`${name}: baseline phase`, state.state, before.state);
  else {
    check(`${name}: coverage readiness`, state.openingRangeCoverage.status, afterReady ? 'ready' : 'unavailable');
    check(`${name}: declared start`, state.orWindowStartMs, OPEN);
    check(`${name}: declared end`, state.orWindowEndMs, OPEN + 15 * MIN);
    check(`${name}: coverage uses an available decision cutoff`,
      state.openingRangeCoverage.cutoff <= entryRows.at(-1).etime, true);
    if (afterReady) {
      check(`${name}: actual selected native frame`, state.openingRangeCoverage.timeframe, chosenFrame);
      check(`${name}: ready range state`, state.state, 'WATCHING_FOR_BREAK');
      check(`${name}: full exact coverage`, state.openingRangeCoverage.coveredMilliseconds, 15 * MIN);
      check(`${name}: entire window was closed when captured`,
        state.openingRangeCoverage.cutoff >= OPEN + 15 * MIN, true);
    } else {
      check(`${name}: unavailable range cannot break`, state.breakoutDirection, null);
    }
  }
  cases.push({ name, state, captures: h.captures });
}
runRangeCase('normal-5m-complete-1m', minuteHistory(), [...opening5m(), after5m()],
  { range: [105, 95], state: 'WATCHING_FOR_BREAK' }, true, '1m');
runRangeCase('late-inside-window', minuteHistory(), [opening5m()[2], after5m()],
  { range: [101, 95], state: 'WATCHING_FOR_BREAK' }, true, '1m');
runRangeCase('late-after-window', minuteHistory(), [after5m()],
  { range: null, state: 'WAITING_FOR_OPEN' }, true, '1m');
for (const [name, missing] of [['missing-head', 0], ['missing-interior', 5], ['missing-tail', 14]]) {
  runRangeCase(name, minuteHistory().filter((_, i) => i !== missing), [opening5m()[2], after5m()],
    { range: [101, 95], state: 'WATCHING_FOR_BREAK' }, false);
}
runRangeCase('incomplete-native-rows', minuteHistory({ historyComplete: false }), [opening5m()[2], after5m()],
  { range: [101, 95], state: 'WATCHING_FOR_BREAK' }, false);
runRangeCase('other-account-native-rows', minuteHistory({ accountId: 'different-synthetic-account' }), [opening5m()[2], after5m()],
  { range: [101, 95], state: 'WATCHING_FOR_BREAK' }, false);
runRangeCase('future-native-rows-excluded', minuteHistory(), [opening5m()[1]],
  { range: [101, 99], state: 'COLLECTING_OR' }, false);
runRangeCase('coarse-entry-starts-inside-window', minuteHistory(), [bar(0, 60, [100, 200, 50, 100], '1h'), bar(60, 60, [100, 101, 99, 100], '1h')],
  { range: [200, 50], state: 'WATCHING_FOR_BREAK' }, true, '1m');
runRangeCase('coarse-entry-straddles-open', minuteHistory(), [bar(-30, 60, [100, 200, 50, 100], '1h')],
  { range: null, state: 'WAITING_FOR_OPEN' }, true, '1m');
runRangeCase('late-restart-exact-retained-15m-no-opening-1m', [bar(0, 15, [100, 105, 95, 100], '15m')], [bar(60, 60, [100, 101, 99, 100], '1h')],
  { range: null, state: 'WAITING_FOR_OPEN' }, true, '15m');
runRangeCase('exact-native-5m-sequence', opening5m(), [bar(30, 60, [100, 101, 99, 100], '1h')],
  { range: null, state: 'WAITING_FOR_OPEN' }, true, '5m');
runRangeCase('oversized-native-cannot-fill-window', [bar(0, 30, [100, 200, 50, 100], '30m')], [bar(30, 60, [100, 101, 99, 100], '1h')],
  { range: null, state: 'WAITING_FOR_OPEN' }, false);

// Preserve actual entry-frame FVG pattern, order hints and exit geometry in both directions.
for (const short of [false, true]) for (const enabled of [false, true]) {
  const name = `entry-FVG-${short ? 'short' : 'long'}-${enabled ? 'entries' : 'observe'}`;
  const h = harness(minuteHistory(), '5m', enabled);
  for (const row of opening5m()) h.evaluate(row);
  const shapes = [[100, 106, 99, 105.5], [106, 108, 105.5, 107], [107.5, 109, 107, 108]];
  for (let i = 0; i < shapes.length; i++) {
    const [o, hi, lo, c] = shapes[i];
    h.evaluate(bar(15 + i * 5, 5, short ? [200 - o, 200 - lo, 200 - hi, 200 - c] : shapes[i], '5m'));
  }
  const result = h.results.at(-1);
  const state = inspect(h.instance());
  check(`${name}: signal direction`, result?.direction ?? null, enabled ? short ? 'sell' : 'buy' : null);
  check(`${name}: native entry frames retained`, state.fvgFrames, ['5m', '5m', '5m']);
  check(`${name}: entry candle identities retained`, state.fvgTimes, [15, 20, 25].map(x => OPEN + x * MIN));
  if (enabled) {
    const entry = short ? 93 : 107;
    const stop = short ? 101 * (1 + exits.stopBufferPct / 100) : 99 * (1 - exits.stopBufferPct / 100);
    const target = short ? entry - (stop - entry) * exits.targetRR : entry + (entry - stop) * exits.targetRR;
    check(`${name}: order hint`, result.orderTypeHint, 'LIMIT');
    check(`${name}: entry price`, result.limitPrice, entry);
    check(`${name}: structural stop`, result.signalData.stop, stop);
    check(`${name}: structural target`, result.signalData.target, target);
    check(`${name}: consumed state`, state.state, 'DONE');
  }
  cases.push({ name, state, result });
}

if (mode === 'after') {
  // Fixture-local nonzero control exercises the unchanged width-filter timing;
  // production configuration remains orMinWidthAtr=0 throughout both runs.
  const widthModule = new OpeningRangeBreakout(() => ({ ...policy, orMinWidthAtr: 1 }), () => exits);
  const native = minuteHistory();
  for (const entry of opening5m()) {
    widthModule.update(entry, { candleEndTime: entry.etime,
      candles: { '1m': native.filter(row => row.etime <= entry.etime) } });
  }
  check('width-filter-boundary: complete native coverage', widthModule.getState().openingRangeCoverage.status, 'ready');
  check('width-filter-boundary: waits for outside entry close', widthModule.state, 'COLLECTING_OR');
  const outside = bar(15, 5, [100, 120, 80, 100], '5m');
  const widthResult = widthModule.update(outside, { candleEndTime: outside.etime, candles: { '1m': native } });
  check('width-filter-boundary: unchanged width', widthModule.openingRange.width, 10);
  check('width-filter-boundary: includes first outside bar in existing mean', widthModule.state, 'DONE');
  check('width-filter-boundary: failed width emits no entry', widthResult, null);
  cases.push({ name: 'width-filter-boundary', state: inspect(widthModule), fixtureOnlyWidthMultiplier: 1 });

  // Direct API receives the same explicit captured native packet and existing clock policy.
  for (const [name, open] of [['winter-clock', OPEN], ['summer-clock', Date.parse('2026-06-16T13:30:00Z')]]) {
    const module = new OpeningRangeBreakout(() => policy, () => exits);
    const entry = bar(30, 5, [100, 101, 99, 100], '5m', {}, open);
    const native = bar(0, 15, [100, 105, 95, 100], '15m', {}, open);
    module.update(entry, { candleEndTime: entry.etime, candles: { '15m': [native] } });
    check(`${name}: unchanged configured session start`, module.getState().orWindowStartMs, open);
    check(`${name}: real fifteen-minute range`, [module.openingRange.high, module.openingRange.low], [105, 95]);
    const nextPreopen = bar(-30, 5, [100, 101, 99, 100], '5m', {}, open + 86400000);
    module.observe(nextPreopen, { candleEndTime: nextPreopen.etime, candles: { '15m': [native] } });
    check(`${name}: next session resets range`, module.openingRange, null);
    check(`${name}: previous session not substituted`, module.getState().openingRangeCoverage.status, 'unavailable');
  }
}
const totals = { checked: checks.length, passed: checks.filter(c => c.pass).length, failed: checks.filter(c => !c.pass).length };
console.log('ORB_WINDOW_SUMMARY=' + JSON.stringify({ mode, interpretation: mode === 'before' ? 'Diagnostic baseline, including known incorrect coverage.' : 'Exact native-window coverage with unchanged entry-frame FVG geometry.', source, policy, cases, checks, totals }));
process.exitCode = totals.failed ? 1 : 0;
