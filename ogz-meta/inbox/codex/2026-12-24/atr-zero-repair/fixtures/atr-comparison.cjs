'use strict';
require(`${process.cwd()}/test/helpers/require-isolation.cjs`)();
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
Object.assign(process.env, {
  WEBSOCKET_AUTH_TOKEN: 'synthetic-atr-fixture', ALPACA_API_KEY: 'synthetic-atr-key',
  ALPACA_API_SECRET: 'synthetic-atr-secret', KRAKEN_API_KEY: 'synthetic-atr-key',
  KRAKEN_API_SECRET: 'synthetic-atr-secret',
});
const Config = require(`${process.cwd()}/foundation/ConfigLoader`);
Config.load({ silent: true, loadDotenv: false });
const IndicatorEngine = require(`${process.cwd()}/core/indicators/IndicatorEngine`);
const { StrategyOrchestrator } = require(`${process.cwd()}/core/StrategyOrchestrator`);
const before = process.argv.includes('--before');
const original = Config.getAll();
const history = (flat = false, halfRange = 0.5) => Array.from({ length: 240 }, (_, i) => {
  const price = flat ? 100 : 100 + i * 0.02;
  return { symbol: 'TSLA', timeframe: '15m', brokerId: 'alpaca',
    t: Date.parse('2026-12-01T00:00:00Z') + i * 900000,
    etime: Date.parse('2026-12-01T00:00:00Z') + (i + 1) * 900000,
    o: price, h: price + (flat ? 0 : halfRange), l: price - (flat ? 0 : halfRange),
    c: price, v: 100, historyComplete: true, isFinal: true };
});
function indicators(candles) {
  const engine = new IndicatorEngine({ ...Config.get('indicators.engine'),
    ...Config.get('internals.indicators.engine'), symbol: 'TSLA', tf: '15m' });
  for (const c of candles) engine.updateCandle(c);
  return engine.getSnapshot().indicators;
}
function evaluate(candles, packet = indicators(candles)) {
  const owner = new StrategyOrchestrator({ mtfBaseTimeframe: '15m' });
  for (const { name } of [...owner.registeredStrategies]) if (name !== 'EMASMACrossover') owner.removeStrategy(name);
  for (const c of candles) owner.ingestMarketCandle('TSLA', c);
  return { atr: packet.atr, output: owner.evaluate(packet, [], null, candles, {
    symbol: 'TSLA', timeframe: '15m', price: candles.at(-1).c,
    mtf: owner.captureDecisionMtf('TSLA', candles.at(-1)),
  }) };
}
const rows = [];
function save(changes) {
  const receipt = Config.getReceipt();
  const result = Config.saveSettings({ requestId: `atr-fixture-${rows.length}`,
    expectedRevision: receipt.settings, expectedSettingsHash: receipt.settingsHash, changes });
  assert.equal(result.success, true, JSON.stringify(result));
  return { saved: result.saved, applied: result.applied, changes };
}
function record(name, candles, packet, settingChange) {
  const result = { name, settingChange, filters: Config.get('filters'),
    strategyFloor: Config.get('exitContracts.EMASMACrossover.atrMinPercent'), ...evaluate(candles, packet) };
  rows.push(result);
  return result;
}
const flat = history(true);
const ordinary = history();
const zero = record('measured_zero_default_period14', flat);
assert.equal(zero.atr, 0);
assert.equal(zero.output.action, before ? 'SELL' : 'HOLD');
const small = record('small_positive_default_period14', history(false, 0.0001));
assert.equal(small.output.action, 'HOLD');
const positive = record('ordinary_positive', ordinary);
assert.equal(positive.output.action, 'BUY');
let saved = save({ 'filters.atrMinPercent': 0 });
const zeroMinimum = record('measured_zero_with_zero_minimum', flat, undefined, saved);
assert.equal(zeroMinimum.output.action, 'SELL');
saved = save({ 'filters.atrMinPercent': original.filters.atrMinPercent, 'filters.atrEnabled': false });
const disabled = record('measured_zero_filter_disabled', flat, undefined, saved);
assert.equal(disabled.output.action, 'SELL');
saved = save({ 'filters.atrEnabled': original.filters.atrEnabled });
const restored = record('measured_zero_filter_restored', flat, undefined, saved);
assert.equal(restored.output.action, before ? 'SELL' : 'HOLD');
for (const mode of ['null', 'missing']) {
  const packet = indicators(ordinary);
  if (mode === 'null') packet.atr = null;
  else delete packet.atr;
  packet.volatility = 1;
  const row = record(`unavailable_${mode}_consumer_contrast`, ordinary, packet);
  assert.equal(row.output.action, 'BUY');
}
const paths = ['core/StrategyOrchestrator.js', 'core/indicators/IndicatorEngine.js',
  'modules/EMASMACrossoverSignal.js', 'foundation/ConfigLoader.js', 'core/ExitContractManager.js',
  'core/TradingLoop.js'];
const TradingLoop = require(`${process.cwd()}/core/TradingLoop`);
const receiptOwner = Object.create(TradingLoop.prototype);
for (const row of rows) {
  row.actualFilteredReceipt = receiptOwner._autopsyFilteredStrategies(row.output);
  for (const filtered of row.actualFilteredReceipt) {
    assert.equal(filtered.normalizationError, undefined);
    if (filtered.rejectedBy !== 'atr_pre_entry_filter') continue;
    const gate = filtered.decisionAttribution.contributors.find(c => c.name === 'atr_pre_entry_filter');
    assert.equal(gate.passed, false);
    assert.equal(gate.atrPercent, row.atr / (row.atr === 0 ? 100 : ordinary.at(-1).c) * 100);
  }
}
console.log('ATR_COMPARISON=' + JSON.stringify({ phase: before ? 'before' : 'after',
  source: paths.map(path => ({ path, sha256: crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex') })),
  limits: ['Synthetic history through actual IndicatorEngine and registered EMA/Orchestrator.',
    'Only EMA retained with removeStrategy; no runner, order submission, broker or browser.',
    'Save calls use disposable sandbox settings; host values untouched.',
    'Missing-ATR rows are explicit consumer contrasts with finite volatility, not endogenous history.'], rows }));
