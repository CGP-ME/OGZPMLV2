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
Date.now = () => Date.parse('2026-12-04T06:00:00Z');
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
    for (const key of ['state', 'candles', 'series', '_currentCandleChunk', '_previousCandleChunk',
      '_latestCandleCheckpoint', '_currentCandleCheckpoint', '_previousCandleCheckpoint']) {
      assert.deepEqual(after[key], before[key], `${name} event ${index} field ${key}`);
    }
    assert.deepEqual(after.getSnapshot(), before.getSnapshot(), `${name} snapshot ${index}`);
  }
  observations.push({ name, events: events.length, maxCandles,
    snapshotSha256: digest(JSON.stringify(after.getSnapshot())), allIntermediateStatesEqual: true });
}
run('native_latest_then_full_history_then_revisions', [candle(299),
  ...Array.from({ length: 250 }, (_, i) => candle(50 + i)),
  candle(299, 0.3), candle(300), candle(300, -0.2), candle(150, 0.5), candle(301)]);
run('middle_hole_with_multiple_later_bars', [candle(20), candle(25),
  ...Array.from({ length: 20 }, (_, i) => candle(i)), candle(22), candle(23), candle(21), candle(24), candle(26)]);
run('chunk_boundary_and_two_chunk_retention', [candle(7),
  ...Array.from({ length: 7 }, (_, i) => candle(i)),
  ...[8,9,10,12,13,14,11,15,16,17,18,20,19,21,22,23,24,25,26].map(n => candle(n)),
  candle(26, 0.5), candle(20, -0.3), candle(27)], 8);
run('insertion_before_latest_at_exact_capacity', [candle(9),
  ...[0,1,2,3,4,5,6,7,8,10,11,12,13,14,15,16,17,18].map(n => candle(n))], 8);
const evidence = { source: Object.fromEntries(['base','candidate'].map(side => [side,
    { ref: input[side].ref, sha256: input[side].sha256 }])), observations,
  dependencyIdentity: Object.fromEntries(['foundation/ConfigLoader.js','config/settings.json','config/internals.json'].map(f=>[f,digest(fs.readFileSync(f))])),
  limits: 'Exact supplied engine blobs with the same isolated working dependencies. Synthetic candles, no broker, order, live activation or profitability claim.' };
console.log('INDICATOR_HISTORY_PARITY ' + JSON.stringify(evidence));
