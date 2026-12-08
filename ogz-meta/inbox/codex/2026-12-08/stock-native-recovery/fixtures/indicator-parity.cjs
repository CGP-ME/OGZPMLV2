'use strict';
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const input = JSON.parse(fs.readFileSync(0, 'utf8'));
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
for (const side of ['base', 'candidate']) assert.equal(digest(input[side].source), input[side].sha256);
const env = path.join(__dirname, 'synthetic.env');
fs.writeFileSync(env, 'ALPACA_API_KEY=fixture\nALPACA_API_SECRET=fixture\nKRAKEN_API_KEY=fixture\nKRAKEN_API_SECRET=fixture\nWEBSOCKET_AUTH_TOKEN=fixture\n');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = env;
const ConfigLoader = require(process.cwd() + '/foundation/ConfigLoader');
const resolved = ConfigLoader.load({ role: 'bot', silent: true });
const filename = path.join(process.cwd(), 'core/indicators/IndicatorEngine.js');
function compile(source) {
  const mod = new Module(filename, module);
  mod.filename = filename;
  mod.paths = Module._nodeModulePaths(path.dirname(filename));
  mod._compile(source, filename);
  return mod.exports;
}
const Before = compile(input.base.source), After = compile(input.candidate.source);
Date.now = () => Date.parse('2026-12-08T18:55:00Z');
function candle(n, change = 0) {
  const c = 100 + n / 8 + Math.sin(n / 3) * 2 + change;
  return { t: 1796300000000 + n * 60000, o: c + 0.2, h: c + 0.8, l: c - 0.7, c, v: 1000 + n * 2 };
}
const config = { ...ConfigLoader.get('indicators.engine'),
  ...resolved.config.internals.indicators.engine, symbol: 'TSLA', tf: '1m' };
const observations = [];
function run(name, events, maxCandles = config.maxCandles) {
  const before = new Before({ ...config, maxCandles });
  const after = new After({ ...config, maxCandles });
  for (let index = 0; index < events.length; index++) {
    const event = events[index];
    before.updateCandle(event); after.updateCandle(event);
    for (const key of Reflect.ownKeys(before)) {
      assert.deepEqual(after[key], before[key], `${name} event ${index} field ${key}`);
    }
    assert.deepEqual(after.getSnapshot(), before.getSnapshot(), `${name} snapshot ${index}`);
  }
  observations.push({ name, events: events.length, maxCandles,
    snapshotSha256: digest(JSON.stringify(after.getSnapshot())), allIntermediateStatesEqual: true });
}
run('two_native_bars_then_250_history', [candle(298), candle(299),
  ...Array.from({ length: 250 }, (_, i) => candle(50 + i)),
  candle(299, 0.3), candle(300), candle(300, -0.2), candle(150, 0.5), candle(301)]);
run('four_native_bars_and_revised_replay_prefix', [candle(60), candle(61), candle(62), candle(63),
  ...Array.from({ length: 30 }, (_, i) => candle(i)), candle(10, 0.4),
  ...Array.from({ length: 30 }, (_, i) => candle(30 + i)),
  candle(12, -0.2), candle(62, 0.3), candle(63), candle(64)]);
run('single_native_existing_fast_path', [candle(59),
  ...Array.from({ length: 60 }, (_, i) => candle(i)), candle(59, 0.3), candle(60)]);
run('mixed_order_earlier_and_later_insertions', [candle(30), candle(35),
  ...[0,3,1,2,10,7,9,4,6,5,8,31,34,32,33,36].map(n=>candle(n)),
  candle(4, 0.5), candle(30, -0.3), candle(36, 0.2), candle(37)]);
run('chunk_boundary_and_two_chunk_retention', [candle(6), candle(7),
  ...Array.from({ length: 7 }, (_, i) => candle(i)),
  ...[8,9,10,12,13,14,11,15,16,17,18,20,19,21,22,23,24,25,26].map(n => candle(n)),
  candle(26, 0.5), candle(20, -0.3), candle(27)], 8);
run('prefix_reaches_exact_capacity', [candle(6),candle(7),
  ...[0,1,2,3,4,5,8,9,10,11,12,13,14,15,16,17,18].map(n=>candle(n))],8);
const resetBefore = new Before(config), resetAfter = new After(config);
for (const row of [candle(40), candle(41), candle(0), candle(1)]) {
  resetBefore.updateCandle(row); resetAfter.updateCandle(row);
}
const resetRows = Array.from({length:50},(_,i)=>candle(i));
resetBefore.computeBatch(resetRows); resetAfter.computeBatch(resetRows);
for (const key of Reflect.ownKeys(resetBefore)) assert.deepEqual(resetAfter[key],resetBefore[key], 'batch reset '+key);
assert.equal(resetAfter._historyReplayPrefix, null);
observations.push({name:'batch_reset_clears_prefix',events:54,allIntermediateStatesEqual:false,finalCompleteStateEqual:true});
const evidence = { source: Object.fromEntries(['base','candidate'].map(side => [side,
    { ref: input[side].ref, sha256: input[side].sha256 }])), observations,
  dependencyIdentity: Object.fromEntries(['foundation/ConfigLoader.js','config/settings.json','config/internals.json'].map(f=>[f,digest(fs.readFileSync(f))])),
  limits: 'Exact supplied engine blobs with the same isolated working dependencies. Synthetic candles, no broker, order, live activation or profitability claim.' };
console.log('INDICATOR_HISTORY_PARITY ' + JSON.stringify(evidence));
