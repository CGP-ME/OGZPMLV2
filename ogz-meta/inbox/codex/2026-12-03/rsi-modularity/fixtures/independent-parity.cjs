'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const sourceHashes = JSON.parse(fs.readFileSync(0, 'utf8'));
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const settingsPath = path.join(root, 'config/settings.json');
const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
// Isolate the real RSI producer; no signal, ranking, indicator or contract stub.
settings.launchProfiles.paper.strategies.soloFilter = ['RSI'];
fs.writeFileSync(settingsPath, JSON.stringify(settings));
process.env.PROFILE = 'paper';
// These are fixture strings inside the isolated namespace, never account keys.
process.env.DOTENV_CONFIG_PATH = '/tmp/rsi-independent-review.env';
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH,
  ['WEBSOCKET_AUTH_TOKEN', 'ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET']
    .map(key => `${key}=synthetic-offline-rsi-review`).join('\n') + '\n');
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
ConfigLoader.load({ silent: true });
const { StrategyOrchestrator } = require(path.join(root, 'core/StrategyOrchestrator'));
const { IndicatorCalculator } = require(path.join(root, 'core/IndicatorCalculator'));
const { TIMEFRAME_MS } = require(path.join(root, 'core/TimeframeEngine'));
const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
const records = [];
const initialDiagnostics = orchestrator.diagFunnel.RSI;

function candles(closes, timeframe, symbol) {
  return closes.map((close, index) => ({
    time: 1700000000000 + index * TIMEFRAME_MS[timeframe],
    o: close, h: close + 1, l: close - 1, c: close, v: 1000,
    timeframe, symbol,
  }));
}
const pullback = Array.from({ length: 250 }, (_, i) => i < 230 ? 100 + i * 0.1 : 123 - (i - 229) * 0.3);
const rising = Array.from({ length: 250 }, (_, i) => 100 + i * 0.1);
const falling = Array.from({ length: 250 }, (_, i) => 150 - i * 0.1);
function reload({ enabled = true, regimeTimeframe = 'trading' } = {}) {
  settings.launchProfiles.paper.pipeline.enableRSI = enabled;
  settings.strategies.RSI.regimeMaFilter.timeframe = regimeTimeframe;
  fs.writeFileSync(settingsPath, JSON.stringify(settings));
  const result = ConfigLoader.load({ force: true, silent: true });
  assert.notEqual(result.success, false);
}
function run(name, { closes = pullback, timeframe = '1m', symbol = 'TSLA', mtfIndicators = {}, mtfCandles = {} } = {}) {
  const history = candles(closes, timeframe, symbol);
  const result = orchestrator.evaluate({ atr: 1, volatility: 1 }, [], null, history, {
    symbol, timeframe, price: history.at(-1).c,
    mtf: { confluence: null, indicators: mtfIndicators, candles: mtfCandles },
  });
  assert.equal(result.unavailableStrategies.length, 0);
  if (result.action === 'BUY') {
    assert.equal(result.winnerStrategy, 'RSI');
    assert.equal(result.exitContract.rsiPeriod, settings.strategies.RSI.period);
    assert.equal(result.exitContract.rsiExitLong, settings.strategies.RSI.exitAbove);
    assert.equal(result.timeframe, timeframe);
  }
  records.push({ name, symbol, timeframe, rsi: IndicatorCalculator.calculateRSI(history, settings.strategies.RSI.period),
    action: result.action, confidence: result.confidence, winner: result.winnerStrategy,
    exitContract: result.exitContract, sizingMultiplier: result.sizingMultiplier,
    allResults: result.allResults, filteredResults: result.filteredResults,
    unavailableStrategies: result.unavailableStrategies,
    diagnostics: { ...orchestrator.diagFunnel.RSI } });
  return result;
}
const plain = run('plain_buy');
assert.equal(plain.action, 'BUY');
const adjusted = run('mtf_conflict_and_alignment_new_symbol_frame', {
  symbol: 'NVDA', timeframe: '5m', mtfIndicators: { '4h': { trend: 'bearish' }, '1h': { rsi: 30 } },
});
assert.equal(adjusted.action, 'BUY');
assert.equal(adjusted.allResults[0].decisionAttribution.selectionScore.final,
  plain.allResults[0].decisionAttribution.selectionScore.final * settings.orchestrator.rsiMtf.fourHourTrendConflictMultiplier
    + settings.orchestrator.rsiMtf.hourlyRsiAlignBoost);
const neutral = run('mtf_cache_does_not_leak_back', { timeframe: '15m' });
assert.equal(neutral.allResults[0].decisionAttribution.selectionScore.final, plain.allResults[0].decisionAttribution.selectionScore.final);
assert.equal(run('outside_buy_threshold', { closes: rising }).action, 'HOLD');
assert.equal(run('price_below_regime_ma', { closes: falling }).action, 'HOLD');
assert.equal(run('insufficient_rsi_seed', { closes: falling.slice(0, 5) }).action, 'HOLD');
assert.equal(run('unavailable_regime_ma', { closes: falling.slice(0, 30) }).action, 'HOLD');
reload({ enabled: false });
assert.equal(run('pipeline_disabled_after_reload').action, 'HOLD');
reload();
assert.equal(run('pipeline_reenabled_after_reload').action, 'BUY');
assert.equal(orchestrator.diagFunnel.RSI, initialDiagnostics);
reload({ regimeTimeframe: '1h' });
assert.equal(run('native_1h_regime', { mtfCandles: { '1h': candles(rising, '1h', 'TSLA') } }).action, 'BUY');
reload({ regimeTimeframe: '4h' });
assert.equal(run('native_4h_regime', { mtfCandles: { '4h': candles(rising, '4h', 'TSLA') } }).action, 'BUY');
assert.equal(run('unavailable_native_4h_regime').action, 'HOLD');

const imported = {};
for (const file of Object.keys(require.cache)) {
  const relative = path.relative(root, file);
  if (relative.startsWith('node_modules/') || relative.startsWith('ogz-meta/inbox/')) continue;
  assert.ok(sourceHashes[relative], `Imported source outside pin: ${relative}`);
  imported[relative] = sha(fs.readFileSync(file));
  assert.equal(imported[relative], sourceHashes[relative], `Imported source differs: ${relative}`);
}
console.log('REVIEW_RESULT ' + JSON.stringify({ cases: records, importedSourceHashes: imported,
  declaredSettingsChanges: ['launchProfiles.paper.strategies.soloFilter=[RSI]',
    'launchProfiles.paper.pipeline.enableRSI=false/true',
    'strategies.RSI.regimeMaFilter.timeframe=trading/1h/4h'],
  boundary: 'No real market data, broker, fills or live runtime; same declared synthetic inputs for each pinned source.' }));
