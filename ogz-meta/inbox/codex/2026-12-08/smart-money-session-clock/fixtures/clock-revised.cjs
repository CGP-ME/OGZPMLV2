'use strict';
// Synthetic candle execution only, inside the mandatory helper sandbox.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const req = file => require(path.resolve(file));
req('test/helpers/require-isolation.cjs')();
const identity = req(process.argv[2]);
const phase = process.argv[3];
if (process.argv[4]) {
  const payload = req(process.argv[4]);
  for (const [name, text] of Object.entries(payload)) fs.writeFileSync(name, text);
}
const digest = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const verifySource = () => {
  for (const [name, hash] of Object.entries(identity.hashes)) assert.equal(digest(name), hash, name);
};
verifySource();
const scratch = fs.mkdtempSync('/tmp/sms-clock-');
process.env.DOTENV_CONFIG_PATH = path.join(scratch, 'synthetic.env');
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH,
  'ALPACA_API_KEY=synthetic-offline-key\nALPACA_API_SECRET=synthetic-offline-secret\nKRAKEN_API_KEY=synthetic-offline-key\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline-token\n');
process.env.PROFILE = 'paper';
const Config = req('foundation/ConfigLoader');
Config.load({ silent: true });
const SmartMoneySweep = req('modules/SmartMoneySweep');
const { MarketCalendar, getNYTimeParts } = req('foundation/MarketCalendar');
const config = Config.get('strategies.SmartMoneySweep');
const calendarConfig = Config.getInternalsFileValue('marketCalendar');
assert.equal(calendarConfig.timezone, 'America/New_York');
const make = overrides => new SmartMoneySweep(() => ({ ...config, ...overrides }));
const cashStart = config.cashSessionStartHour * 60 + config.cashSessionStartMinute;
const cashEnd = config.cashSessionEndHour * 60 + config.cashSessionEndMinute;
const entryStart = config.validSessionStartHour * 60 + config.validSessionStartMinute;
const entryEnd = config.validSessionEndHour * 60 + config.validSessionEndMinute;
// Explicit UTC offsets on either side of the US second-March/first-November
// Sunday transitions. Expected membership does not call the production clock.
const dates = [
  ['2024-03-08', 300], ['2024-03-11', 240], ['2024-11-01', 240], ['2024-11-04', 300],
  ['2025-03-07', 300], ['2025-03-10', 240], ['2025-10-31', 240], ['2025-11-03', 300],
  ['2026-03-06', 300], ['2026-03-09', 240], ['2026-10-30', 240], ['2026-11-02', 300],
  ['2026-01-12', 300], ['2026-12-08', 300],
];
const instant = (day, offset, localMinute) => Date.parse(day + 'T00:00:00Z') + (offset + localMinute) * 60000;
const candle = (time, minutes) => ({
  symbol: 'BTC-USD', timeframe: minutes + 'm', brokerId: 'kraken',
  time, timestamp: time, etime: time + minutes * 60000, closed: true,
  open: 100, high: 102, low: 98, close: 101, volume: 1000,
});
const strategy = make();
const clockCases = [];
for (const [day, offset] of dates) {
  for (const minute of new Set([cashStart - 1, cashStart, cashEnd - 1, cashEnd,
    entryStart - 1, entryStart, entryEnd - 1, entryEnd])) {
    const date = new Date(instant(day, offset, minute));
    const expected = { cash: minute >= cashStart && minute < cashEnd,
      entry: minute >= entryStart && minute < entryEnd };
    const clock = strategy._getCandleTime(candle(date.getTime(), 1));
    const actual = { cash: strategy._inCashSession(clock), entry: strategy._inValidSession(clock) };
    assert.equal(getNYTimeParts(date).minuteOfDay, minute, 'existing clock agrees with explicit local time');
    clockCases.push({ utc: date.toISOString(), localMinute: minute, expected, actual,
      matches: actual.cash === expected.cash && actual.entry === expected.entry });
  }
}
const historyCases = [];
for (const [day, offset] of dates) {
  for (const minutes of [1, 5]) {
    const rows = Array.from({ length: Math.ceil((cashEnd - cashStart + 120) / minutes) }, (_, i) =>
      candle(instant(day, offset, cashStart - 60 + i * minutes), minutes));
    const expected = rows.filter(row => {
      const localMinute = (row.time - instant(day, offset, 0)) / 60000;
      return localMinute >= cashStart && localMinute < cashEnd;
    });
    const sms = make({ vpDays: 1, vpLookbackBars: expected.length });
    const history = { source: 'native_profile_history', cutoff: rows.at(-1).etime, candles: rows };
    const request = sms.getHistoryRequirement(minutes + 'm');
    const accepted = rows.filter(request.accepts);
    const selected = sms._buildVpSlice(rows, request.requiredBars);
    const signal = sms.update(rows.at(-1), rows.slice(-250), history);
    const selectedMatches = JSON.stringify(selected.map(row => row.time)) === JSON.stringify(expected.map(row => row.time));
    assert.deepEqual(accepted.map(row => row.time), selected.map(row => row.time), 'retention/selection clock agreement');
    historyCases.push({ day, timeframe: minutes + 'm', inputRows: rows.length,
      expectedRows: expected.length, required: request.requiredBars,
      readiness: sms.historyStatus, selectedMatches,
      expectedFirst: new Date(expected[0].time).toISOString(),
      expectedLast: new Date(expected.at(-1).time).toISOString(),
      actualFirst: new Date(selected[0].time).toISOString(),
      actualLast: new Date(selected.at(-1).time).toISOString(), signal });
  }
}
const ivbCases = [];
for (const [day, offset] of dates) {
  const sms = make();
  sms._updateIVB(candle(instant(day, offset, cashStart - 30), 1), 1);
  const beforeOpen = { sessionDay: sms.sessionDay, bars: sms.ivbBarCount };
  sms._updateIVB(candle(instant(day, offset, cashStart), 1), 1);
  ivbCases.push({ day, beforeOpen, atOpen: { sessionDay: sms.sessionDay, bars: sms.ivbBarCount },
    matches: beforeOpen.sessionDay === '' && beforeOpen.bars === 0
      && sms.sessionDay === day && sms.ivbBarCount === 1 });
}
const hotConfig = { ...config };
const hot = new SmartMoneySweep(() => hotConfig);
const controlCandle = candle(Date.parse('2026-12-08T15:00:00Z'), 1); // 10:00 Eastern
const controlDate = hot._getCandleTime(controlCandle);
assert.equal(hot._inCashSession(controlDate), true);
hotConfig.cashSessionStartHour = 11;
hot.getHistoryRequirement('1m');
assert.equal(hot._inCashSession(hot._getCandleTime(controlCandle)), false, 'configured window refresh still applies');
assert.equal(hot._getCandleTime(controlCandle), controlDate, 'same timestamp reuses derived clock');
controlCandle.time = controlCandle.timestamp = Date.parse('2026-12-08T17:00:00Z');
const revisedTime = hot._getCandleTime(controlCandle);
assert.notEqual(revisedTime, controlDate, 'timestamp correction recomputes clock');
assert.equal(revisedTime.minuteOfDay, 720);
assert.equal(hot._inCashSession(revisedTime), true);
assert.equal(hot._getCandleTime({}), null);
assert.equal(strategy._inCashSession(null), false);
assert.equal(strategy._inValidSession(null), false);
const allHours = make({ vpRthOnly: false });
assert.equal(allHours.getHistoryRequirement('1m').accepts(candle(Date.parse('2026-03-06T01:00:00Z'), 1)), true);
// Record constructor work in the actual shared clock, not a timing assertion.
const formatter = Intl.DateTimeFormat;
let constructions = 0;
Intl.DateTimeFormat = new Proxy(formatter, {
  construct(target, args) { constructions++; return Reflect.construct(target, args); },
});
let calendar;
const samples = [];
try {
  calendar = new MarketCalendar(calendarConfig);
  for (let i = 0; i < 1000; i++) samples.push(calendar.getNYTimeParts(new Date(1796736600000 + i * 60000)));
} finally { Intl.DateTimeFormat = formatter; }
assert.equal(samples.length, 1000);
const mismatches = {
  clock: clockCases.filter(row => !row.matches).length,
  profileSelection: historyCases.filter(row => !row.selectedMatches).length,
  ivbStart: ivbCases.filter(row => !row.matches).length,
};
if (phase === 'before') {
  assert(mismatches.clock > 0 && mismatches.profileSelection > 0 && mismatches.ivbStart > 0);
} else {
  assert.deepEqual(mismatches, { clock: 0, profileSelection: 0, ivbStart: 0 });
  assert.equal(constructions, 1, 'one formatter serves the repeated clock reads');
}
verifySource();
console.log('SMS_CLOCK_RESULT=' + JSON.stringify({ phase, sourceIdentity: identity.label,
  sourceFilesVerifiedBeforeAndAfter: Object.keys(identity.hashes).length,
  hostTimezone: process.env.TZ, calendarTimezone: calendarConfig.timezone,
  configuredWindows: { cashStart, cashEnd, entryStart, entryEnd },
  mismatches, clockCases, historyCases, ivbCases,
  formatterConstructionsFor1000Reads: constructions,
  controls: { hotWindowRefresh: true, allHoursHistory: true, nullDate: true },
  calendarSamplesSha256: crypto.createHash('sha256').update(JSON.stringify(samples)).digest('hex'),
  limits: ['Synthetic native-shaped candles, no provider or order calls.',
    'Actual SMS update/history/IVB and shared clock methods; not a whole trading-loop or profitability run.',
    'Window membership remains a clock predicate, not a holiday/weekend calendar.',
    'IVB reconstruction after a late start and daily automatic profile counts remain separate.'] }));
