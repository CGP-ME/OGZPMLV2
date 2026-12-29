'use strict';
const root = process.cwd();
require(`${root}/test/helpers/require-isolation.cjs`)();
Object.assign(process.env, {
  WEBSOCKET_AUTH_TOKEN: 'synthetic-volume-boundary',
  ALPACA_API_KEY: 'synthetic-volume-boundary', ALPACA_API_SECRET: 'synthetic-volume-boundary',
  KRAKEN_API_KEY: 'synthetic-volume-boundary', KRAKEN_API_SECRET: 'synthetic-volume-boundary',
});
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const ConfigLoader = require(`${root}/foundation/ConfigLoader`);
ConfigLoader.load({ silent: true, loadDotenv: false });
const VolumeProfile = require(`${root}/core/VolumeProfile`);
const config = ConfigLoader.get('strategies.VolumeProfile');
const repaired = process.argv.includes('--repaired');
const observations = [];
for (const tradedPrice of [100, 110, 120]) {
  const history = Array.from({ length: config.sessionLookback }, (_, i) => {
    const price = i === config.sessionLookback - 1 ? tradedPrice : (i % 2 === 0 ? 100 : 120);
    return { t: Date.parse('2026-12-01T00:00:00Z') + i * 60000,
      o: price, h: price, l: price, c: price, v: i === config.sessionLookback - 1 ? 50 : 0 };
  });
  const owner = new VolumeProfile(() => config);
  owner.update(history.at(-1), history);
  const profile = owner.getProfile();
  observations.push({ tradedPrice, measuredVolume: 50, profile });
  if (repaired) {
    assert.equal(profile.available, true);
    assert.equal(profile.totalVolume, 100, 'The existing flat-candle weight is 2x; all measured volume must reach its bin.');
    assert.equal(profile.bins.filter(bin => bin.volume > 0).length, 1);
    assert(Math.abs(profile.poc - tradedPrice) <= profile.binSize / 2 + 1e-9);
    assert(Number.isFinite(Number(profile.valueAreaVolumePct)));
  }
}
console.log('PROFILE_BIN_RECEIPT=' + JSON.stringify({ repaired, config, observations,
  sourceSha256: crypto.createHash('sha256').update(fs.readFileSync(`${root}/core/VolumeProfile.js`)).digest('hex'),
  limits: ['Synthetic valid candles through actual VolumeProfile only; no selection, execution or runtime claim.'] }));
