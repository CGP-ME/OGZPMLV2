'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const req = file => require(path.resolve(file));
req('test/helpers/require-isolation.cjs')();
const scratch = fs.mkdtempSync('/tmp/flat-learning-warmup-');
process.env.DOTENV_CONFIG_PATH = path.join(scratch, 'synthetic.env');
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH,
  'ALPACA_API_KEY=synthetic-offline\nALPACA_API_SECRET=synthetic-offline\nKRAKEN_API_KEY=synthetic-offline\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline\n');
process.env.PROFILE = 'paper';
const Config = req('foundation/ConfigLoader');
Config.load({ silent: true });
const IndicatorEngine = req('core/indicators/IndicatorEngine');
const Extractor = req('core/FeatureExtractor');
const engine = new IndicatorEngine({ ...Config.get('indicators.engine'),
  ...Config.getInternalsFileValue('indicators.engine'), symbol: 'RIOT', tf: '15m' });
const market = JSON.parse(fs.readFileSync('ogz-meta/inbox/codex/2026-12-10/matrix-entry-variants/fixtures/market.json'));
const warmup = Config.get('entryLogic.warmupCandles');
const period = Config.get('indicators.engine.bbPeriod');
const rows = [];
for (let i = 0; i < 30; i++) {
  engine.updateCandle(market[i]);
  if (i + 1 < warmup) continue;
  const indicators = engine.getSnapshot().indicators;
  const feature = Extractor.extract({ indicators, candles: market.slice(0, i + 1) });
  rows.push({ candles: i + 1, candleTime: new Date(market[i].t).toISOString(),
    bbPercentB: indicators.bbPercentB, available: feature.available,
    unavailableFields: feature.unavailableFields || [] });
}
const unavailable = rows.filter(row => !row.available);
assert.deepEqual(unavailable.map(row => row.candles), [15, 16, 17, 18, 19]);
assert(unavailable.every(row => row.bbPercentB === null && row.unavailableFields.join() === 'bbPosition'));
assert(rows.filter(row => row.candles >= period).every(row => row.available));
console.log('WARMUP_RESULT=' + JSON.stringify({ warmup, bollingerPeriod: period, rows,
  conclusion: 'Five initial measurements lack Bollinger history; all measured coordinates become available at candle 20. This diagnosis does not change entry readiness or invent missing indicator values.' }));
