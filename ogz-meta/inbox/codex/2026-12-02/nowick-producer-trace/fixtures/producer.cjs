'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
require(path.resolve('test/helpers/require-isolation.cjs'))();
const input = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json')));
const modulePath = path.resolve('modules/NoWickImbalance.js');
assert.equal(crypto.createHash('sha256').update(fs.readFileSync(modulePath)).digest('hex'), input.moduleSha256);
const NoWick = require(modulePath);
const cases = [];
for (const direction of ['long', 'short']) {
  for (const count of [1, 2, 3]) {
    const strategy = new NoWick(input.strategy, () => input.strategy.confidence,
      () => input.strategy, () => input.exit);
    const candles = Array.from({ length: 20 }, (_, i) => {
      const center = 100 + i * 0.4 + Math.sin(i * Math.PI / 2) * 2;
      return { o: center - 0.1, h: center + 0.5, l: center - 0.5, c: center + 0.1 };
    });
    for (let i = 0; i < count; i += 1) {
      candles.push({ o: 109 + i, l: 109 + i, c: 110 + i, h: 110.3 + i });
    }
    candles.push({ o: 110 + count, h: 111 + count, l: 108.5, c: 110.2 + count });
    const series = candles.map((c, i) => ({
      ...(direction === 'long' ? c : { o: 220 - c.o, h: 220 - c.l, l: 220 - c.h, c: 220 - c.c }),
      v: 1000, t: Date.UTC(2025, 0, 2, 14, 30) + i * 900000,
      symbol: 'TSLA', timeframe: '15m',
    }));
    let signal;
    const emissions = [];
    for (let i = 19; i < series.length; i += 1) {
      signal = strategy.evaluate({ priceHistory: series.slice(0, i + 1), indicators: { atr: 1 },
        extras: { symbol: 'TSLA', timeframe: '15m' } });
      if (signal) emissions.push({ candleIndex: i, signal });
    }
    assert.equal(emissions.length, 1);
    assert.equal(signal.direction, direction === 'long' ? 'buy' : 'sell');
    const state = strategy.scopedState.get('TSLA:15M');
    const requests = signal.entryFanout.length ? signal.entryFanout : [signal];
    cases.push({ direction, formations: count, entryRequestCount: requests.length,
      multipliers: requests.map(x => x.sizingMultiplier ?? 'normal single-entry path'),
      pendingLevelsAfterEmission: state.pendingLevels.length,
      signal, inputCandles: series });
  }
}
console.log(JSON.stringify({ sourceHead: input.sourceHead, moduleSha256: input.moduleSha256,
  scope: 'Synthetic candles through the real NoWick producer; no executor or broker invoked; no stubbed strategy methods', cases }));
