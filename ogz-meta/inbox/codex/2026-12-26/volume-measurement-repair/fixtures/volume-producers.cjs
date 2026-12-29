'use strict';
const root = process.cwd();
require(`${root}/test/helpers/require-isolation.cjs`)();
const fs = require('node:fs');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
Object.assign(process.env, {
  PROFILE: 'paper',
  WEBSOCKET_AUTH_TOKEN: 'synthetic-volume-producer',
  ALPACA_API_KEY: 'synthetic-volume-producer', ALPACA_API_SECRET: 'synthetic-volume-producer',
  KRAKEN_API_KEY: 'synthetic-volume-producer', KRAKEN_API_SECRET: 'synthetic-volume-producer',
});
// The runner's import resolves configuration. This file exists only in the
// disposable snapshot; no operator environment or credentials are mounted.
fs.writeFileSync(`${root}/.env`, [
  'WEBSOCKET_AUTH_TOKEN=synthetic-volume-producer',
  'ALPACA_API_KEY=synthetic-volume-producer', 'ALPACA_API_SECRET=synthetic-volume-producer',
  'KRAKEN_API_KEY=synthetic-volume-producer', 'KRAKEN_API_SECRET=synthetic-volume-producer',
].join('\n') + '\n');
const Bot = require(`${root}/run-empire-v2`);
const { normalizeOhlc } = require(`${root}/foundation/ohlc-normalize`);
const helper = require(`${root}/core/CandleHelper`);
const t = Date.parse('2026-12-26T00:00:00Z');
const base = { t, etime: t + 60000, o: 100, h: 102, l: 99, c: 101 };
const cases = [
  ['positive', 100], ['measured_zero', 0], ['positive_string', '100'],
  ['absent', undefined], ['explicit_null', null], ['blank', ''],
  ['malformed', 'unavailable'], ['negative', -1],
];
const observations = cases.map(([name, volume]) => {
  const short = { ...base, ...(volume === undefined ? {} : { v: volume }) };
  const long = { ...base, ...(volume === undefined ? {} : { volume }) };
  const canonical = [t, t + 60000, 100, 102, 99, 101, null, volume, null];
  const hydrate = value => Bot.prototype._normalizeHydrationCandle.call({}, value, 'TSLA', '1m', 60000);
  return { name, shortNormalizedVolume: normalizeOhlc(short)?.[7],
    longNormalizedVolume: normalizeOhlc(long)?.[7],
    arrayNormalizedVolume: normalizeOhlc(canonical)?.[7],
    shortHelperVolume: helper.v(short), longHelperVolume: helper.v(long),
    shortHydration: hydrate(short), longHydration: hydrate(long) };
});
for (const name of ['positive', 'measured_zero', 'positive_string']) {
  const observed = observations.find(row => row.name === name);
  const expected = name === 'measured_zero' ? 0 : 100;
  assert.equal(observed.shortHydration.v, expected);
  assert.equal(observed.longHydration.v, expected);
  assert.equal(observed.shortNormalizedVolume, expected);
  assert.equal(observed.longNormalizedVolume, expected);
}
const sourceManifest = Object.keys(require.cache).filter(file => file.startsWith(root + '/')
  && !file.includes('/node_modules/')).map(file => ({ path: file.slice(root.length + 1),
    sha256: crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') }));
console.log('VOLUME_PRODUCER_RECEIPT=' + JSON.stringify({ observations, sourceManifest,
  limits: ['Actual normalizer, helper and runner hydration method; runner not constructed or started.',
    'Invalid cases are observations of current code, not acceptance assertions.',
    'No broker, quarantine, recovery, live process or browser was exercised.'] }));
process.exit(0);
