'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
if (process.argv[2] === 'child') {
  const { MarketCalendar } = require(process.cwd() + '/foundation/MarketCalendar');
  const options = JSON.parse(fs.readFileSync('config/internals.json', 'utf8')).marketCalendar;
  const cal = new MarketCalendar(options);
  const rows = [];
  for (const [year, friday] of [[2026,27],[2027,26],[2028,24]]) {
    const date = day => new Date(Date.UTC(year,10,day,17));
    const stored = cal.getHolidays(year).filter(x => ['Thanksgiving Day','Black Friday'].includes(x.name));
    const atClose = cal.getMarketPhase(new Date(Date.UTC(year,10,friday,18)));
    rows.push({ year, stored, holiday: cal.checkHoliday(date(friday-1)),
      friday: cal.checkHoliday(date(friday)), closeMinute: cal.getMarketPhase(date(friday)).rthCloseMinute,
      atClose: atClose.isRTH, mondayCloseMinute: cal.getMarketPhase(date(friday+3)).rthCloseMinute,
      expectedFriday: year + '-11-' + friday });
  }
  console.log(JSON.stringify({ tz:process.env.TZ, rows,
    christmasCloseMinute:cal.getMarketPhase(new Date('2026-12-24T17:00:00Z')).rthCloseMinute }));
} else {
  const mode = process.argv[2];
  const results = [];
  for (const tz of ['UTC','America/New_York','America/Los_Angeles','Asia/Tokyo']) {
    const child = spawnSync(process.execPath,[__filename,'child'], { encoding:'utf8',env:{...process.env,TZ:tz} });
    assert.equal(child.status,0,child.stderr + child.stdout);
    const result = JSON.parse(child.stdout.trim());
    for (const row of result.rows) {
      row.correct = row.stored.find(x=>x.name==='Black Friday').date === row.expectedFriday
        && row.holiday.isHoliday === true && row.friday.halfDay === true
        && row.closeMinute === 780 && row.atClose === false && row.mondayCloseMinute === 960;
      if (mode === 'after') assert.equal(row.correct,true,JSON.stringify(row));
    }
    assert.equal(result.christmasCloseMinute,780);
    results.push(result);
  }
  if (mode === 'before') {
    assert.equal(results.find(x=>x.tz==='America/New_York').rows.every(x=>!x.correct),true);
    assert.equal(results.find(x=>x.tz==='UTC').rows.every(x=>x.correct),true);
  }
  console.log('CALENDAR_CIVIL_DATE_RECEIPT '+JSON.stringify({mode,
    source:crypto.createHash('sha256').update(fs.readFileSync('foundation/MarketCalendar.js')).digest('hex'),
    results, limits:['Synthetic timestamps; actual calendar class and canonical options. No runtime activation or whole-calendar certification.']}));
}
