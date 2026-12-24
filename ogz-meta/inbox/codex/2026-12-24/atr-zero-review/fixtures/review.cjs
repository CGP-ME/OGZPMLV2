'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const assert = require('assert/strict');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const version = process.argv[2];
assert(['baseline', 'candidate'].includes(version));
const pins = require('./pinned-sources.cjs');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
for (const entry of [pins[version], pins.upm]) {
  const bytes = zlib.gunzipSync(Buffer.from(entry.gzipBase64, 'base64'));
  assert.equal(sha(bytes), entry.sha256);
  fs.writeFileSync(path.join(root, entry.path), bytes);
}
const identities = Object.fromEntries([
  'core/StrategyOrchestrator.js', 'core/UnifiedPatternMemory.js',
  'core/indicators/IndicatorEngine.js', 'core/TradingLoop.js',
  'core/RegimeDetector.js', 'modules/EMASMACrossoverSignal.js',
  'foundation/ConfigLoader.js', 'config/settings.json', 'config/internals.json',
].map(file => [file, sha(fs.readFileSync(path.join(root, file)))]));
const settingsPath = path.join(root, 'config/settings.json');
const initialSettings = JSON.parse(fs.readFileSync(settingsPath));
process.env.PROFILE = 'paper';
for (const key of ['ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET', 'WEBSOCKET_AUTH_TOKEN']) {
  process.env[key] = 'synthetic-independent-atr-review';
}
const C = require(path.join(root, 'foundation/ConfigLoader'));
function configure(options) {
  const settings = structuredClone(initialSettings);
  settings.patternMemory.persistToDisk = false;
  settings.launchProfiles.paper.strategies.soloFilter = ['EMASMACrossover'];
  settings.indicators.engine.atrPeriod = options.atrPeriod ?? 14;
  settings.filters.atrEnabled = options.enabled ?? true;
  settings.filters.atrMinPercent = options.minimum ?? .4;
  settings.exitContracts.EMASMACrossover.atrMinPercent = options.strategyMinimum ?? null;
  if (Object.hasOwn(options, 'timeframeMinimum')) {
    settings.exitContracts.EMASMACrossover.timeframes = {
      '15m': { atrMinPercent: options.timeframeMinimum },
    };
  }
  fs.writeFileSync(settingsPath, JSON.stringify(settings));
  C.load({ role: 'bot', loadDotenv: false, silent: true, force: true });
  assert.equal(C.get('indicators.engine.atrPeriod'), settings.indicators.engine.atrPeriod);
  assert.equal(C.get('filters.atrMinPercent'), settings.filters.atrMinPercent);
  assert.equal(C.get('positionSizing.learningSizing.enabled'), false);
}
configure({});
const { StrategyOrchestrator } = require(path.join(root, 'core/StrategyOrchestrator'));
const IndicatorEngine = require(path.join(root, 'core/indicators/IndicatorEngine'));
const { RegimeDetector } = require(path.join(root, 'core/RegimeDetector'));
const TradingLoop = require(path.join(root, 'core/TradingLoop'));
const scope = { symbol: 'TSLA', timeframe: '15m', brokerId: 'alpaca',
  accountId: 'synthetic-independent-atr-review', accountIdSource: 'fixture',
  assetClass: 'stocks', executionMode: 'paper' };
function candles(shape, direction) {
  const end = Date.now() - 900000;
  const rows = Array.from({ length: 300 }, (_, i) => {
    const raw = shape === 'flat' ? 20 : (i < 210 ? 200 - i * .25 : 147.5 + (i - 210) * 1.5) / 10;
    const p = direction === 'sell' ? 40 - raw : raw;
    const t = end + (i - 299) * 900000;
    const spread = shape === 'flat' ? 0 : .01;
    return { ...scope, t, etime: t + 900000, o: p, h: p + spread, l: p - spread,
      c: p, v: 10000, historyComplete: true };
  });
  if (shape === 'flat_tail') {
    const p = rows.at(-2).c;
    Object.assign(rows.at(-1), { o: p, h: p, l: p, c: p });
  }
  return rows;
}
function execute(name, options) {
  configure(options);
  const history = candles(options.shape || 'wave', options.direction);
  const orch = new StrategyOrchestrator({ mtfBaseTimeframe: scope.timeframe });
  const engine = new IndicatorEngine({ ...C.get('indicators.engine'),
    ...C.get('internals.indicators.engine'), symbol: scope.symbol, tf: scope.timeframe });
  let row, indicators, regime;
  for (let i = 0; i < history.length; i++) {
    const h = history.slice(0, i + 1);
    engine.updateCandle(history[i]);
    orch.ingestMarketCandle(scope.symbol, history[i]);
    if (i < 199) continue;
    indicators = engine.getSnapshot().indicators;
    indicators.trend = indicators.superTrendDirection ?? null;
    if (i === history.length - 1 && Object.hasOwn(options, 'atrOverride')) {
      indicators.atr = options.atrOverride;
      indicators.volatility = 1;
    }
    const detected = new RegimeDetector(C.get('regimeDetection')).detect(indicators, h,
      { timeframe: scope.timeframe, atrPeriod: engine.config.atrPeriod });
    regime = { currentRegime: detected.regime, confidence: detected.confidence,
      parameters: detected.details, input: detected.input };
    const extras = { price: h.at(-1).c, timeframe: scope.timeframe, symbol: scope.symbol,
      mtf: orch.captureDecisionMtf(scope.symbol, h.at(-1)), patternMemory: null, patternScope: scope };
    if (i === history.length - 1 && Object.hasOwn(options, 'priceOverride')) extras.price = options.priceOverride;
    row = orch.evaluate(indicators, [], regime, h, extras);
  }
  const frames = [];
  const loop = new TradingLoop({ config: scope, strategyOrchestrator: orch,
    dashboardWs: { readyState: 1, send: bytes => frames.push(JSON.parse(bytes)) } });
  const autopsyFiltered = loop._autopsyFilteredStrategies(row);
  loop._broadcastDecision(scope.symbol, history.at(-1).c, indicators, [], regime, row,
    { action: row.action, confidence: row.confidence }, { totalConfidence: row.confidence },
    C.get('confidence.minTradeConfidence'), { volume: history.at(-1).v }, scope.timeframe);
  const gates = [...row.allResults, ...row.filteredResults].flatMap(r =>
    (r.decisionAttribution?.contributors || []).filter(c => c.name === 'atr_pre_entry_filter'));
  return { name, options, source: Object.hasOwn(options, 'atrOverride') ? 'controlled_indicator_DTO' : 'actual_IndicatorEngine',
    atr: indicators.atr, engineAtr: engine.getSnapshot().indicators.atr,
    atrPeriod: engine.config.atrPeriod, lastCandle: history.at(-1), previousCandle: history.at(-2),
    action: row.action, winner: row.winnerStrategy, confidence: row.confidence,
    sizingMultiplier: row.sizingMultiplier, exitContract: row.exitContract, gates,
    reasons: row.reasons, filteredResults: row.filteredResults, autopsyFiltered,
    directionGate: loop._directionGateStatus(row.direction, 'both'),
    positionEffect: loop._entryPositionEffect(row.direction), frames };
}
const cases = [];
function run(name, options) {
  try { const result = execute(name, options); cases.push(result); return result; }
  catch (error) { const result = { name, options, error: { message: error.message, stack: error.stack } }; cases.push(result); return result; }
}
const ordinary = run('ordinary_current_period', {});
const nativeZero = { shape: 'flat_tail', atrPeriod: 1 };
run('native_zero_period_one', nativeZero);
run('native_zero_sell', { ...nativeZero, direction: 'sell' });
run('flat_default_period', { shape: 'flat' });
run('native_zero_disabled', { ...nativeZero, enabled: false });
run('zero_global_minimum', { ...nativeZero, minimum: 0 });
run('strategy_zero_overrides_global', { ...nativeZero, strategyMinimum: 0 });
run('strategy_positive_overrides_zero_global', { ...nativeZero, minimum: 0, strategyMinimum: .25 });
run('timeframe_zero_overrides_strategy', { ...nativeZero, strategyMinimum: .25, timeframeMinimum: 0 });
run('timeframe_positive_overrides_strategy_zero', { ...nativeZero, strategyMinimum: 0, timeframeMinimum: .25 });
run('timeframe_null_uses_global', { ...nativeZero, minimum: .4, strategyMinimum: 0, timeframeMinimum: null });
run('positive_below_minimum', { minimum: 1 });
const exactMinimum = ordinary.atr / ordinary.lastCandle.c * 100;
run('positive_exact_minimum', { minimum: exactMinimum });
run('positive_just_below_minimum', { minimum: exactMinimum + 1e-10 });
run('positive_just_above_minimum', { minimum: exactMinimum - 1e-10 });
for (const [label, value] of [['null', null], ['undefined', undefined], ['nan', NaN], ['infinite', Infinity], ['negative', -.1]]) {
  run('controlled_' + label, { atrOverride: value, inputLabel: label });
}
run('controlled_tiny_positive', { atrOverride: 1e-12, inputLabel: 'tiny_positive' });
run('invalid_zero_price', { priceOverride: 0 });
run('null_price_uses_history', { priceOverride: null });
const checks = [];
function check(name, actual, expected) {
  let passed = true;
  try { assert.deepEqual(actual, expected); } catch { passed = false; }
  checks.push({ name, actual, expected, passed });
}
const named = name => cases.find(row => row.name === name);
check('all_cases_complete', cases.filter(c => c.error).map(c => ({ name: c.name, error: c.error.message })), []);
check('ordinary_positive', named('ordinary_current_period').action, 'BUY');
check('real_zero_producer', named('native_zero_period_one').engineAtr, 0);
for (const name of ['native_zero_period_one', 'strategy_positive_overrides_zero_global',
  'timeframe_positive_overrides_strategy_zero', 'timeframe_null_uses_global']) {
  check(name + '_selection', named(name).action, version === 'candidate' ? 'HOLD' : 'BUY');
}
check('native_zero_sell_selection', named('native_zero_sell').action, version === 'candidate' ? 'HOLD' : 'SELL');
for (const name of ['native_zero_disabled', 'zero_global_minimum', 'strategy_zero_overrides_global',
  'timeframe_zero_overrides_strategy', 'positive_exact_minimum', 'positive_just_above_minimum', 'null_price_uses_history']) {
  check(name + '_selection', named(name).action, 'BUY');
}
for (const name of ['flat_default_period', 'positive_below_minimum', 'positive_just_below_minimum', 'controlled_tiny_positive', 'invalid_zero_price']) {
  check(name + '_selection', named(name).action, 'HOLD');
}
for (const label of ['null', 'undefined', 'nan', 'infinite', 'negative']) {
  const c = named('controlled_' + label);
  check(label + '_existing_skip', c.action, 'BUY');
  check(label + '_explicit_unknown_result', c.gates?.[0]?.passed, null);
  check(label + '_percentage_representation', c.gates?.[0]?.atrPercent,
    version === 'candidate' ? null : label === 'negative' ? -.1 / c.lastCandle.c * 100 : 0);
}
if (version === 'candidate') {
  for (const [name, source, threshold] of [
    ['native_zero_period_one', 'global', .4], ['strategy_zero_overrides_global', 'strategy', 0],
    ['strategy_positive_overrides_zero_global', 'strategy', .25],
    ['timeframe_zero_overrides_strategy', 'strategy_timeframe', 0],
    ['timeframe_positive_overrides_strategy_zero', 'strategy_timeframe', .25],
    ['timeframe_null_uses_global', 'global', .4]]) {
    const gate = named(name).gates[0];
    check(name + '_effective_threshold', [gate.thresholdSource, gate.threshold, gate.atrPercent], [source, threshold, 0]);
  }
  const rejected = named('native_zero_period_one');
  check('consumer_position_effect', rejected.positionEffect, 'hold');
  check('consumer_autopsy_rejection', [rejected.autopsyFiltered[0]?.rejectedBy,
    rejected.autopsyFiltered[0]?.rejectReason, rejected.autopsyFiltered[0]?.normalizationError],
    ['atr_pre_entry_filter', 'ATR 0.000% below 0.4%', undefined]);
  const signal = rejected.frames.find(f => f.type === 'signal_analysis');
  check('consumer_signal_analysis', [signal.signal.direction, signal.signal.filteredResults[0]?.rejected,
    signal.signal.filteredResults[0]?.rejectReason], ['hold', true, 'ATR 0.000% below 0.4%']);
  const thinking = rejected.frames.find(f => f.type === 'bot_thinking');
  check('consumer_reason_text', thinking.message.includes('ATR 0.000% below 0.4%'), true);
  check('consumer_strategy_stack', [thinking.strategy_stack[0].rejected, thinking.strategy_stack[0].rejectedBy],
    [true, 'atr_pre_entry_filter']);
}
const failed = checks.filter(c => !c.passed);
console.log('ATR_REVIEW_RESULT ' + JSON.stringify({ version, identities, cases, checks, failedCount: failed.length },
  (key, value) => typeof value === 'number' && !Number.isFinite(value) ? String(value) : value));
if (failed.length) process.exitCode = 1;
