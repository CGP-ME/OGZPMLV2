'use strict';

// Actual registered callback, native ingestion/capture and strategy methods.
// All supplied candles and credentials are synthetic; no source methods are mocked.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const mode = process.argv[2];
assert(['before', 'after'].includes(mode));
const source = Object.fromEntries([
  'modules/SmartMoneySweep.js', 'core/StrategyOrchestrator.js', 'tools/strategy-parity.js',
  'modules/MultiTimeframeAdapter.js', 'core/CandleProcessor.js', 'core/TradingLoop.js',
  'core/BacktestRunner.js', 'run-empire-v2.js', 'foundation/ConfigLoader.js',
  'config/settings.json', 'config/internals.json', 'scripts/test-isolated.py',
  'pine-transpiler/modules/SmartMoneySweep-v4.js', 'test/helpers/require-isolation.cjs',
].map(file => {
  const bytes = fs.readFileSync(path.join(root, file));
  return [file, { sha256: crypto.createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length }];
}));
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'sms-native-window-'));
const env = path.join(temp, 'fixture.env');
fs.writeFileSync(env, 'ALPACA_API_KEY=synthetic-sms-key\nALPACA_API_SECRET=synthetic-sms-secret\nKRAKEN_API_KEY=synthetic-sms-key\nKRAKEN_API_SECRET=synthetic-sms-secret\nWEBSOCKET_AUTH_TOKEN=synthetic-sms-token\n');
process.env.DOTENV_CONFIG_PATH = env;
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
ConfigLoader.load({ silent: true });
const { StrategyOrchestrator } = require(path.join(root, 'core/StrategyOrchestrator'));
const SmartMoneySweep = require(path.join(root, 'modules/SmartMoneySweep'));
const policy = ConfigLoader.get('strategies.SmartMoneySweep');
assert.equal(policy.ivbMinutes, 30);
assert.equal(policy.cashSessionStartHour, 9);
assert.equal(policy.cashSessionStartMinute, 30);
const MIN = 60000;
const OPEN = Date.parse('2026-12-16T14:30:00Z');
const scope = { symbol: 'BTC-USD', brokerId: 'kraken', accountId: 'synthetic-sms-account',
  accountIdSource: 'fixture', assetClass: 'crypto', executionMode: 'paper' };
const checks = [];
const cases = [];
function check(name, actual, expected) {
  let pass = true;
  try { assert.deepEqual(actual, expected); } catch { pass = false; }
  checks.push({ name, pass, actual, expected });
}
function bar(offset, minutes, values = [100, 101, 99, 100], timeframe = `${minutes}m`, extra = {}, open = OPEN) {
  const [o, h, l, c] = values;
  assert(h >= Math.max(o, c) && l <= Math.min(o, c) && l > 0);
  return { ...scope, o, h, l, c, v: 1000, t: open + offset * MIN,
    etime: open + (offset + minutes) * MIN, timeframe, historyComplete: true,
    historyOrigin: 'broker_rest', ...extra };
}
const opening1m = () => Array.from({ length: 30 }, (_, i) => bar(i, 1,
  [100, i === 1 ? 105 : 101, i === 26 ? 95 : 99, 100], '1m'));
const opening5m = () => Array.from({ length: 6 }, (_, i) => bar(i * 5, 5,
  [100, i === 0 ? 105 : 101, i === 5 ? 95 : 99, 100], '5m'));
const late5m = () => Array.from({ length: 6 }, (_, i) => bar(30 + i * 5, 5));
const provider = () => ({ ...ConfigLoader.getConfigFileValue('strategies.SmartMoneySweep'),
  debug: ConfigLoader.getInternalsFileValue('observability.smartMoneyDebug') === true });
function priorHistory(timeframe) {
  const module = new SmartMoneySweep(provider);
  const minutes = module._timeframeMinutes(timeframe);
  const required = Math.max(module.getHistoryRequirement(timeframe).requiredBars,
    ConfigLoader.get('orchestrator.minCandlesSmartMoneySweep'));
  const rows = [];
  for (let day = 1; rows.length < required + 10; day++) {
    const dayOpen = OPEN - day * 24 * 60 * MIN;
    // Real native grid starts; a 1h candle is not relabeled to start at 09:30.
    const first = Math.ceil(dayOpen / (minutes * MIN)) * minutes * MIN;
    for (let time = first; time < dayOpen + 390 * MIN; time += minutes * MIN) {
      rows.push(bar((time - dayOpen) / MIN, minutes, undefined, timeframe, {}, dayOpen));
    }
  }
  return rows.sort((a, b) => a.t - b.t);
}
function harness(nativeRows, timeframe, entriesEnabled = false) {
  const orch = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
  const callback = orch.strategies.find(s => s.name === 'SmartMoneySweep');
  assert(callback);
  for (const row of nativeRows) orch.ingestMarketCandle(scope.symbol, row);
  const retained = priorHistory(timeframe);
  const captures = [];
  const results = [];
  function append(row) {
    const index = retained.findIndex(existing => existing.t === row.t && existing.etime === row.etime);
    if (index < 0) retained.push(row); else retained[index] = row;
    retained.sort((a, b) => a.t - b.t);
  }
  function evaluate(row, profileLimit = null) {
    append(row);
    orch.ingestMarketCandle(scope.symbol, row);
    const mtf = orch.captureDecisionMtf(scope.symbol, row);
    const original = JSON.stringify(mtf);
    const strategyHistory = { source: 'fixture_native_retained_input', symbol: scope.symbol,
      timeframe, cutoff: row.etime,
      candles: profileLimit == null ? retained.slice() : retained.slice(-profileLimit) };
    captures.push({ cutoff: mtf.candleEndTime,
      nativeCounts: Object.fromEntries(Object.entries(mtf.candles).map(([tf, rows]) => [tf, rows.length])) });
    const result = callback.evaluate({ priceHistory: retained.slice(-250), entriesEnabled,
      historyReadiness: [], extras: { symbol: scope.symbol, timeframe, mtf, strategyHistory } });
    assert.equal(JSON.stringify(mtf), original, 'Strategy cannot mutate captured native evidence');
    results.push(result);
    return result;
  }
  const instance = () => orch.symbolStrategyModules.get('SmartMoneySweep').get(scope.symbol).get(timeframe);
  return { orch, retained, append, evaluate, instance, captures, results };
}
function inspect(module) {
  return { ivbHigh: module.ivbHigh, ivbLow: module.ivbLow, ivbLocked: module.ivbLocked,
    ivbBarCount: module.ivbBarCount, ivbDirection: module.ivbDirection, sessionDay: module.sessionDay,
    ivbCoverage: module.ivbCoverage ?? null, historyStatus: module.historyStatus };
}
function rangeCase(name, nativeRows, entryRows, before, afterReady, frame = null) {
  const h = harness(nativeRows, entryRows[0].timeframe);
  for (const row of entryRows) h.evaluate(row);
  const state = inspect(h.instance());
  check(`${name}: range`, [state.ivbHigh, state.ivbLow],
    mode === 'before' ? before.range : afterReady ? [105, 95] : [null, null]);
  check(`${name}: locked`, state.ivbLocked, mode === 'before' ? before.locked : afterReady);
  check(`${name}: profile ready under current settings`, state.historyStatus.status, 'ready');
  check(`${name}: observation emits no entries`, h.results.every(result => result === null), true);
  if (mode === 'before') check(`${name}: evaluation count`, state.ivbBarCount, before.count);
  else {
    check(`${name}: window readiness`, state.ivbCoverage.status, afterReady ? 'ready' : 'unavailable');
    check(`${name}: configured start`, state.ivbCoverage.windowStart, OPEN);
    check(`${name}: configured end`, state.ivbCoverage.windowEnd, OPEN + 30 * MIN);
    if (afterReady) {
      check(`${name}: native frame`, state.ivbCoverage.timeframe, frame);
      check(`${name}: exact coverage`, state.ivbCoverage.coveredMilliseconds, 30 * MIN);
      check(`${name}: closed by decision`, state.ivbCoverage.cutoff <= entryRows.at(-1).etime, true);
    }
  }
  cases.push({ name, state, captures: h.captures });
  return h;
}
rangeCase('complete-window-normal-5m', opening1m(), opening5m(),
  { range: [105, 95], locked: true, count: 6 }, true, '1m');
rangeCase('late-start-inside-window', opening1m(), [15, 20, 25, 30, 35, 40].map(offset =>
  bar(offset, 5, offset === 30 ? [100, 130, 80, 100] : [100, 101, offset === 25 ? 95 : 99, 100])),
{ range: [130, 80], locked: true, count: 6 }, true, '1m');
rangeCase('late-start-after-window', opening1m(), late5m(),
  { range: [101, 99], locked: true, count: 6 }, true, '1m');
rangeCase('genuinely-incomplete-opening-window', opening1m().filter((_, i) => i !== 10), late5m(),
  { range: [101, 99], locked: true, count: 6 }, false);
rangeCase('repeated-same-first-bar', opening1m(), Array(6).fill(opening5m()[0]),
  { range: [105, 99], locked: true, count: 6 }, false);
rangeCase('coarse-entry-is-not-opening-evidence', opening1m(),
  [bar(30, 60, [100, 200, 50, 100], '1h'), bar(90, 60, [100, 250, 40, 100], '1h')],
  { range: [250, 40], locked: true, count: 2 }, true, '1m');
rangeCase('late-restart-exact-retained-15m',
  [bar(0, 15, [100, 105, 99, 100], '15m'), bar(15, 15, [100, 101, 95, 100], '15m')],
  [bar(30, 60, undefined, '1h')], { range: [101, 99], locked: false, count: 1 }, true, '15m');
rangeCase('other-account-window-excluded', opening1m().map(row => ({ ...row, accountId: 'other-account' })),
  late5m(), { range: [101, 99], locked: true, count: 6 }, false);

// Actual profile warmup can postpone the first IVB observation beyond 10:00.
{
  const h = harness(opening1m(), '5m');
  const first = h.evaluate(opening5m()[0], 20);
  check('profile-warmup: explicit unavailable', first.status, 'unavailable');
  h.evaluate(late5m()[0]);
  const state = inspect(h.instance());
  check('profile-warmup: recovered declared range', [state.ivbHigh, state.ivbLow],
    mode === 'before' ? [101, 99] : [105, 95]);
  check('profile-warmup: readiness', state.ivbLocked, mode === 'after');
  cases.push({ name: 'profile-warmup', first, state, captures: h.captures });
}

// The same wrong range reaches the actual long/short confidence functions.
for (const short of [false, true]) {
  const name = `confidence-${short ? 'short' : 'long'}`;
  const h = harness(opening1m(), '5m');
  for (const row of late5m()) h.evaluate(row);
  h.evaluate(bar(60, 5, short ? [100, 101, 97.5, 98] : [100, 102.5, 99, 102]));
  const module = h.instance();
  const history = h.retained.slice(-250);
  const vp = module._computeVolumeProfile(module._buildVpSlice(h.retained, module.historyStatus.required));
  const volAvg = module._smaVolume(history, module.volAvgLen);
  const cc = history.slice(-(module.sweepMaxOffset + 1)).reverse().map(row => module._classifyCandle(row, volAvg));
  const result = module[short ? '_scoreShort' : '_scoreLong'](cc, -1, vp,
    module._computeCVDDivergence(history), module._detectExhaustion(history), history);
  check(`${name}: actual direction`, module.ivbDirection, mode === 'before' ? short ? -1 : 1 : 0);
  check(`${name}: actual confidence contribution`, result.details[0], mode === 'before' ? short ? 'IVB↓' : 'IVB↑' : 'IVB~');
  const state = inspect(module);
  // A genuine later close beyond the declared range still sets first direction.
  h.evaluate(bar(65, 5, short ? [100, 101, 93, 94] : [100, 107, 99, 106]));
  check(`${name}: valid later breakout`, module.ivbDirection, short ? -1 : 1);
  cases.push({ name, state, score: result, later: inspect(module) });
}

// IVB remains one contribution, not a new global signal gate. Preserve actual
// native VP-sweep entries and exit geometry when opening evidence is unavailable.
for (const short of [false, true]) {
  const name = `non-IVB-${short ? 'short' : 'long'}-entry`;
  const h = harness([], '5m', true);
  const sweep = bar(20, 5, short ? [99.8, 102, 99.6, 99.8] : [100.2, 100.4, 98, 100.2], '5m', { v: 3000 });
  h.append(sweep);
  h.orch.ingestMarketCandle(scope.symbol, sweep);
  const result = h.evaluate(bar(25, 5, short ? [99.8, 99.9, 99.4, 99.5] : [100.2, 100.6, 100.1, 100.5], '5m', { v: 2000 }));
  check(`${name}: emitted direction`, result?.direction, short ? 'sell' : 'buy');
  check(`${name}: valid stop and target`, short
    ? result?.overrideLevels?.stopLoss > 99.5 && result?.overrideLevels?.takeProfit < 99.5
    : result?.overrideLevels?.stopLoss < 100.5 && result?.overrideLevels?.takeProfit > 100.5, true);
  check(`${name}: IVB not locked`, h.instance().ivbLocked, false);
  if (mode === 'after') check(`${name}: unavailable IVB visible`, h.instance().ivbCoverage.status, 'unavailable');
  cases.push({ name, state: inspect(h.instance()), result });
}

function parityCase(name, rows, minBar, missingMetadata) {
  const filename = path.join(temp, `${name}.json`);
  // Aliases preserve the same native row values for the existing Pine input API.
  fs.writeFileSync(filename, JSON.stringify(rows.map(row => ({ ...row, open: row.o, high: row.h,
    low: row.l, close: row.c, volume: row.v, timestamp: row.t }))));
  const command = ['tools/strategy-parity.js', '--preset', 'smartmoney', '--candles', filename,
    '--all', '--min-bar', String(minBar)];
  const run = spawnSync(process.execPath, command, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  const marker = '\n--- Strategy parity ---\n';
  const index = run.stdout.indexOf(marker);
  const result = index < 0 ? null : JSON.parse(run.stdout.slice(index + marker.length));
  // The baseline exposed an existing Pine compiler refusal before comparison.
  // Do not replace the Pine implementation or treat that failure as parity proof.
  const metadataRefusal = mode === 'after' && missingMetadata;
  check(`${name}: actual CLI outcome`, run.status, metadataRefusal ? 2 : 1);
  check(`${name}: explicit completeness`, result?.status ?? null, metadataRefusal ? 'unavailable' : null);
  if (metadataRefusal) check(`${name}: no claimed comparisons`, result.compared, 0);
  else check(`${name}: inherited Pine refusal stays visible`, run.stderr.includes('PINE_LOAD_REFUSED'), true);
  cases.push({ name, command, status: run.status, error: run.error?.message ?? null,
    stdout: run.stdout, stderr: run.stderr, result });
}
const parityPrior = priorHistory('5m');
parityCase('parity-missing-metadata', late5m().map(({ etime, historyComplete, accountId, ...row }) => row), 0, true);
parityCase('parity-complete-native-window', [...parityPrior, ...opening5m()], parityPrior.length + 5, false);
parityCase('parity-incomplete-native-window', [...parityPrior, ...late5m()], parityPrior.length, false);

const failed = checks.filter(check => !check.pass);
console.log('SMS_NATIVE_WINDOW_SUMMARY=' + JSON.stringify({ mode, source, policy,
  profileInput: 'Synthetic same-frame retained history; CandleStore retention itself is not exercised.',
  checks, cases, passed: checks.length - failed.length, total: checks.length, failed }, null, 2));
if (failed.length) process.exitCode = 1;
