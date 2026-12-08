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

const { CandleStore } = req('core/CandleStore');
const { performance } = require('perf_hooks');
const sms = make();
const requirement = sms.getHistoryRequirement('1m');
assert.equal(requirement.requiredBars, 1950);
const rows = [];
for (const day of ['2026-12-01','2026-12-02','2026-12-03','2026-12-04','2026-12-07']) {
  for (let i = 0; i < 390; i++) {
    const time = Date.parse(day + 'T14:30:00Z') + i * 60000;
    rows.push({symbol:'TSLA', timeframe:'1m', brokerId:'alpaca',time,timestamp:time,
      etime:time+60000,closed:true,open:100,high:102,low:98,close:101,volume:1000});
  }
}
const store = new CandleStore({maxCandles:250,historyRequirements:tf=>[sms.getHistoryRequirement(tf)]});
const start=performance.now();
store.addCandles('TSLA','1m',rows);
const durationMs=performance.now()-start;
const selected=store.getRetainedCandles('TSLA','1m');
assert.deepEqual(selected.map(x=>x.time),rows.map(x=>x.time));
assert.equal(store.getCandles('TSLA','1m').length,250);
verifySource();
console.log('HYDRATION_RESULT '+JSON.stringify({phase,inputRows:rows.length,retained:selected.length,
  working:store.getCandles('TSLA','1m').length,durationMs,
  required:requirement.requiredBars,fetchBars:requirement.fetchBars,
  retainedTimeHash:crypto.createHash('sha256').update(JSON.stringify(selected.map(x=>x.time))).digest('hex')}));
