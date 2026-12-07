'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const Module = require('module');
const req = file => require(path.resolve(file));
req('test/helpers/require-isolation.cjs')();
const identity = require('./source.json');
function verifySource() {
  for (const [file, hash] of Object.entries(identity.hashes)) {
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'), hash, file);
  }
}
verifySource();
const scratch = fs.mkdtempSync('/tmp/sms-native-frame-');
process.env.DOTENV_CONFIG_PATH = path.join(scratch, 'synthetic.env');
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH,
  'ALPACA_API_KEY=synthetic-offline-key\nALPACA_API_SECRET=synthetic-offline-secret\nKRAKEN_API_KEY=synthetic-offline-key\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline-token\n');
process.env.PROFILE = 'paper';
const Config = req('foundation/ConfigLoader');
Config.load({ silent: true });
const config = { ...Config.get('strategies.SmartMoneySweep'), vpLookbackBars: 30, vpRthOnly: false };
const After = req('modules/SmartMoneySweep');
// Compile the exact committed pre-change module with its real relative-import
// location. Both variants execute only inside this disposable isolation root.
const beforePath = path.resolve('modules/SmartMoneySweep.js');
const old = new Module(beforePath, module);
old.filename = beforePath;
old.paths = Module._nodeModulePaths(path.dirname(beforePath));
old._compile(fs.readFileSync(path.join(__dirname, 'SmartMoneySweep.before.cjs'), 'utf8'), beforePath);
const Before = old.exports;
const comparisons = [];
const cases = [];
for (const [frame, minutes] of [['1m', 1], ['5m', 5], ['15m', 15], ['30m', 30], ['1h', 60], ['4h', 240], ['1d', 1440]]) {
  for (const separation of [1, 2]) cases.push({ frame, minutes, separation });
}
cases.push({ frame: '1m', minutes: 1, separation: 'weekend' });
for (const item of cases) {
  const last = Date.parse('2026-12-07T15:30:00Z');
  const prior = item.separation === 'weekend' ? Date.parse('2026-12-04T20:59:00Z')
    : last - item.minutes * 60000 * item.separation;
  const rows = Array.from({ length: 30 }, (_, i) => {
    const start = i === 29 ? last : prior - (28 - i) * item.minutes * 60000;
    return { symbol: 'BTC-USD', timeframe: item.frame, t: start,
      etime: start + item.minutes * 60000, o: 100, h: 102, l: 98, c: 101, v: 1000 };
  });
  const calls = [];
  for (const Strategy of [Before, After]) {
    const instance = new Strategy(() => config);
    const observed = [];
    const original = instance._updateIVB;
    instance._updateIVB = function (candle, minutes) {
      observed.push(minutes);
      return original.call(this, candle, minutes);
    };
    instance.update(rows.at(-1), rows);
    assert.equal(observed.length, 1, 'actual strategy reached interval consumer');
    calls.push(observed[0]);
  }
  assert.equal(calls[1], item.minutes);
  comparisons.push({ ...item, before: calls[0], after: calls[1] });
}
const strategy = new After(() => config);
for (const invalid of [undefined, null, '', 'bogus', '0m', '1w']) assert.equal(strategy._timeframeMinutes(invalid), null);
const { spawnSync } = require('child_process');
const cliCases = [];
for (const [label, frames, flag, expected] of [
  ['unlabelled_without_declaration', [null, null], null, 1],
  ['conflicting_declaration', ['1m', '1m'], '5m', 1],
  ['mixed_frames', ['1m', '5m'], null, 1],
  ['explicit_native_declaration', [null, null], '1m', 'pine_load_refused'],
  ['native_metadata', ['1m', '1m'], null, 'pine_load_refused'],
]) {
  const file = path.join(scratch, `${label}.json`);
  fs.writeFileSync(file, JSON.stringify(frames.map((frame, index) => ({
    t: Date.parse('2026-12-07T15:30:00Z') + index * 60000,
    ...(frame ? { timeframe: frame } : {}), o: 100, h: 102, l: 98, c: 101, v: 1000,
  }))));
  const child = spawnSync(process.execPath, ['tools/strategy-parity.js', '--preset', 'smartmoney',
    '--candles', file, '--min-bar', '2', ...(flag ? ['--timeframe', flag] : [])], { encoding: 'utf8' });
  console.log(`CLI ${label}\n${child.stdout}${child.stderr}`);
  assert.equal(child.status, 1, label);
  if (expected === 1) assert(child.stderr.includes('conflicting frames are not relabeled'));
  else {
    assert(!child.stderr.includes('conflicting frames are not relabeled'));
    assert(child.stderr.includes('PINE_LOAD_REFUSED'));
    // Run the committed diagnostic too: distinguish its existing Pine blocker
    // from the new native-input declaration check.
    const sourceFile = path.join(__dirname, 'strategy-parity.before.cjs');
    const program = `const fs=require('fs'),path=require('path'),Module=require('module');
      const filename=path.resolve('tools/strategy-parity.js');
      process.argv=[process.execPath,filename,'--preset','smartmoney','--candles',${JSON.stringify(file)},'--min-bar','2'];
      const m=new Module(filename);m.filename=filename;m.paths=Module._nodeModulePaths(path.dirname(filename));
      m._compile(fs.readFileSync(${JSON.stringify(sourceFile)},'utf8'),filename);`;
    const baseline = spawnSync(process.execPath, ['-e', program], { encoding: 'utf8' });
    console.log(`CLI baseline ${label}\n${baseline.stdout}${baseline.stderr}`);
    assert.equal(baseline.status, 1);
    assert(baseline.stderr.includes('PINE_LOAD_REFUSED'));
  }
  cliCases.push({ label, status: child.status,
    outcome: expected === 1 ? 'invalid_declaration_rejected' : 'input_admitted_existing_pine_blocker_reproduced' });
}
verifySource();
console.log('SMS_NATIVE_TIMEFRAME_RESULT=' + JSON.stringify({
  status: 'verified', comparisons, cliCases, sourceFilesVerifiedBeforeAndAfter: Object.keys(identity.hashes).length,
  beforeSource: identity.head,
  limitations: ['Synthetic declared native candles; no natural signal, broker call, order or runtime activation.',
    'Explicit 30-bar all-hours profile keeps this diagnostic specific to native interval consumption.',
    'The parity command cannot complete: its unchanged Pine module returns PINE_LOAD_REFUSED before and after.',
    'Profile retention, session filtering and sweep freshness remain separate work.'],
}));
