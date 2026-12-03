'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
require(path.resolve('test/helpers/require-isolation.cjs'))();

const variant = process.argv[2];
if (process.argv[3]) {
  const payload = require(path.resolve(process.argv[3]));
  for (const [filename, source] of Object.entries(payload)) {
    if (source === null) fs.unlinkSync(filename);
    else fs.writeFileSync(filename, source);
  }
}
const hash = filename => crypto.createHash('sha256').update(fs.readFileSync(filename)).digest('hex');
let exactSourceVerification = null;
if (process.argv[4]) {
  const manifest = require(path.resolve(process.argv[4]));
  for (const [filename, expected] of Object.entries(manifest.hashes)) assert.equal(hash(filename), expected, filename);
  exactSourceVerification = { sourceRef: manifest.sourceRef, sourceTree: manifest.sourceTree,
    verifiedFiles: Object.keys(manifest.hashes).length, manifestSha256: hash(process.argv[4]) };
}
const sourceHashes = Object.fromEntries([
  'core/StrategyOrchestrator.js', 'core/IndicatorCalculator.js', 'core/CandleHelper.js',
  'core/ExitContractManager.js', 'foundation/ConfigLoader.js', 'config/settings.json', 'config/internals.json',
  ...(fs.existsSync('modules/RSIStrategy.js') ? ['modules/RSIStrategy.js'] : []),
].map(filename => [filename, hash(filename)]));
const fixtureEnv = path.join(__dirname, 'synthetic-credentials.env');
fs.writeFileSync(fixtureEnv, 'ALPACA_API_KEY=isolated-synthetic-key\nALPACA_API_SECRET=isolated-synthetic-secret\nKRAKEN_API_KEY=isolated-synthetic-key\nKRAKEN_API_SECRET=isolated-synthetic-secret\nWEBSOCKET_AUTH_TOKEN=isolated-synthetic-token\n');
process.env.DOTENV_CONFIG_PATH = fixtureEnv;
process.env.PROFILE = 'paper';
Date.now = () => 1796310000000;

const ConfigLoader = require(path.resolve('foundation/ConfigLoader'));
ConfigLoader.load({ silent: true });
const { IndicatorCalculator } = require(path.resolve('core/IndicatorCalculator'));
const { StrategyOrchestrator } = require(path.resolve('core/StrategyOrchestrator'));
const ecm = require(path.resolve('core/ExitContractManager')).getInstance();
const observations = [];
let events = [];
let recording = false;
const realGet = ConfigLoader.get;
ConfigLoader.get = function (...args) {
  const value = realGet.apply(this, args);
  if (recording && /^(strategies\.RSI|confidence\.minStrategyConfidence|orchestrator\.(rsiMtf|strategyMtfConfluence|mtfConfluenceBooster)|exitContracts)/.test(args[0])) events.push({ event: 'config_read', path: args[0] });
  return value;
};
for (const method of ['getDefaultContract', 'createExitContract']) {
  const actual = ecm[method];
  ecm[method] = function (...args) {
    if (recording) events.push({ event: method, strategy: args[0], context: args[method === 'getDefaultContract' ? 1 : 2] });
    return actual.apply(this, args);
  };
}

let request = 0;
function save(changes) {
  const receipt = ConfigLoader.getReceipt();
  const result = ConfigLoader.saveSettings({ requestId: `rsi-parity-${++request}`, expectedRevision: receipt.settings,
    expectedSettingsHash: receipt.settingsHash, changes });
  assert.equal(result.success, true, JSON.stringify({ changes, reason: result.reason, path: result.path }));
}
function reloadSwitches(strategyMtf, booster = false) {
  const settings = JSON.parse(fs.readFileSync('config/settings.json', 'utf8'));
  const profile = settings.launchProfiles[ConfigLoader.get('mode.launchProfile')];
  profile.confluence.strategyMtf.enabled = strategyMtf;
  profile.confluence.mtfBooster.enabled = booster;
  fs.writeFileSync('config/settings.json', JSON.stringify(settings));
  const loaded = ConfigLoader.load({ force: true, silent: true });
  assert(loaded.config);
}
const baseChanges = {
  'pipeline.enableRSI': true, 'confidence.minStrategyConfidence': 0.5, 'filters.atrEnabled': false,
  'strategies.RSI.period': 5, 'strategies.RSI.buyBelow': 35, 'strategies.RSI.exitAbove': 50,
  'strategies.RSI.confidenceBase': 0.5, 'strategies.RSI.confidenceDepthRange': 15,
  'strategies.RSI.confidenceDepthMultiplier': 0.4, 'strategies.RSI.maxConfidence': 0.9,
  'strategies.RSI.regimeMaFilter.enabled': true, 'strategies.RSI.regimeMaFilter.period': 200,
  'strategies.RSI.regimeMaFilter.timeframe': 'trading',
  'orchestrator.rsiMtf.penalizeAgainst4hTrend': true, 'orchestrator.rsiMtf.fourHourTrendConflictMultiplier': 0.95,
  'orchestrator.rsiMtf.hourlyRsiAlignBoost': 0.1, 'orchestrator.rsiMtf.hourlyRsiBuyMax': 40,
  'orchestrator.rsiMtf.hourlyRsiSellMin': 60,
};
save(baseChanges);
reloadSwitches(true);
const orch = new StrategyOrchestrator({ mtfBaseTimeframe: '15m' });
const registration = { registered: orch.registeredStrategies.map(s => s.name), active: orch.strategies.map(s => s.name) };
const rsiStrategy = orch.registeredStrategies.find(s => s.name === 'RSI');
assert(rsiStrategy);
const rsiInstance = rsiStrategy;
for (const strategy of [...orch.registeredStrategies]) if (strategy !== rsiStrategy) orch.removeStrategy(strategy.name);

function candles(closes, timeframe = '15m') {
  const duration = { '15m': 900000, '1h': 3600000, '4h': 14400000 }[timeframe];
  return closes.map((close, index) => ({ o: close, h: close + 0.1, l: close - 0.1, c: close,
    v: 1000, t: 1700000000000 + index * duration, etime: 1700000000000 + (index + 1) * duration,
    symbol: 'TSLA', timeframe }));
}
const closes = [...Array(200).fill(50), ...Array.from({ length: 17 }, (_, i) => 150 - i * 5)];
const series = candles(closes);
const calculatedRsi = IndicatorCalculator.calculateRSI(series, 5);
assert(calculatedRsi > 1 && calculatedRsi < 35);
function context(options = {}) {
  const history = options.history || series;
  const price = history.at(-1)?.c;
  return {
    indicators: { atr: 1, rsi: 99, sma200: IndicatorCalculator.calculateSMA(history, 200), ...options.indicators },
    patterns: [], regime: options.regime || null, priceHistory: history,
    extras: { symbol: 'TSLA', timeframe: '15m', price, volumeProfile: null,
      mtf: { confluence: null, indicators: options.mtfIndicators || {}, candles: options.mtfCandles || {} } },
  };
}
function observe(name, mode, ctx, changes = {}) {
  save({ ...baseChanges, ...changes });
  orch.mtfEvaluationCache = null;
  const before = { ...orch.diagFunnel.RSI };
  events = []; recording = true;
  const output = mode === 'direct' ? rsiStrategy.evaluate(ctx)
    : orch.evaluate(ctx.indicators, ctx.patterns, ctx.regime, ctx.priceHistory, ctx.extras);
  recording = false;
  const diagnosticDelta = Object.fromEntries(Object.entries(orch.diagFunnel.RSI).map(([key, value]) => [key, value - before[key]]));
  observations.push({ name, mode, changes, output, diagnosticDelta, events,
    mtfCache: orch.mtfEvaluationCache ? { confluence: orch.mtfEvaluationCache.confluence, snapshot: orch.mtfEvaluationCache.snapshot } : null });
  return output;
}
assert.equal(observe('warmup', 'direct', context({ history: series.slice(0, 5) })), null);
assert.equal(observe('overbought_no_short', 'direct', context({ history: candles(Array.from({ length: 220 }, (_, i) => 50 + i)) })), null);
const signal = observe('long_above_trading_ma', 'direct', context());
assert.equal(signal.direction, 'buy');
assert.equal(signal.signalData.rsi, calculatedRsi);
assert.equal(signal.exitContractHint.rsiPeriod, 5);
assert.equal(signal.exitContractHint.rsiExitLong, 50);
assert.equal(observe('equal_ma_rejected', 'direct', context({ indicators: { sma200: 70 } })), null);
assert.equal(observe('below_ma_rejected', 'direct', context({ indicators: { sma200: 71 } })), null);
assert(observe('missing_cached_ma_uses_actual_sma', 'direct', context({ indicators: { sma200: null } })));
assert(observe('ma_disabled', 'direct', context({ indicators: { sma200: 1000 } }), { 'strategies.RSI.regimeMaFilter.enabled': false }));
assert.equal(observe('computed_short_ma_rejected', 'direct', context(), { 'strategies.RSI.regimeMaFilter.period': 3 }), null);
for (const timeframe of ['1h', '4h']) {
  const changes = { 'strategies.RSI.regimeMaFilter.timeframe': timeframe };
  assert(observe(`${timeframe}_ma_allowed`, 'direct', context({ mtfCandles: { [timeframe]: candles([...Array(199).fill(50), 70], timeframe) } }), changes));
  assert.equal(observe(`${timeframe}_ma_unavailable`, 'direct', context(), changes), null);
  assert.equal(observe(`${timeframe}_ma_equal_rejected`, 'direct', context({ mtfCandles: { [timeframe]: candles(Array(200).fill(70), timeframe) } }), changes), null);
}
assert.equal(observe('exact_buy_threshold_rejected', 'direct', context(), { 'strategies.RSI.buyBelow': calculatedRsi }), null);
assert(observe('just_below_buy_threshold', 'direct', context(), { 'strategies.RSI.buyBelow': calculatedRsi + 0.001 }));
assert.equal(observe('confidence_below_threshold', 'direct', context(), { 'confidence.minStrategyConfidence': 0.91 }), null);
assert(observe('confidence_equal_threshold', 'direct', context(), { 'confidence.minStrategyConfidence': signal.confidence }));
const hot = observe('hot_period_exit_confidence', 'direct', context(), {
  'strategies.RSI.period': 6, 'strategies.RSI.exitAbove': 55,
  'strategies.RSI.confidenceBase': 0.6, 'strategies.RSI.confidenceDepthMultiplier': 0.2,
  'strategies.RSI.confidenceDepthRange': 20, 'strategies.RSI.maxConfidence': 0.8,
});
assert.equal(hot.exitContractHint.rsiPeriod, 6);
assert.equal(hot.exitContractHint.rsiExitLong, 55);
assert.equal(signal.exitContractHint.rsiExitLong, 50);

function rsiResult(result) { return result.allResults.find(item => item.strategyName === 'RSI'); }
function contributorNames(result) { return rsiResult(result).decisionAttribution.contributors.map(item => item.name); }
const plain = observe('selector_no_mtf_readings', 'selector', context());
assert.equal(plain.winnerStrategy, 'RSI');
assert.equal(plain.exitContract.rsiPeriod, 5);
assert.equal(plain.exitContract.rsiExitLong, 50);
assert.equal(plain.exitContract.timeframe, '15m');
const conflict = context({ mtfIndicators: { '4h': { trend: 'bearish' }, '1h': { rsi: 30 } } });
const both = observe('penalty_then_boost', 'selector', conflict);
assert.deepEqual(contributorNames(both).filter(name => name.startsWith('rsi_mtf')), ['rsi_mtf_4h_trend_conflict_penalty', 'rsi_mtf_1h_rsi_boost']);
assert.equal(rsiResult(both).decisionAttribution.selectionScore.final, Math.min(1, signal.confidence * 0.95 + 0.1));
observe('four_hour_penalty_only', 'selector', context({ mtfIndicators: { '4h': { trend: 'downtrend' }, '1h': { rsi: 40 } } }));
observe('hourly_boost_only', 'selector', context({ mtfIndicators: { '4h': { trend: 'bullish' }, '1h': { rsi: 30 } } }));
observe('unknown_trend_hourly_unavailable', 'selector', context({ mtfIndicators: { '4h': { trend: 'ranging' }, '1h': {} } }));
observe('penalty_disabled_hot', 'selector', conflict, { 'orchestrator.rsiMtf.penalizeAgainst4hTrend': false });
const floor = observe('penalty_floor_then_boost', 'selector', conflict, { 'orchestrator.rsiMtf.fourHourTrendConflictMultiplier': 0 });
assert.equal(rsiResult(floor).decisionAttribution.selectionScore.final, 0.6);
const cap = observe('additive_score_cap', 'selector', conflict, { 'orchestrator.rsiMtf.hourlyRsiAlignBoost': 0.5 });
assert.equal(rsiResult(cap).decisionAttribution.selectionScore.final, 1);
observe('hourly_threshold_hot', 'selector', conflict, { 'orchestrator.rsiMtf.hourlyRsiBuyMax': 30 });
reloadSwitches(false);
const disabled = observe('strategy_mtf_disabled', 'selector', conflict);
assert(!contributorNames(disabled).some(name => name.startsWith('rsi_mtf')));
reloadSwitches(true);
const contractRejected = observe('contract_gate_precedes_mtf', 'selector', conflict, { 'exitContracts.RSI.minConfidence': 1 });
assert.equal(contractRejected.allResults.length, 0);
assert.equal(contractRejected.filteredResults[0].rejectedBy, 'exit_contract_confidence_gate');
save({ 'exitContracts.RSI.minConfidence': signal.exitContractHint.minConfidence });
const atrRejected = observe('mtf_precedes_atr_filter', 'selector', context({ mtfIndicators: conflict.extras.mtf.indicators, indicators: { atr: 0.0001 } }), { 'filters.atrEnabled': true });
assert.equal(atrRejected.allResults.length, 0);
assert.equal(atrRejected.filteredResults[0].rejectedBy, 'atr_pre_entry_filter');
assert(atrRejected.filteredResults[0].decisionAttribution.contributors.some(item => item.name === 'rsi_mtf_1h_rsi_boost'));
observe('regime_boost_after_rsi_mtf', 'selector', context({ ...{ mtfIndicators: conflict.extras.mtf.indicators }, regime: { currentRegime: 'ranging', confidence: 1 } }));

reloadSwitches(false);
const competitor = { name: 'FixtureCompetitor', evaluate: () => ({ direction: 'buy', confidence: signal.confidence, reason: 'Declared equal-score fixture candidate' }) };
orch.registerStrategy(competitor);
const tieRsiFirst = observe('equal_score_rsi_first', 'selector', context());
assert.equal(tieRsiFirst.winnerStrategy, 'RSI');
orch.registeredStrategies = [competitor, rsiStrategy];
orch._applyPipelineToggles();
const tieRsiSecond = observe('equal_score_competitor_first', 'selector', context());
assert.equal(tieRsiSecond.winnerStrategy, 'FixtureCompetitor');
orch.removeStrategy(competitor.name);
const pipelineOff = observe('hot_pipeline_disabled', 'selector', context(), { 'pipeline.enableRSI': false });
assert.equal(pipelineOff.action, 'HOLD');
assert.equal(observations.at(-1).diagnosticDelta.evaluated, 0);
const pipelineOn = observe('hot_pipeline_reenabled', 'selector', context());
assert.equal(pipelineOn.winnerStrategy, 'RSI');
assert.equal(orch.registeredStrategies.find(s => s.name === 'RSI'), rsiInstance);

const loadedProductionHashes = Object.fromEntries(Object.keys(require.cache)
  .filter(filename => filename.startsWith(process.cwd() + path.sep) && !filename.includes('/node_modules/') && !filename.includes('/ogz-meta/'))
  .sort().map(filename => [path.relative(process.cwd(), filename), hash(filename)]));
const receipt = { variant, sourceHashes, exactSourceVerification, loadedProductionHashes, registration, input: { closes, calculatedRsi }, observations,
  actualFills: 0, scope: 'Actual registered RSI evaluator, ConfigLoader save/reload, indicator calculations, shared MTF cache, full selector and ExitContractManager; declared synthetic candles/MTF readings and one custom tie candidate. No execution or fills.' };
process.stdout.write('RSI_OWNERSHIP_RECEIPT=' + JSON.stringify(receipt) + '\n', () => process.exit(0));
