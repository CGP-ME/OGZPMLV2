'use strict';
// Bounded source-method diagnostics. Run only via scripts/test-isolated.py.
// Every candle/account/token below is synthetic. No runner, adapter, or network client is created.
const assert = require('assert/strict');
const path = require('path');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'));
Object.assign(process.env, {
  PROFILE: 'paper',
  ALPACA_API_KEY: 'synthetic-strategy-boundary-key',
  ALPACA_API_SECRET: 'synthetic-strategy-boundary-secret',
  KRAKEN_API_KEY: 'synthetic-strategy-boundary-key',
  KRAKEN_API_SECRET: 'synthetic-strategy-boundary-secret',
  WEBSOCKET_AUTH_TOKEN: 'synthetic-strategy-boundary-token',
});
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
const loaded = ConfigLoader.load({ loadDotenv: false, silent: true });
const output = { configuration: ConfigLoader.getReceipt(), boundaries: [] };
const note = (name, inputs, actual, limits) => output.boundaries.push({ name, inputs, actual, limits });
const candle = (t, minutes, c = 100) => ({
  t, etime: t + minutes * 60000, timestamp: t, o: c - 0.1, h: c + 0.5,
  l: c - 0.5, c, v: 1000, symbol: 'SYNTH', timeframe: `${minutes}m`,
});
const history = (count, minutes) => Array.from({ length: count }, (_, i) =>
  candle(Date.UTC(2026, 10, 30, 14, 30) + i * minutes * 60000, minutes, 100 + Math.sin(i / 3)));

const SmartMoneySweep = require(path.join(root, 'modules/SmartMoneySweep'));
for (const minutes of [1, 5, 15]) {
  const sms = new SmartMoneySweep(() => loaded.config.strategies.SmartMoneySweep);
  let volumeProfileCalls = 0;
  const compute = sms._computeVolumeProfile.bind(sms);
  sms._computeVolumeProfile = (...args) => { volumeProfileCalls++; return compute(...args); };
  const bars = history(loaded.config.internals.candleStore.maxCandles, minutes);
  const result = sms.update(bars.at(-1), bars);
  const requiredBars = sms.vpLookbackBars > 0 ? sms.vpLookbackBars : sms.vpDays * Math.round(390 / minutes);
  note('sms_history_capacity', { minutes, historyBars: bars.length, requiredBars },
    { volumeProfileCalls, signal: result }, 'Observed actual update method; synthetic price history is not a natural setup or profitability proof.');
  if (minutes < 15) assert.equal(volumeProfileCalls, 0);
  else assert.equal(volumeProfileCalls, 1);
}

const smsClock = new SmartMoneySweep(() => loaded.config.strategies.SmartMoneySweep);
for (const iso of ['2026-11-30T13:45:00Z', '2026-11-30T20:30:00Z', '2026-03-02T13:45:00Z', '2026-12-01T14:45:00Z']) {
  const date = new Date(iso);
  const realET = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
  note('sms_session_clock', { iso, actualNewYorkClock: realET },
    { inCash: smsClock._inCashSession(date), inValid: smsClock._inValidSession(date) },
    'Actual session methods compared with system IANA timezone; no exchange holiday/calendar claim.');
}
assert.equal(smsClock._inCashSession(new Date('2026-11-30T13:45:00Z')), true);

const BreakAndRetest = require(path.join(root, 'modules/BreakAndRetest'));
const br = new BreakAndRetest(() => loaded.config.strategies.BreakRetest, () => loaded.config.exitContracts.BreakRetest);
br.activeBreak = { level: 100, direction: 'bullish', breakBar: 0, breakoutHigh: 102, levelTests: 2, source: 'synthetic_seed' };
const bars = history(30, 15);
const retest = { ...bars.at(-1), o: 100.2, h: 100.5, l: 99.95, c: 100.3 };
bars[bars.length - 1] = retest;
br.update(retest, bars);
assert.equal(br.battleZone.candles.length, 2);
assert.equal(br.battleZone.candles[0], br.battleZone.candles[1]);
note('break_retest_duplicate_observation', { seededBreak: 'bullish level 100; completed breakout is injected', uniqueRetestCandles: 1 },
  { storedBattleCandles: br.battleZone.candles.length, sameObjectTwice: br.battleZone.candles[0] === br.battleZone.candles[1] },
  'Real update, retest and history methods; pre-existing activeBreak injected. Does not prove natural breakout detection.');

const { StrategyOrchestrator } = require(path.join(root, 'core/StrategyOrchestrator'));
const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '15m' });
const regimeStrategy = orchestrator.registeredStrategies.find(strategy => strategy.name === 'MarketRegime');
const directionalRegimes = ['trending_up', 'trending_down'];
for (const currentRegime of directionalRegimes) {
  const result = regimeStrategy.evaluate({ indicators: { trend: currentRegime === 'trending_up' ? 'bullish' : 'bearish' }, regime: { currentRegime, confidence: 0.9 }, extras: {}, priceHistory: bars });
  assert.equal(result, null);
  note('market_regime_vocabulary', { currentRegime, confidence: 0.9 }, { signal: result },
    'Actual registered evaluator called directly; MarketRegime is disabled in canonical paper profile.');
}
const patternStrategy = orchestrator.registeredStrategies.find(strategy => strategy.name === 'CandlePattern');
const patternResult = patternStrategy.evaluate({ patterns: [{ name: 'neutral-synthetic', direction: 'neutral', confidence: 0.9 }, { name: 'bullish-synthetic', direction: 'bullish', confidence: 0.8 }] });
assert.equal(patternResult, null);
note('candle_pattern_neutral_mask', { patterns: ['neutral confidence .9', 'bullish confidence .8'] }, { signal: patternResult },
  'Injected upstream patterns; producer reachability must be established separately from source.');

output.profile = loaded.config.mode.launchProfile;
output.inventory = orchestrator.registeredStrategies.map(s => ({ name: s.name, enabled: orchestrator.strategies.includes(s) }));
output.positionSizing = loaded.config.positionSizing;
output.completion = 'All listed assertions passed; no live runtime or natural-signal claim.';
console.log('STRATEGY_BOUNDARY_RESULT=' + JSON.stringify(output));
process.exit(0);
