'use strict';

// Synthetic candles are test inputs only. No broker, real state or runtime is used.
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const assert = require('assert/strict');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const phase = process.argv[2];
assert(['before', 'after', 'observe'].includes(phase), 'phase must be before, after or observe');
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const sourcePaths = [
  'core/StrategyOrchestrator.js', 'core/RegimeDetector.js', 'core/indicators/IndicatorEngine.js',
  'core/TradingLoop.js', 'modules/MultiTimeframeAdapter.js', 'core/ExitContractManager.js',
  'foundation/ConfigLoader.js', 'config/settings.json', 'config/internals.json',
];
const sourceHashes = Object.fromEntries(sourcePaths.map(file => [file, hash(fs.readFileSync(file))]));
const settingsPath = path.join(root, 'config/settings.json');
const originalSettings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
const sandboxSettings = structuredClone(originalSettings);
const profileName = sandboxSettings.launchProfiles.defaultProfile;
assert.equal(profileName, 'paper');
sandboxSettings.launchProfiles[profileName].strategies.soloFilter = ['MarketRegime'];
fs.writeFileSync(settingsPath, JSON.stringify(sandboxSettings, null, 2) + '\n');
// Explicit nonfunctional fixture credentials satisfy paper configuration shape.
// No broker client is constructed; the launcher also excludes network access.
for (const key of ['WEBSOCKET_AUTH_TOKEN', 'ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET']) {
  process.env[key] = 'market-regime-fixture-unused';
}

const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
ConfigLoader.load({ silent: true, loadDotenv: false });
const IndicatorEngine = require(path.join(root, 'core/indicators/IndicatorEngine'));
const { RegimeDetector } = require(path.join(root, 'core/RegimeDetector'));
const { StrategyOrchestrator } = require(path.join(root, 'core/StrategyOrchestrator'));
const { TIMEFRAME_MS } = require(path.join(root, 'core/TimeframeEngine'));
const detector = new RegimeDetector(ConfigLoader.get('regimeDetection'));
const voteConfig = ConfigLoader.get('internals.orchestrator.marketRegimeVote');
const entryPolicy = ConfigLoader.get('strategies.MarketRegime.entryConfirmation');
const symbol = 'FIXTURE-USD';
const finalEnd = Date.UTC(2026, 11, 20);
const scope = { symbol, brokerId: 'fixture', accountId: 'fixture', accountIdSource: 'fixture',
  assetClass: 'crypto', executionMode: 'paper' };
const records = [];

function numericLeaves(object, prefix = '') {
  return Object.entries(object).flatMap(([key, value]) => {
    const full = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'number') return full === 'revision' ? [] : [[full, value]];
    return value && typeof value === 'object' ? numericLeaves(value, full) : [];
  });
}

function setEnabled(enabled) {
  const revisions = ConfigLoader.load().revisions;
  const receipt = ConfigLoader.saveSettings({
    requestId: `market-regime-fixture-${enabled}-${revisions.settings}`,
    expectedRevision: revisions.settings,
    expectedSettingsHash: revisions.settingsHash,
    changes: { 'pipeline.enableMarketRegime': enabled },
  });
  assert.equal(receipt.success, true, JSON.stringify(receipt));
  assert.equal(ConfigLoader.get('pipeline.enableMarketRegime'), enabled);
  assert.deepEqual(numericLeaves(JSON.parse(fs.readFileSync(settingsPath, 'utf8'))), numericLeaves(originalSettings));
  return { enabled, revision: ConfigLoader.load().revisions.settings };
}

function makeCandles(kind, timeframe = '15m', count = 90) {
  const step = TIMEFRAME_MS[timeframe];
  return Array.from({ length: count }, (_, i) => {
    let close;
    if (kind === 'up') close = 100 + i * 0.25;
    else if (kind === 'down') close = 200 - i * 0.25;
    else if (kind === 'moderate_up') close = 150 + i * 0.05;
    else if (kind === 'moderate_down') close = 150 - i * 0.05;
    else if (kind === 'range') close = 150 + (i % 2 ? 0.05 : -0.05);
    else if (kind === 'volatile') close = 150 + (i % 2 ? 0.5 : -0.5);
    else if (kind === 'down_rebound') close = i < count - 5
      ? 200 - i * 0.4 : 200 - (count - 6) * 0.4 + (i - (count - 6)) * 0.8;
    else if (kind === 'up_reversal') close = i < count - 5
      ? 100 + i * 0.4 : 100 + (count - 6) * 0.4 - (i - (count - 6)) * 0.8;
    else assert.fail(`unknown candle kind ${kind}`);
    const width = kind === 'volatile' ? 5 : 0.5;
    const etime = finalEnd - (count - 1 - i) * step;
    return { ...scope, timeframe, t: etime - step, etime, o: close,
      h: close + width, l: close - width, c: close, v: 100, historyComplete: true };
  });
}

function makeInput(kind, options = {}) {
  const history = makeCandles(kind, '15m', options.count ?? 90);
  const engine = new IndicatorEngine({
    ...ConfigLoader.get('indicators.engine'), ...ConfigLoader.get('internals.indicators.engine'),
    symbol, tf: '15m',
  });
  engine.updateCandles(history);
  const indicators = engine.getSnapshot().indicators;
  // Same field projection as TradingLoop._gatherData, whose production source is hashed above.
  // The full TradingLoop is not executed by this focused producer/consumer fixture.
  indicators.volatility = indicators.atr ?? null;
  indicators.trend = indicators.superTrendDirection ?? null;
  const detected = detector.detect(indicators, history, { timeframe: '15m', atrPeriod: engine.config.atrPeriod });
  const regime = { currentRegime: detected.regime, confidence: detected.confidence,
    parameters: detected.details, input: detected.input };
  return { history, indicators, detected, regime, options, kind };
}

function runCase(name, input, orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '15m' })) {
  const { history, indicators, regime, options, kind } = input;
  for (const candle of history) orchestrator.ingestMarketCandle(symbol, candle);
  if (options.higherFrames !== false) {
    const higherKind = options.higherKind ?? (kind.includes('down') ? 'down' : kind.includes('up') ? 'up' : kind);
    for (const frame of entryPolicy.timeframes) {
      for (const candle of makeCandles(higherKind, frame)) orchestrator.ingestMarketCandle(symbol, candle);
    }
  }
  const mtf = orchestrator.captureDecisionMtf(symbol, history.at(-1));
  const extras = { symbol, timeframe: '15m', price: history.at(-1).c, mtf };
  const active = ConfigLoader.get('pipeline.enableMarketRegime');
  const registered = orchestrator.registeredStrategies.find(strategy => strategy.name === 'MarketRegime');
  assert(registered, 'production MarketRegime registration missing');
  const raw = registered.evaluate({ indicators, regime, priceHistory: history, extras });
  const result = orchestrator.evaluate(indicators, [], regime, history, extras);
  const record = { name, active, historyLength: history.length,
    detector: input.detected, trend: indicators.trend, atr: indicators.atr,
    raw, result, registeredNames: orchestrator.registeredStrategies.map(strategy => strategy.name),
    activeNames: orchestrator.strategies.map(strategy => strategy.name) };
  records.push(record);
  console.log('CASE_RECEIPT ' + JSON.stringify(record));
  assert.equal(result.unavailableStrategies.length, 0, JSON.stringify(result.unavailableStrategies));
  if (!active) {
    assert.equal(result.winnerStrategy, null);
    assert.equal(result.allResults.length, 0);
    assert.equal(result.action, 'HOLD');
  }
  return record;
}

function assertDirectional(record, direction, agreement, confirmationCount) {
  assert.equal(record.detector.regime, direction === 'buy' ? 'trending_up' : 'trending_down');
  assert.equal(record.detector.input.available, true);
  if (phase === 'before') {
    assert.equal(record.raw, null, 'pre-repair vocabulary mismatch did not reproduce');
    assert.equal(record.result.winnerStrategy, null);
    assert.equal(record.result.action, 'HOLD');
    return;
  }
  if (phase === 'observe') return;
  assert.equal(record.raw.direction, direction);
  assert.equal(record.raw.confidence, record.detector.confidence * voteConfig.confidenceScale * voteConfig[agreement]);
  assert(record.raw.reason.endsWith(`[${agreement}]`));
  const candidate = record.result.allResults.find(row => row.strategyName === 'MarketRegime');
  assert(candidate, 'candidate did not reach full orchestrator selection');
  assert.equal(candidate.decisionAttribution.baseConfidence, record.raw.confidence);
  assert.equal(candidate.entryConfirmation.confirmedCount, confirmationCount);
  assert.deepEqual(candidate.entryConfirmation.policy, entryPolicy);
  if (record.raw.confidence >= ConfigLoader.get('confidence.minStrategyConfidence')) {
    assert.equal(record.result.winnerStrategy, 'MarketRegime');
    assert.equal(record.result.direction, direction);
    assert.equal(record.result.confidence, record.raw.confidence * 100);
    assert.deepEqual(record.result.exitContract.regimeChange, record.detector.input);
    assert.equal(record.result.entryConfirmation.owner, 'MarketRegime');
    assert.equal(record.result.sizingContributors.strategyEntryMultiplier, entryPolicy.baseSizeMultiplier);
  } else {
    assert.equal(record.result.winnerStrategy, null);
    assert.equal(record.result.action, 'HOLD');
  }
}

assert.equal(ConfigLoader.get('pipeline.enableMarketRegime'), false);
const reused = new StrategyOrchestrator({ mtfBaseTimeframe: '15m' });
const up = makeInput('up');
runCase('disabled_before_enable', up, reused);
const enableReceipt = setEnabled(true);
const ascending = runCase('upward', up, reused);
assert.equal(ascending.trend, 'up');
assertDirectional(ascending, 'buy', 'aligned', 3);
const descending = runCase('downward', makeInput('down'));
assert.equal(descending.trend, 'down');
assertDirectional(descending, 'sell', 'aligned', 3);
for (const [kind, direction] of [['moderate_up', 'buy'], ['moderate_down', 'sell']]) {
  const record = runCase(kind, makeInput(kind));
  assertDirectional(record, direction, 'aligned', 3);
}
for (const kind of ['range', 'volatile']) {
  const record = runCase(kind, makeInput(kind));
  assert.equal(record.detector.regime, kind === 'range' ? 'ranging' : 'volatile');
  assert.equal(record.raw, null);
  assert.equal(record.result.action, 'HOLD');
}
const short = runCase('insufficient_regime_history', makeInput('up', { count: 5, higherFrames: false }));
assert.equal(short.detector.input.available, false);
assert.equal(short.detector.input.reason, 'insufficient_regime_history');
assert.equal(short.raw, null);
assert.equal(short.result.action, 'HOLD');
const partial = runCase('unavailable_supertrend', makeInput('up', { count: 10, higherFrames: false }));
assert.equal(partial.trend, null);
assertDirectional(partial, 'buy', 'partial', 0);
const noHigher = runCase('unavailable_higher_frames', makeInput('up', { higherFrames: false }));
assertDirectional(noHigher, 'buy', 'aligned', 0);
if (phase === 'after') {
  assert.equal(noHigher.result.entryConfirmation.unavailableCount, entryPolicy.timeframes.length);
  assert(noHigher.result.entryConfirmation.checks.every(check => check.status === 'unavailable'));
}
const conflictingHigher = runCase('opposing_higher_frames', makeInput('up', { higherKind: 'down' }));
assertDirectional(conflictingHigher, 'buy', 'aligned', 0);
for (const kind of ['down_rebound', 'up_reversal']) {
  const record = runCase(kind, makeInput(kind));
  const direction = kind === 'down_rebound' ? 'sell' : 'buy';
  assert.equal(record.trend, kind === 'down_rebound' ? 'up' : 'down');
  assertDirectional(record, direction, 'conflict', 3);
}
const nullRegime = makeInput('up');
nullRegime.regime = null;
const absent = runCase('absent_regime', nullRegime);
assert.equal(absent.raw, null);
assert.equal(absent.result.action, 'HOLD');
const disableReceipt = setEnabled(false);
runCase('disabled_after_enable', up, reused);
assert.deepEqual(numericLeaves(JSON.parse(fs.readFileSync(settingsPath, 'utf8'))), numericLeaves(originalSettings));
console.log('SUMMARY_RECEIPT ' + JSON.stringify({ phase, cases: records.length, sourceHashes,
  detectorConfiguration: detector.config, voteConfig, entryPolicy, enableReceipt, disableReceipt,
  syntheticInputs: true, mockStrategyCallbacks: false, fullTradingLoopExecuted: false,
  currentProfileMarketRegimeEnabled: originalSettings.launchProfiles[profileName].pipeline.enableMarketRegime,
  sandboxOnlyChanges: ['paper.strategies.soloFilter=[MarketRegime]', 'pipeline.enableMarketRegime=false,true,false'],
  numericTradingSettingsUnchanged: true,
  verdict: phase === 'before' ? 'vocabulary_mismatch_reproduced' : phase === 'after' ? 'contract_verified_in_isolation' : 'observations_only' }));
