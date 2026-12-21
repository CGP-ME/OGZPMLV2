'use strict';
const assert = require('node:assert/strict');
const Config = require(process.cwd() + '/foundation/ConfigLoader');
const { CandleStore } = require(process.cwd() + '/core/CandleStore');
const CandleProcessor = require(process.cwd() + '/core/CandleProcessor');
const IndicatorEngine = require(process.cwd() + '/core/indicators/IndicatorEngine');
const { StrategyOrchestrator } = require(process.cwd() + '/core/StrategyOrchestrator');

module.exports = function createPriceProducer(scope) {
  const packets = [], frames = new Map();
  const store = new CandleStore({ maxCandles: 250 });
  const ctx = { config: { ...scope, dataFeed: Config.get('dataFeed') }, tradingPair: 'AAA',
    candleTimeframe: '5m', candleSaveCounter: 0, priceHistory: [], _candleStore: store,
    strategyOrchestrator: new StrategyOrchestrator({ mtfBaseTimeframe: '5m' }),
    getSymbolTimeframeContext(symbol, timeframe) {
      const key = symbol + '/' + timeframe;
      if (!frames.has(key)) frames.set(key, { symbol, timeframe,
        get priceHistory() { return store.getCandles(symbol, timeframe); },
        indicatorEngine: new IndicatorEngine({ ...Config.get('indicators.engine'),
          ...Config.get('internals.indicators.engine'), symbol, tf: timeframe }) });
      return frames.get(key);
    }, dashboardWsConnected: true, dashboardWs: { send: text => packets.push(JSON.parse(text)) },
    saveCandleHistory: () => assert.fail('This bounded case must not reach persistence cadence'),
  };
  const processor = new CandleProcessor(ctx);
  return function deliver() {
    const t = Math.floor(Date.now() / 300000) * 300000;
    const start = packets.length;
    processor.handleMarketData({ ...scope, symbol: 'BTC-USD', timeframe: '5m',
      sourceEventTime: Date.now(), sourceEventKind: 'synthetic-native', candleClosed: false,
      data: { t, etime: t + 300000, o: 50000, h: 50010, l: 49990, c: 50000, v: 1 } });
    const result = packets.slice(start).find(p => p.type === 'price');
    assert.ok(result, 'Real CandleProcessor must emit the price packet');
    return result;
  };
};
