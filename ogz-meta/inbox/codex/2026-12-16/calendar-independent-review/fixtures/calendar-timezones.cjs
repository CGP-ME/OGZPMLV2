'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const acorn = require('acorn');
require(path.join(process.cwd(), 'test/helpers/require-isolation.cjs'))();
const pinned = require('./pinned-source.json');
for (const [file, source] of Object.entries(pinned.sources)) {
  assert.equal(crypto.createHash('sha256').update(source).digest('hex'), pinned.sha256[file], file);
}
if (process.argv[2] !== 'child') {
  const zones = ['UTC', 'America/New_York', 'America/Chicago', 'America/Los_Angeles',
    'Europe/London', 'Asia/Tokyo', 'Australia/Sydney', 'Pacific/Kiritimati'];
  const results = zones.map(timezone => {
    const child = spawnSync(process.execPath, [__filename, 'child'], {
      env: { ...process.env, TZ: timezone }, encoding: 'utf8', timeout: 30000,
    });
    assert.equal(child.status, 0, `${timezone}: ${child.stderr || child.stdout}`);
    return JSON.parse(child.stdout);
  });
  assert.equal(results.find(row => row.processTimezone === 'UTC').baseline2026.blackFridayDate, '2026-11-27');
  assert.equal(results.find(row => row.processTimezone === 'America/New_York').baseline2026.blackFridayDate, '2026-11-26');
  assert.equal(results.find(row => row.processTimezone === 'America/New_York').baseline2026.rthCloseMinute, 960);
  assert.equal(results.find(row => row.processTimezone === 'America/New_York').baseline2026.windDownMinutesAt1255, 185);
  console.log(JSON.stringify({ candidateTree: pinned.candidateTree, base: pinned.base,
    results, boundaries: 'Exact calendar classes from base and candidate; exact SessionRouter countdown and EvalRuleEngine market-time-state consumer. Fresh sandbox child process per TZ. No live clock change, runner boot, venue call, order expiry, forced liquidation or state persistence.' }, null, 2));
  process.exit(0);
}

const settings = JSON.parse(pinned.sources['config/settings.json']);
const internals = JSON.parse(pinned.sources['config/internals.json']);
const at = (object, key) => key.split('.').reduce((value, part) => value[part], object);
const ConfigLoader = { getInternalsFileValue: key => at(internals, key) };
function moduleText(file) {
  const module = { exports: {} };
  new Function('module', 'exports', 'require', pinned.sources[file])(module, module.exports, name => {
    assert.equal(name, './ConfigLoader');
    return ConfigLoader;
  });
  return module.exports;
}
function exactMethods(file, names, bindings = {}) {
  const source = pinned.sources[file];
  const ast = acorn.parse(source, { ecmaVersion: 'latest', sourceType: 'script' });
  const classNode = ast.body.find(node => node.type === 'ClassDeclaration');
  const methods = names.map(name => {
    const method = classNode.body.body.find(node => node.type === 'MethodDefinition' && node.key.name === name);
    assert.ok(method, `${file}:${name}`);
    return source.slice(method.start, method.end);
  });
  return new Function(...Object.keys(bindings), `return {${methods.join(',\n')}};`)(...Object.values(bindings));
}
const Candidate = moduleText('foundation/MarketCalendar.js').MarketCalendar;
const Baseline = moduleText('baseline/MarketCalendar.js').MarketCalendar;
const candidate = new Candidate(internals.marketCalendar);
const baseline = new Baseline(internals.marketCalendar);
function consumers(calendar) {
  return {
    router: Object.assign({ activeSession: 'stocks' }, exactMethods('core/SessionRouter.js', ['_windDownCountdown'], {
      getNYTimeParts: date => calendar.getNYTimeParts(date), RTH_OPEN_MINUTE: internals.marketCalendar.regularStartMinute,
    })),
    rules: Object.assign({ config: { enabled: true, ttp: { enabled: true,
      marketTime: settings.launchProfiles.paper.venueGuards.ttp.marketTime } }, marketCalendar: calendar },
      exactMethods('core/EvalRuleEngine.js', ['getTtpMarketTimeState'])),
  };
}
const finalConsumers = consumers(candidate);
const baseConsumers = consumers(baseline);
const dates = ['2026-11-27', '2027-11-26', '2028-11-24'];
const checked = dates.map(date => {
  const year = Number(date.slice(0, 4));
  const holidays = candidate.getHolidays(year);
  const blackFriday = holidays.find(row => row.name === 'Black Friday');
  assert.deepEqual(blackFriday, { date, name: 'Black Friday', halfDay: true });
  assert.deepEqual(holidays.filter(row => row.name !== 'Black Friday'),
    baseline.getHolidays(year).filter(row => row.name !== 'Black Friday'));
  assert.strictEqual(candidate.getHolidays(year), holidays);
  const beforeOpen = new Date(`${date}T14:29:00Z`);
  const open = new Date(`${date}T14:30:00Z`);
  const beforeClose = new Date(`${date}T17:59:59Z`);
  const close = new Date(`${date}T18:00:00Z`);
  const afterClose = new Date(`${date}T18:01:00Z`);
  assert.equal(candidate.getMarketPhase(beforeOpen).phase, 'pre');
  assert.equal(candidate.getMarketPhase(open).phase, 'rth');
  assert.equal(candidate.getMarketPhase(beforeClose).isRTH, true);
  assert.equal(candidate.getMarketPhase(beforeClose).rthCloseMinute, 780);
  assert.equal(candidate.getMarketPhase(close).isRTH, false);
  assert.equal(candidate.getMarketPhase(afterClose).isRTH, false);
  assert.equal(candidate.getNYTimeParts(close).minuteOfDay, 780);
  assert.equal(candidate.getNYTimeParts(close).date, date);
  assert.equal(candidate.checkHoliday(close).halfDay, true);
  const beforeCutoff = finalConsumers.rules.getTtpMarketTimeState(new Date(`${date}T17:49:00Z`));
  const atCutoff = finalConsumers.rules.getTtpMarketTimeState(new Date(`${date}T17:50:00Z`));
  const atClose = finalConsumers.rules.getTtpMarketTimeState(close);
  assert.equal(beforeCutoff.inLiquidationWindow, false);
  assert.equal(atCutoff.inLiquidationWindow, true);
  assert.equal(atCutoff.cutoffMinute, 770);
  assert.equal(atCutoff.entryBlockMinute, 740);
  assert.equal(atCutoff.blocksNewEntries, true);
  assert.equal(atClose.inLiquidationWindow, false);
  assert.equal(atClose.blocksNewEntries, true);
  const at1255 = new Date(`${date}T17:55:00Z`);
  const countdown = finalConsumers.router._windDownCountdown(at1255, candidate.getMarketPhase(at1255));
  assert.equal(countdown.minutesUntil, 5);
  assert.equal(countdown.boundaryMinute, 780);
  return { date, blackFridayDate: blackFriday.date, rthCloseMinute: 780,
    cutoffMinute: atCutoff.cutoffMinute, entryBlockMinute: atCutoff.entryBlockMinute,
    windDownMinutesAt1255: countdown.minutesUntil, phases: [candidate.getSession(beforeOpen),
      candidate.getSession(open), candidate.getSession(beforeClose), candidate.getSession(close)] };
});
const at1255 = new Date('2026-11-27T17:55:00Z');
console.log(JSON.stringify({ processTimezone: process.env.TZ, calendarTimezone: candidate.timezone,
  baseline2026: { blackFridayDate: baseline.getHolidays(2026).find(row => row.name === 'Black Friday').date,
    rthCloseMinute: baseline.getMarketPhase(at1255).rthCloseMinute,
    windDownMinutesAt1255: baseConsumers.router._windDownCountdown(at1255, baseline.getMarketPhase(at1255)).minutesUntil,
    inLiquidationWindowAt1255: baseConsumers.rules.getTtpMarketTimeState(at1255).inLiquidationWindow },
  candidate: checked }));
