'use strict';

// Finite synthetic reproduction. No broker, order, real state or network access.
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const proposal = JSON.parse(fs.readFileSync(0, 'utf8'));
assert.equal(crypto.createHash('sha256').update(proposal.candidate.source).digest('hex'), proposal.candidate.sha256);
fs.writeFileSync('core/indicators/IndicatorEngine.js', proposal.candidate.source);
const envPath = path.join(__dirname, 'synthetic.env');
fs.writeFileSync(envPath, 'ALPACA_API_KEY=fixture\nALPACA_API_SECRET=fixture\nKRAKEN_API_KEY=fixture\nKRAKEN_API_SECRET=fixture\nWEBSOCKET_AUTH_TOKEN=fixture\n');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = envPath;
const ConfigLoader = require(process.cwd() + '/foundation/ConfigLoader');
ConfigLoader.load({ role: 'bot', silent: true });
const IndicatorEngine = require(process.cwd() + '/core/indicators/IndicatorEngine');
const config = { ...ConfigLoader.get('indicators.engine'),
  ...ConfigLoader.get('internals.indicators.engine'), symbol: 'FIXTURE', tf: '5m' };
const now = Date.parse('2026-12-08T18:55:00Z');
Date.now = () => now;
const rows = Array.from({ length: 250 }, (_, i) => {
  const c = 100 + Math.sin(i / 7) * 2 + i / 100;
  return { t: now - (250 - i) * 300000, o: c - 0.1, h: c + 0.3,
    l: c - 0.4, c, v: 1000 + i * 7 };
});
let measured = null;
let counts = null;
for (const [name, key] of [['_applyCandle', 'applications'],
  ['_replayRetainedCandles', 'fullReplays'], ['_captureLatestCandleCheckpoint', 'checkpoints']]) {
  const original = IndicatorEngine.prototype[name];
  IndicatorEngine.prototype[name] = function(...args) {
    if (this === measured) counts[key]++;
    return original.apply(this, args);
  };
}
async function main() {
  const expected = new IndicatorEngine(config);
  rows.forEach(row => expected.updateCandle(row));
  const expectedSnapshot = expected.getSnapshot();
  const results = [];
  for (const nativeCount of [0, 1, 2]) {
    const engine = new IndicatorEngine(config);
    if (nativeCount) rows.slice(-nativeCount).forEach(row => engine.updateCandle(row));
    measured = engine;
    counts = { applications: 0, fullReplays: 0, checkpoints: 0 };
    let callbackDelayMs;
    const begin = performance.now();
    const callback = new Promise(resolve => setImmediate(() => {
      callbackDelayMs = performance.now() - begin;
      resolve();
    }));
    rows.forEach(row => engine.updateCandle(row));
    const insertionMs = performance.now() - begin;
    await callback;
    assert.deepEqual(engine.getSnapshot(), expectedSnapshot);
    assert.deepEqual(engine.getRenderPacket({ maxPoints: 250 }), expected.getRenderPacket({ maxPoints: 250 }));
    results.push({ nativeBarsBeforeHistory: nativeCount, suppliedHistory: rows.length,
      counts: { ...counts }, insertionMs, callbackDelayMs,
      finalSnapshotAndRenderEqual: true });
    measured = null;
  }
  const files = ['core/indicators/IndicatorEngine.js', 'foundation/ConfigLoader.js',
    'config/settings.json', 'config/internals.json'];
  console.log('INDICATOR_HISTORY_RESULT ' + JSON.stringify({
    scope: 'Actual IndicatorEngine, synthetic 250-bar history after zero, one or two native bars; event-loop callback scheduled before synchronous insertion',
    source: Object.fromEntries(files.map(name => [name,
      crypto.createHash('sha256').update(fs.readFileSync(name)).digest('hex')])),
    configMaxCandles: config.maxCandles, results,
    limits: 'No broker/network/disk hydration, strategy evaluation, trade or live-process measurement.'
  }));
}
main().catch(error => { console.error(error.stack); process.exitCode = 1; });
