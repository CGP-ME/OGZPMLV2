'use strict';
// Actual CandleStore and SmartMoneySweep methods, synthetic native candles only.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const req = file => require(path.resolve(file));
req('test/helpers/require-isolation.cjs')();
const identity = req(process.argv[2]);
const digest = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const verifySource = () => {
  for (const [file, hash] of Object.entries(identity.hashes)) assert.equal(digest(file), hash, file);
};
verifySource();
const scratch = fs.mkdtempSync('/tmp/smart-money-history-');
process.env.DOTENV_CONFIG_PATH = path.join(scratch, 'synthetic.env');
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH,
  'ALPACA_API_KEY=synthetic-offline-key\nALPACA_API_SECRET=synthetic-offline-secret\nKRAKEN_API_KEY=synthetic-offline-key\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline-token\n');
process.env.PROFILE = 'paper';
const Config = req('foundation/ConfigLoader');
Config.load({ silent: true });
const SmartMoneySweep = req('modules/SmartMoneySweep');
const { CandleStore } = req('core/CandleStore');
const config = Config.get('strategies.SmartMoneySweep');
const maxCandles = Config.getInternalsFileValue('candleStore.maxCandles');
const minimumVpRthFraction = Config.getInternalsFileValue('strategies.SmartMoneySweep.minimumVpRthFraction');
const makeStrategy = overrides => new SmartMoneySweep(() => ({ ...config, ...overrides }));
const classifier = makeStrategy();
function candle(time, minutes, splitPrices = false) {
  const inSession = classifier._inCashSession(new Date(time));
  const price = splitPrices && !inSession ? 200 : 100;
  return { symbol: 'BTC-USD', timeframe: `${minutes}m`, time, timestamp: time,
    etime: time + minutes * 60000, o: price, h: price + 2, l: price - 2,
    c: price + 1, v: 1000, closed: true };
}
function continuous(minutes, count, splitPrices = false) {
  const end = Date.parse('2026-12-07T08:15:00Z');
  return Array.from({ length: count }, (_, i) => candle(end - (count - 1 - i) * minutes * 60000, minutes, splitPrices));
}
function regularSessions(minutes) {
  const days = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-07'];
  return days.flatMap(day => Array.from({ length: Math.round(390 / minutes) }, (_, i) =>
    candle(Date.parse(`${day}T14:30:00Z`) + i * minutes * 60000, minutes)));
}
function summarizeProfileInput(strategy, input) {
  return { candles: input.length,
    matchingCashClock: input.filter(row => strategy._inCashSession(strategy._getCandleDate(row))).length,
    first: input[0]?.time ?? null, last: input.at(-1)?.time ?? null };
}
function evaluate(label, input, overrides) {
  const strategy = makeStrategy(overrides);
  const profileCalls = [];
  const normalProfile = strategy._computeVolumeProfile;
  strategy._computeVolumeProfile = function (rows) {
    const profile = normalProfile.call(this, rows);
    profileCalls.push({ ...summarizeProfileInput(this, rows), profile });
    return profile;
  };
  const warnings = [];
  const normalWarn = console.warn;
  console.warn = (...args) => warnings.push(args.join(' '));
  let signal;
  try { signal = strategy.update(input.at(-1), input); }
  finally { console.warn = normalWarn; }
  const minutes = strategy._detectTimeframe(input);
  return { label, inputCandles: input.length, detectedMinutes: minutes,
    requiredVpBars: strategy.vpLookbackBars > 0 ? strategy.vpLookbackBars : strategy.vpDays * Math.round(390 / minutes),
    input: summarizeProfileInput(strategy, input), profileCalls, warnings, signal };
}
const cases = [];
for (const minutes of [1, 5, 15]) {
  const rows = continuous(minutes, maxCandles + 100, true);
  const store = new CandleStore({ maxCandles });
  store.addCandles('BTC-USD', `${minutes}m`, rows);
  const retained = store.getCandles('BTC-USD', `${minutes}m`);
  assert.equal(retained.length, maxCandles);
  cases.push(evaluate(`canonical_store_${minutes}m`, retained));
  cases.push(evaluate(`adequate_regular_session_input_${minutes}m`, regularSessions(minutes)));
}
const shortRth = continuous(15, maxCandles, true);
cases.push(evaluate('explicit_all_hours_control', shortRth, { vpRthOnly: false }));
const direct = makeStrategy();
const filtered = shortRth.filter(row => direct._inCashSession(direct._getCandleDate(row)));
const selected = direct._buildVpSlice(shortRth, 130);
const contrast = { availableMatchingCashClock: filtered.length,
  selected: summarizeProfileInput(direct, selected),
  substitutedProfile: direct._computeVolumeProfile(selected),
  matchingClockOnlyProfile: direct._computeVolumeProfile(filtered) };
assert.equal(cases.find(row => row.label === 'canonical_store_1m').profileCalls.length, 0);
assert.equal(cases.find(row => row.label === 'canonical_store_5m').profileCalls.length, 0);
assert.equal(filtered.length, 64);
assert.equal(selected.length, 130);
assert(selected.some(row => !direct._inCashSession(direct._getCandleDate(row))));
for (const minutes of [1, 5, 15]) {
  const row = cases.find(row => row.label === `adequate_regular_session_input_${minutes}m`);
  assert.equal(row.profileCalls.length, 1);
  assert.equal(row.profileCalls[0].candles, row.requiredVpBars);
  assert.equal(row.profileCalls[0].matchingCashClock, row.requiredVpBars);
  assert.deepEqual(row.warnings, []);
}
const nativeIntervalIdentity = [];
for (const [timeframe, minutes] of [['1m', 1], ['5m', 5], ['15m', 15], ['30m', 30], ['1h', 60], ['4h', 240], ['1d', 1440]]) {
  for (const separation of [1, 2]) {
    const last = Date.parse('2026-12-07T15:30:00Z');
    const rows = [candle(last - separation * minutes * 60000, minutes), candle(last, minutes)]
      .map(row => ({ ...row, timeframe }));
    nativeIntervalIdentity.push({ timeframe, nativeMinutes: minutes, separationInNativeIntervals: separation,
      inferredMinutes: direct._detectTimeframe(rows) });
  }
}
const overnight = [
  candle(Date.parse('2026-12-04T20:59:00Z'), 1),
  candle(Date.parse('2026-12-07T14:30:00Z'), 1),
];
nativeIntervalIdentity.push({ timeframe: '1m', nativeMinutes: 1, separation: 'stock_weekend',
  inferredMinutes: direct._detectTimeframe(overnight) });
const cachePath = path.join(scratch, 'synthetic-candle-cache.json');
const stored = new CandleStore({ maxCandles });
const cacheEnd = Date.now() - 15 * 60000;
stored.addCandles('BTC-USD', '15m', Array.from({ length: maxCandles }, (_, i) =>
  candle(cacheEnd - (maxCandles - 1 - i) * 15 * 60000, 15)));
const diskMaxCandles = Config.getInternalsFileValue('candleStore.diskMaxCandles');
const diskMaxAgeMs = Config.getInternalsFileValue('candleStore.diskMaxAgeMs');
stored.saveToDisk(cachePath, 'BTC-USD', '15m', diskMaxCandles);
const savedCandles = JSON.parse(fs.readFileSync(cachePath, 'utf8')).candles['BTC-USD__15m'].length;
const restored = new CandleStore({ maxCandles });
restored.loadFromDisk(cachePath, 'BTC-USD', '15m', diskMaxAgeMs);
const cacheRoundTrip = { beforeSave: stored.getCandles('BTC-USD', '15m').length,
  diskMaxCandles, diskMaxAgeMs, savedCandles, restoredCandles: restored.getCandles('BTC-USD', '15m').length };
verifySource();
console.log('SMART_MONEY_HISTORY_RESULT=' + JSON.stringify({
  status: 'baseline_defects_reproduced', sourceHead: identity.head,
  sourceFilesVerifiedBeforeAndAfter: Object.keys(identity.hashes).length,
  effectiveConfig: { maxCandles, minimumVpRthFraction, strategy: config }, cases, contrast,
  nativeIntervalIdentity, cacheRoundTrip,
  limitations: ['Synthetic candles, not broker history or natural trade signals.',
    'Regular-session membership uses the current production clock implementation, including its existing limitations.',
    'Profile methods are observed without substituting their calculation; full trading loop and broker execution are not exercised.']
}));
