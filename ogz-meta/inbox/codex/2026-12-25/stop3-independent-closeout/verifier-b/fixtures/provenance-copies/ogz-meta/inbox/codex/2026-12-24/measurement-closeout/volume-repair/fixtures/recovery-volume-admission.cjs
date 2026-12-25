'use strict';

// Current production normalization and recovery methods; synthetic broker boundary only.
const root = process.cwd();
require(`${root}/test/helpers/require-isolation.cjs`)();
Object.assign(process.env, {
  WEBSOCKET_AUTH_TOKEN: 'volume-scope-fixture-not-a-real-token',
  ALPACA_API_KEY: 'volume-scope-fixture-not-a-real-key',
  ALPACA_API_SECRET: 'volume-scope-fixture-not-a-real-secret',
  KRAKEN_API_KEY: 'volume-scope-fixture-not-a-real-key',
  KRAKEN_API_SECRET: 'volume-scope-fixture-not-a-real-secret',
});
const fs = require('fs');
const crypto = require('crypto');
const assert = require('assert/strict');
const ConfigLoader = require(`${root}/foundation/ConfigLoader`);
ConfigLoader.load({ silent: true, loadDotenv: false });
const CandleProcessor = require(`${root}/core/CandleProcessor`);
const { normalizeOhlc } = require(`${root}/foundation/ohlc-normalize`);

const sourcePaths = [
  'core/CandleProcessor.js', 'foundation/ohlc-normalize.js',
  'core/CandleHelper.js', 'core/VolumeProfile.js',
  'run-empire-v2.js', 'core/CandleStore.js',
  'core/indicators/IndicatorEngine.js', 'core/dto/IndicatorSnapshotDTO.js',
  'config/settings.json', 'config/internals.json', 'scripts/test-isolated.py',
];
const sourceManifest = sourcePaths.map(path => ({ path,
  sha256: crypto.createHash('sha256').update(fs.readFileSync(`${root}/${path}`)).digest('hex'),
}));

const intervalMs = 900000;
const start = Date.parse('2026-12-01T14:30:00Z');
const gapStart = start + intervalMs;
const gapEnd = start + 4 * intervalMs;
const range = { start, end: start + 3 * intervalMs };
const rows = Array.from({ length: 4 }, (_, index) => ({
  symbol: 'TSLA', t: start + index * intervalMs,
  etime: start + (index + 1) * intervalMs,
  o: 100 + index, h: 101 + index, l: 99 + index, c: 100 + index,
}));
const cases = [
  ['ordinary_positive_object', rows.map(row => ({ ...row, v: 100 }))],
  ['measured_zero_object', rows.map(row => ({ ...row, v: 0 }))],
  ['missing_volume_object', rows.map(row => ({ ...row }))],
  ['unavailable_volume_canonical_array', rows.map(row => [
    row.t, row.etime, row.o, row.h, row.l, row.c, null, null, null,
  ])],
];

async function main() {
  const results = [];
  for (const [name, rawCandles] of cases) {
    const calls = [];
    const processor = new CandleProcessor({
      candleTimeframe: '15m', config: { dataFeed: ConfigLoader.get('dataFeed') },
    });
    const broker = {
      getBrokerName() { return 'alpaca'; },
      async getCandles(symbol, timeframe, limit, requestedRange) {
        calls.push({ symbol, timeframe, limit, requestedRange });
        assert.deepEqual(requestedRange, range);
        return { candles: structuredClone(rawCandles), coverage: { ...range, complete: true } };
      },
    };
    const output = await processor.attemptBackfill({
      gapStart, gapEnd, broker,
      traceContext: { symbol: 'TSLA', timeframe: '15m', brokerId: 'alpaca',
        accountId: 'synthetic-volume-scope', assetClass: 'stocks', executionMode: 'paper' },
    });
    assert.equal(calls.length, 1);
    results.push({ name, firstInput: rawCandles[0],
      normalizedVolume: normalizeOhlc(rawCandles[0])[7], calls, output });
  }
  for (const result of results.slice(0, 3)) {
    assert.equal(result.output.coverage.complete, true);
    assert.equal(result.output.candles.length, 2);
  }
  assert.equal(results[0].output.candles[0][7], 100);
  assert.equal(results[1].output.candles[0][7], 0);
  assert.equal(results[2].normalizedVolume, 0);
  assert.equal(results[2].output.candles[0][7], 0);
  assert.equal(results[3].normalizedVolume, null);
  assert.equal(results[3].output.coverage.complete, false);
  assert.equal(results[3].output.coverage.reason, 'provider_candle_invalid');
  assert.equal(results[3].output.candles.length, 0);
  console.log('RECOVERY_VOLUME_ADMISSION=' + JSON.stringify({
    sourceManifest, results,
    limits: ['No production sources or methods changed.',
      'The canonical-null case is an explicit unavailable-volume input, not a repaired normalizer.',
      'The synthetic broker object supplies local fixture rows; no provider is instantiated or contacted.',
      'Only attemptBackfill runs; retry scheduling, replay, flatten/halt, PM2 and customer runtime are not exercised.'],
  }));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
