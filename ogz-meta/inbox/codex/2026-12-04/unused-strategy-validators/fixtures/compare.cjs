'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const sources = JSON.parse(fs.readFileSync(path.join(__dirname, 'sources.json')));
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
for (const [file, versions] of Object.entries(sources.versions)) {
  assert.ok([versions.before.sha256, versions.after.sha256].includes(hash(fs.readFileSync(file))), file);
  for (const version of Object.values(versions)) assert.equal(hash(version.source), version.sha256);
}
for (const [file, expected] of Object.entries(sources.dependencies)) {
  assert.equal(hash(fs.readFileSync(file)), expected, file);
}
const scratch = fs.mkdtempSync('/tmp/strategy-config-comparison-');
process.env.DOTENV_CONFIG_PATH = path.join(scratch, 'synthetic.env');
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH,
  'ALPACA_API_KEY=synthetic-offline-key\nALPACA_API_SECRET=synthetic-offline-secret\nKRAKEN_API_KEY=synthetic-offline-key\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline-token\n');
process.env.PROFILE = 'paper';
const config = require(path.join(root, 'foundation/ConfigLoader'));
config.load({ silent: true });
const clone = value => JSON.parse(JSON.stringify(value));
const changedKey = { DonchianBreakout: 'entryPeriod', EMATrendRetest: 'slopeLookbackBars',
  PropSafeEMAPullback: 'crossLookbackBars', RSI2MeanReversion: 'trendPeriod', TimeSeriesMomentum: 'lookback' };
const histories = Object.fromEntries(['rising', 'falling', 'rising_pullback', 'falling_rebound'].map(kind => [kind,
  Array.from({ length: 500 }, (_, i) => {
    const up = kind.startsWith('rising');
    let close = up ? 100 + i * 0.25 : 300 - i * 0.25;
    if (kind.endsWith('pullback') && i > 494) close -= (i - 494) * 2;
    if (kind.endsWith('rebound') && i > 494) close += (i - 494) * 2;
    return { timestamp: Date.UTC(2025, 0, 2, 16) - (499 - i) * 60000,
      open: close - 0.05, high: close + 0.1, low: close - 0.1, close, volume: 10000 };
  })]));
const observations = {};
for (const variant of ['before', 'after']) {
  const rows = [];
  for (const [file, versions] of Object.entries(sources.versions)) {
    fs.writeFileSync(file, versions[variant].source);
    delete require.cache[require.resolve(path.join(root, file))];
    const Strategy = require(path.join(root, file));
    const name = path.basename(file, '.js');
    assert.equal(typeof Strategy.validateConfig, variant === 'before' ? 'function' : 'undefined');
    const entry = clone(config.get(`strategies.${name}`));
    const exit = clone(config.get(`exitContracts.${name}`));
    for (const phase of ['initial', 'updated']) {
      for (const [scenario, candles] of Object.entries(histories)) {
        const instance = new Strategy(entry, exit);
        let input = entry;
        if (phase === 'updated') {
          input = clone(entry);
          assert.ok(Number.isFinite(input[changedKey[name]]), `${name} update input`);
          input[changedKey[name]] += 1;
        }
        const result = instance.evaluate({ priceHistory: clone(candles), indicators: {},
          extras: { symbol: 'SYNTHETIC', timeframe: '1m' } }, input, exit);
        rows.push({ name, phase, scenario, result: clone(result), state: clone(instance) });
      }
    }
  }
  observations[variant] = rows;
  console.log('STRATEGY_CONFIG_OBSERVATIONS ' + JSON.stringify({ variant, rows }));
}
assert.deepStrictEqual(observations.after, observations.before);
const summary = { sourceBase: sources.base, moduleCount: Object.keys(sources.versions).length,
  pairedEvaluations: observations.after.length,
  nonNullResults: observations.after.filter(row => row.result !== null).length,
  phases: ['initial', 'updated'], scenarios: Object.keys(histories),
  sources: Object.fromEntries(Object.entries(sources.versions).map(([file, versions]) =>
    [file, Object.fromEntries(Object.entries(versions).map(([variant, value]) => [variant, value.sha256]))])),
  dependencyHashes: sources.dependencies, equal: true, liveActivation: false };
console.log('STRATEGY_CONFIG_COMPLETE ' + JSON.stringify(summary));
