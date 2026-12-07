'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const assert = require('assert/strict'), crypto = require('crypto');
const req = file => require(path.resolve(file));
req('test/helpers/require-isolation.cjs')();
const identity = require('./source.json');
function verify() { for (const [file, hash] of Object.entries(identity.hashes))
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'), hash, file); }
verify();
const scratch = fs.mkdtempSync('/tmp/sms-sweep-identity-');
process.env.DOTENV_CONFIG_PATH = path.join(scratch, 'synthetic.env');
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH, 'ALPACA_API_KEY=synthetic\nALPACA_API_SECRET=synthetic\nKRAKEN_API_KEY=synthetic\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic\n');
process.env.PROFILE = 'paper';
const Config = req('foundation/ConfigLoader'); Config.load({ silent: true });
const config = { ...Config.get('strategies.SmartMoneySweep'), vpLookbackBars: 50, vpRthOnly: false };
const After = req('modules/SmartMoneySweep');
const filename = path.resolve('modules/SmartMoneySweep.js');
const old = new Module(filename, module); old.filename = filename; old.paths = Module._nodeModulePaths(path.dirname(filename));
old._compile(fs.readFileSync(path.join(__dirname, 'SmartMoneySweep.before.cjs'), 'utf8'), filename);
const Before = old.exports;
const start = Date.parse('2026-12-07T16:00:00Z');
function row(time, neutral = false) { return { symbol: 'BTC-USD', timeframe: '1m', t: time, etime: time + 60000,
  ...(neutral ? { o: 101.2, h: 101.4, l: 101.1, c: 101.25, v: 1 } : { o: 100, h: 102, l: 98, c: 101, v: 1000 }) }; }
function run(Strategy, sequence, initialNeutral) {
  const strategy = new Strategy(() => config);
  let sweeps;
  const detect = strategy._detectSweeps;
  strategy._detectSweeps = function (...args) { sweeps = detect.apply(this, args); return sweeps; };
  let history = Array.from({ length: 250 }, (_, i) => row(start - (249 - i) * 60000));
  if (initialNeutral) history[249] = row(start, true);
  const results = [];
  for (const [offset, neutral] of sequence) {
    if (offset > 0) history = [...history, row(start + offset * 60000, neutral)].slice(-250);
    const candle = history.at(-1);
    const signal = strategy.update(candle, history);
    const side = signal?.direction === 'buy' ? 'long' : signal?.direction === 'sell' ? 'short' : null;
    const sweepOffset = side ? Number(Object.entries(sweeps).find(([, sweep]) => sweep[side])[0]) : null;
    results.push({ candle: candle.t, historyLength: history.length, direction: signal?.direction ?? null,
      sweepTime: side ? history.at(-1 - sweepOffset).t : null,
      confidence: signal?.confidence ?? null, levels: signal?.overrideLevels ?? null });
  }
  return results;
}
const cases = [
  { name: 'different_native_sweeps_same_rolling_index', sequence: [[0, false], [1, false], [2, false]] },
  { name: 'same_native_sweep_changes_offset', initialNeutral: true, sequence: [[0, false], [1, true], [2, true]] },
  { name: 'same_candle_repeated', sequence: [[0, false], [0, false], [0, false], [0, false]] },
];
const results = cases.map(item => ({ name: item.name, before: run(Before, item.sequence, item.initialNeutral), after: run(After, item.sequence, item.initialNeutral) }));
console.log('SMS_SWEEP_IDENTITY_OBSERVED=' + JSON.stringify(results));
assert.deepEqual(results[0].before.map(x => x.direction), ['buy', 'sell', null]);
assert.deepEqual(results[0].after.map(x => x.direction), ['buy', 'buy', 'buy']);
for (const item of results) {
  const emitted = item.after.filter(row => row.direction).map(row => `${row.direction}:${row.sweepTime}`);
  assert.equal(new Set(emitted).size, emitted.length, item.name);
}
const priorEmissions = results[1].before.filter(row => row.direction).map(row => `${row.direction}:${row.sweepTime}`);
assert(new Set(priorEmissions).size < priorEmissions.length, 'old moving-offset path repeated a native sweep');
assert.deepEqual(results[2].after.map(x => x.direction), ['buy', 'sell', null, null]);
for (const item of results) assert.deepEqual(item.before[0], item.after[0]);
verify();
console.log('SMS_SWEEP_IDENTITY_RESULT=' + JSON.stringify({ status: 'verified', results,
  sourceFilesVerifiedBeforeAndAfter: Object.keys(identity.hashes).length,
  limitations: ['Actual strategy calculations on synthetic candles; no broker execution or natural trading.',
    'This does not repair profile retention, cash-clock timing or reconstruct consumed sweeps across process restart.'] }));
