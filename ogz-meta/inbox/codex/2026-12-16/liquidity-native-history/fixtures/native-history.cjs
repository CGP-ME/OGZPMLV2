'use strict';

// Actual native-frame storage, decision capture, registered strategy and detector.
// All candles and credentials here are synthetic; no production state is imported.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const expectation = process.argv[2];
assert(['before', 'after'].includes(expectation));
const sourcePaths = [
  'modules/LiquiditySweepDetector.js', 'core/StrategyOrchestrator.js',
  'core/CandleProcessor.js', 'core/PipelineSnapshot.js', 'core/TradingLoop.js', 'run-empire-v2.js',
  'modules/MultiTimeframeAdapter.js', 'core/IndicatorCalculator.js',
  'core/CandleHelper.js', 'foundation/ConfigLoader.js',
  'config/settings.json', 'config/internals.json',
  'scripts/test-isolated.py', 'test/helpers/require-isolation.cjs',
];
const source = Object.fromEntries(sourcePaths.map(file => {
  const bytes = fs.readFileSync(path.join(root, file));
  return [file, { sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
    bytes: bytes.length, lines: bytes.toString('utf8').split('\n').length - 1 }];
}));
const settings = JSON.parse(fs.readFileSync(path.join(root, 'config/settings.json'), 'utf8'));
const envFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'liquidity-native-history-')), 'fixture.env');
fs.writeFileSync(envFile, [
  'ALPACA_API_KEY=synthetic-native-history-key', 'ALPACA_API_SECRET=synthetic-native-history-secret',
  'KRAKEN_API_KEY=synthetic-native-history-key', 'KRAKEN_API_SECRET=synthetic-native-history-secret',
  'WEBSOCKET_AUTH_TOKEN=synthetic-native-history-dashboard-token',
].join('\n') + '\n');
process.env.DOTENV_CONFIG_PATH = envFile;
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader.js'));
ConfigLoader.load({ silent: true });
assert.deepEqual(ConfigLoader.get('strategies.LiquiditySweep'), settings.strategies.LiquiditySweep);
const { StrategyOrchestrator } = require(path.join(root, 'core/StrategyOrchestrator.js'));
const LiquiditySweepDetector = require(path.join(root, 'modules/LiquiditySweepDetector.js'));
const PipelineSnapshot = require(path.join(root, 'core/PipelineSnapshot.js'));
const telemetry = new PipelineSnapshot({}, { ...ConfigLoader.get('internals.pipelineSnapshot'),
  outputFile: path.join(path.dirname(envFile), 'pipeline-snapshot.jsonl') });
telemetry.stop();
const policy = ConfigLoader.get('strategies.LiquiditySweep');
assert.equal(policy.atrPeriod, 14);
assert.equal(policy.sweepLookbackBars, 50);
assert.equal(policy.openingRangeMinutes, 15);
assert.equal(policy.sessionOpenHour, 14);
assert.equal(policy.sessionOpenMinute, 30);
const DAY = 86400000;
const OPEN = Date.parse('2026-12-16T14:30:00.000Z');
const DAY_START = Date.parse('2026-12-16T00:00:00.000Z');
const scope = { symbol: 'BTC-USD', brokerId: 'kraken', accountId: 'synthetic-paper-account',
  accountIdSource: 'fixture', assetClass: 'crypto', executionMode: 'paper' };
const checks = [];
const cases = [];
function check(name, actual, expected) {
  let pass = true;
  try { assert.deepEqual(actual, expected); } catch { pass = false; }
  checks.push({ name, pass, actual, expected });
}
function candle(start, interval, values, timeframe, extra = {}) {
  const [o, h, l, c] = values;
  assert(l > 0 && h >= Math.max(o, c) && l <= Math.min(o, c));
  return { ...scope, o, h, l, c, v: 1000, t: start, etime: start + interval,
    timeframe, historyOrigin: 'broker_rest', historyComplete: true,
    historyObservedAt: OPEN + DAY, ...extra };
}
function mirrored(values, mirror) {
  if (!mirror) return values;
  const [o, h, l, c] = values;
  return [198 - o, 198 - l, 198 - h, 198 - c];
}
function inspect(detector) {
  return { phase: detector.state.phase, dailyATR: detector.state.dailyATR,
    dailyCount: detector.state.dailyCandles.length,
    priorHighCount: detector.state.priorHighs.length,
    priorLowCount: detector.state.priorLows.length,
    priorHighs: [...detector.state.priorHighs], priorLows: [...detector.state.priorLows],
    dailyCandles: structuredClone(detector.state.dailyCandles),
    box: structuredClone(detector.state.box),
    entryWindowBars: detector._entryWindowBars, openingRangeBars: detector._openingRangeBars };
}
function runCase(timeframe, mirror, entriesEnabled, nativeAvailable = true) {
  const interval = Number(timeframe.slice(0, -1)) * 60000;
  const name = `${timeframe}/${mirror ? 'low-sweep' : 'high-sweep'}/${entriesEnabled ? 'entries' : 'observe'}/${nativeAvailable ? 'native-history' : 'missing-history'}`;
  const orch = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
  const strategy = orch.strategies.find(row => row.name === 'LiquiditySweep');
  assert(strategy, 'Current registered LiquiditySweep closure must be present');
  const daily = [];
  if (nativeAvailable) {
    for (let day = 50; day > 0; day--) {
      const row = candle(DAY_START - day * DAY, DAY, [99, 100, 98, 99], '1d');
      daily.push(row);
      orch.ingestMarketCandle(scope.symbol, row);
    }
    // Real capture must omit account-mismatched, incomplete and future bars.
    orch.ingestMarketCandle(scope.symbol, candle(DAY_START - 51 * DAY, DAY,
      [99, 200, 1, 99], '1d', { accountId: 'different-synthetic-account' }));
    orch.ingestMarketCandle(scope.symbol, candle(DAY_START, DAY,
      [99, 200, 1, 99], '1d', { historyComplete: false }));
    orch.ingestMarketCandle(scope.symbol, candle(DAY_START + DAY, DAY,
      [99, 200, 1, 99], '1d'));
  }
  const history = [];
  const minimum = ConfigLoader.get('orchestrator.minCandlesSweep');
  for (let i = minimum; i > 0; i--) {
    const row = candle(OPEN - i * interval, interval, [99, 99.1, 98.9, 99], timeframe);
    history.push(row);
    orch.ingestMarketCandle(scope.symbol, row);
  }
  const captures = [];
  function evaluate(row, append) {
    if (append) {
      history.push(row);
      orch.ingestMarketCandle(scope.symbol, row);
    }
    const mtf = orch.captureDecisionMtf(scope.symbol, row);
    captures.push({ t: row.t, etime: row.etime, dailyCount: mtf.candles['1d'].length,
      dailyTimes: mtf.candles['1d'].map(day => day.t) });
    return strategy.evaluate({ priceHistory: [...history], entriesEnabled,
      historyReadiness: [], extras: { symbol: scope.symbol, timeframe, mtf } });
  }
  evaluate(history[history.length - 1], false);
  const openingBars = policy.openingRangeMinutes * 60000 / interval;
  for (let i = 0; i < openingBars; i++) {
    evaluate(candle(OPEN + i * interval, interval,
      mirrored([99.8, 100.3, 99.7, 99.9], mirror), timeframe), true);
  }
  const detector = orch.symbolStrategyModules.get('LiquiditySweep').get(scope.symbol).get(timeframe);
  const opening = inspect(detector);
  const bot = { strategyOrchestrator: orch };
  const telemetryScope = { ...scope, timeframe };
  if (expectation === 'after') {
    check(`${name}: telemetry reads actual opening state`,
      telemetry._getSignals(bot, telemetryScope).liquiditySweep,
      { direction: 'neutral', confidence: 0, phase: nativeAvailable ? 'watching_for_exit' : 'done', hasSignal: false });
    check(`${name}: telemetry reports actual owner loaded`, telemetry._getModuleHealth(bot).liquiditySweep, 'loaded');
    check(`${name}: no other-symbol telemetry substitution`,
      telemetry._getSignals(bot, { ...telemetryScope, symbol: 'ETH-USD' }).liquiditySweep, null);
    check(`${name}: no other-timeframe telemetry substitution`,
      telemetry._getSignals(bot, { ...telemetryScope, timeframe: '1h' }).liquiditySweep, null);
  }
  const nativeExpected = nativeAvailable ? 50 : 0;
  check(`${name}: captured native history`, captures.every(row => row.dailyCount === nativeExpected), true);
  check(`${name}: captured exact native dates`, captures[0].dailyTimes, daily.map(row => row.t));
  const connected = expectation === 'after' && nativeAvailable;
  check(`${name}: native daily ATR`, opening.dailyATR, connected ? 2 : null);
  check(`${name}: ATR retained rows`, opening.dailyCount, connected ? policy.atrPeriod + 1 : 0);
  check(`${name}: prior daily high count`, opening.priorHighCount, connected ? 50 : 0);
  check(`${name}: prior daily low count`, opening.priorLowCount, connected ? 50 : 0);
  check(`${name}: opening phase`, opening.phase, connected ? 'watching_for_exit' : 'done');
  check(`${name}: declared entry window preserved`, opening.entryWindowBars, policy.entryWindowMinutes * 60000 / interval);
  check(`${name}: opening interval conversion preserved`, opening.openingRangeBars, openingBars);
  if (connected) {
    check(`${name}: completed native high values`, opening.priorHighs, Array(50).fill(100));
    check(`${name}: completed native low values`, opening.priorLows, Array(50).fill(98));
    check(`${name}: ATR gate`, opening.box.validations.passesATR, true);
    check(`${name}: daily level sweep`, opening.box.validations[mirror ? 'sweepsLows' : 'sweepsHighs'], true);
  }
  const exitTime = OPEN + openingBars * interval;
  evaluate(candle(exitTime, interval, mirrored([100.1, 100.7, 100, 100.5], mirror), timeframe), true);
  const result = evaluate(candle(exitTime + interval, interval,
    mirrored([100.5, 101.2, 100.4, 100.55], mirror), timeframe), true);
  check(`${name}: actual strategy signal direction`, result?.direction ?? null,
    connected && entriesEnabled ? (mirror ? 'buy' : 'sell') : null);
  check(`${name}: actual strategy signal confidence`, result?.confidence ?? null,
    connected && entriesEnabled ? 0.75 : null);
  check(`${name}: snapshot still contains exact native daily dates`, captures.at(-1).dailyTimes, daily.map(row => row.t));
  if (expectation === 'after') {
    check(`${name}: telemetry follows actual final state`,
      telemetry._getSignals(bot, telemetryScope).liquiditySweep,
      { direction: 'neutral', confidence: 0,
        phase: nativeAvailable && !entriesEnabled ? 'watching_for_pattern' : 'done', hasSignal: false });
  }
  cases.push({ name, opening, final: inspect(detector), result, captures });
}
for (const timeframe of ['5m', '15m']) {
  for (const mirror of [false, true]) {
    for (const enabled of [false, true]) runCase(timeframe, mirror, enabled);
  }
}
runCase('15m', false, true, false);
if (expectation === 'after') {
  const native = Array.from({ length: 50 }, (_, index) =>
    candle(DAY_START - (50 - index) * DAY, DAY, [99, 100, 98, 99], '1d'));
  const detector = new LiquiditySweepDetector(policy, null, 900000);
  detector.updateDailyHistory(native.slice(-14));
  check('native readiness: fourteen rows do not substitute the missing previous close', detector.state.dailyATR, null);
  detector.updateDailyHistory(native.slice(-15));
  check('native readiness: fifteenth native row completes ATR history', detector.state.dailyATR, 2);
  const original = inspect(detector);
  for (let i = 0; i < 4; i++) detector.updateDailyHistory(structuredClone(native.slice(-15)));
  check('native history: repeated snapshots preserve ATR, levels and phase', inspect(detector), original);
  const revised = structuredClone(native.slice(-15));
  revised[14].h = 104;
  detector.updateDailyHistory(revised);
  check('native revision: last daily high recomputes real ATR', detector.state.dailyATR, 16 / 7);
  check('native revision: corrected prior high reaches sweep history', detector.state.priorHighs.at(-1), 104);
  const revisedState = inspect(detector);
  detector.updateDailyHistory(structuredClone(revised));
  check('native revision: repeated revision does not duplicate daily history', inspect(detector), revisedState);
  detector.updateDailyHistory([]);
  check('native history: absent scoped history clears previous ATR', detector.state.dailyATR, null);
  check('native history: absent scoped history clears previous levels',
    [detector.state.dailyCandles.length, detector.state.priorHighs.length, detector.state.priorLows.length], [0, 0, 0]);
  detector.updateDailyHistory(native);
  const nextNative = [...native, candle(DAY_START, DAY, [99, 102, 98, 99], '1d')];
  detector.updateDailyHistory(nextNative);
  check('native rollover: existing ATR window rolls once', detector.state.dailyATR, 15 / 7);
  check('native rollover: retains existing ATR count', detector.state.dailyCandles.length, 15);
  check('native rollover: retains existing prior-level count', detector.state.priorHighs.length, 50);
  check('native rollover: oldest ATR row advances by one native day', detector.state.dailyCandles[0].t, DAY_START - 14 * DAY);
  check('native rollover: newest native high reaches prior levels', detector.state.priorHighs.at(-1), 102);
  cases.push({ name: 'native-readiness-revision-rollover', final: inspect(detector) });

  // Local provider changes exercise existing next-daily-evidence effects only;
  // the actual file configuration is never modified.
  let livePolicy = structuredClone(policy);
  const reconfigured = new LiquiditySweepDetector(livePolicy, () => livePolicy, 900000);
  reconfigured.updateDailyHistory(native);
  livePolicy = { ...livePolicy, atrPeriod: 20, sweepLookbackBars: 60 };
  reconfigured.updateDailyHistory(structuredClone(native));
  check('native config timing: same daily evidence retains applied windows',
    [reconfigured.state.dailyCandles.length, reconfigured.state.priorHighs.length], [15, 50]);
  reconfigured.updateDailyHistory([...native, candle(DAY_START, DAY, [99, 100, 98, 99], '1d')]);
  check('native config timing: new daily evidence applies configured windows',
    [reconfigured.state.dailyCandles.length, reconfigured.state.priorHighs.length], [21, 51]);
  check('native config timing: unchanged source ranges retain actual ATR', reconfigured.state.dailyATR, 2);
  cases.push({ name: 'native-config-effect-timing', final: inspect(reconfigured) });

  const direct = new LiquiditySweepDetector(policy, null, 900000);
  for (let day = 20; day > 0; day--) {
    direct.feedCandle(candle(OPEN - day * DAY - 1800000, 900000, [99, 1000, 1, 99], '15m'));
  }
  check('direct feed contract: entry observations never become daily ATR', direct.state.dailyATR, null);
  check('direct feed contract: entry observations never become prior daily levels',
    [direct.state.dailyCandles.length, direct.state.priorHighs.length, direct.state.priorLows.length], [0, 0, 0]);
  cases.push({ name: 'direct-feed-without-native-history-is-unready', final: inspect(direct) });
}
const summary = { expectation, interpretation: expectation === 'before'
  ? 'Checks confirm the present defect: actual native daily data is available but unused.'
  : 'Checks require actual native daily data to reach ATR and sweep levels without changing policy.',
  source, resolvedPolicy: policy, cases, checks,
  totals: { checked: checks.length, passed: checks.filter(row => row.pass).length,
    failed: checks.filter(row => !row.pass).length } };
console.log('NATIVE_HISTORY_SUMMARY=' + JSON.stringify(summary));
assert.equal(summary.totals.failed, 0, 'See complete native-history summary for evidence');
