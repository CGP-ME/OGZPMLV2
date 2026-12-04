'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
require(process.cwd() + '/test/helpers/require-isolation.cjs')();

// Synthetic broker input only. Actual hydration, candle routing, stores,
// per-frame indicators and RSI evaluation execute in the disposable namespace.
const root = process.cwd();
const expected = process.argv.includes('--after') ? 'after' : 'before';
let pinnedSource = null;
if (process.argv.includes('--source-pin')) {
  const pin = JSON.parse(fs.readFileSync(0, 'utf8'));
  for (const [name, content] of Object.entries(pin.files)) {
    assert.ok(!path.isAbsolute(name) && !name.split('/').includes('..'));
    fs.mkdirSync(path.dirname(name), { recursive: true });
    fs.writeFileSync(name, content);
  }
  for (const [name, digest] of Object.entries(pin.hashes)) {
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(name)).digest('hex'), digest);
  }
  pinnedSource = { ref: pin.ref, files: Object.keys(pin.hashes).length,
    manifest: pin.hashes };
}
const env = path.join(__dirname, 'synthetic.env');
fs.writeFileSync(env, 'ALPACA_API_KEY=fixture\nALPACA_API_SECRET=fixture\nKRAKEN_API_KEY=fixture\nKRAKEN_API_SECRET=fixture\nWEBSOCKET_AUTH_TOKEN=fixture\n');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = env;
const ConfigLoader = require(root + '/foundation/ConfigLoader');
const resolvedConfig = ConfigLoader.load({ role: 'bot', silent: true });
const stateManager = require(root + '/core/StateManager').getInstance();
const CandleProcessor = require(root + '/core/CandleProcessor');
const { CandleStore } = require(root + '/core/CandleStore');
const { SymbolTradingContext } = require(root + '/core/SymbolTradingContext');
const { StrategyOrchestrator } = require(root + '/core/StrategyOrchestrator');
const TradingLoop = require(root + '/core/TradingLoop');
const { emitTrace, createTraceId } = require(root + '/core/TraceSpine');
const { toTimestampMs } = require(root + '/foundation/ohlc-normalize');
const source = fs.readFileSync('run-empire-v2.js', 'utf8');
const owner = require('acorn').parse(source, { ecmaVersion: 'latest' }).body
  .find(node => node.type === 'ClassDeclaration' && node.id.name === 'OGZPrimeV14Bot');
const methodNames = ['_normalizeHydrationCandle', '_getRestRecoveryScopeEnvelope',
  '_getBootHydrationSymbols', 'hydrateActiveTimeframeFromRest'];
const methods = owner.body.body.filter(node => methodNames.includes(node.key.name))
  .map(node => source.slice(node.start, node.end));
assert.equal(methods.length, methodNames.length);
const Runner = vm.runInNewContext('(class HydrationOwner {\n' + methods.join('\n') + '\n})', {
  Date, console, resolvedConfig, stateManager, emitTrace, createTraceId,
  ohlcTimestampMs: toTimestampMs,
  normalizeRuntimeSymbol: symbol => symbol.trim().toUpperCase(),
});
const intervals = { '1m': 60000, '5m': 300000, '15m': 900000, '30m': 1800000,
  '1h': 3600000, '4h': 14400000, '1d': 86400000 };
const frames = Object.keys(intervals);
const requested = [];
const quarantines = [];
const available = new Map();
const now = Date.parse('2026-12-03T18:00:00Z');
Date.now = () => now;
const scope = { brokerId: 'alpaca', accountId: 'fixture-history', accountIdSource: 'fixture',
  assetClass: 'stocks', executionMode: 'paper' };
for (const symbol of ['TSLA', 'NVDA']) {
  for (const timeframe of frames) {
    const end = Math.floor(now / intervals[timeframe]) * intervals[timeframe];
    const rows = Array.from({ length: 300 }, (_, index) => {
      const close = index < 290 ? 100 + index * 0.2 : 158 - (index - 289) * 0.5;
      return { t: end - (300 - index) * intervals[timeframe],
        etime: end - (299 - index) * intervals[timeframe],
        o: close + 0.1, h: close + 0.5, l: close - 0.5, c: close, v: 1000 + index };
    });
    available.set(symbol + ':' + timeframe, rows);
  }
}
const broker = {
  getBrokerName: () => 'alpaca',
  async getCandles(symbol, timeframe, limit, range, options) {
    requested.push({ symbol, timeframe, limit, range, signalPassed: Boolean(options && 'signal' in options) });
    return available.get(symbol + ':' + timeframe).slice(-limit);
  },
};
function makeBot() {
  const store = new CandleStore(resolvedConfig.config.internals.candleStore);
  const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
  const contexts = new Map();
  const bot = Object.assign(new Runner(), {
    config: { ...resolvedConfig.config },
    sessionRouter: { activeBroker: broker, activeSession: 'stocks', activeCallbackEpoch: 1,
      transitionInProgress: false, stockSymbols: ['TSLA', 'NVDA'] },
    tradingPair: 'TSLA', candleTimeframe: resolvedConfig.config.execution.candleTimeframe,
    observationTimeframes: frames, priceHistory: [], _candleStore: store,
    symbolContexts: new Map(), strategyOrchestrator: orchestrator,
    candleAggregator: { getIntervalMs: frame => intervals[frame] },
    getCandleScopeEnvelope: ({ timeframe }) => ({ ...scope, timeframe, sessionRouterEpoch: 1 }),
    getSymbolTimeframeContext: (symbol, frame) => contexts.get(symbol + ':' + frame),
    async _quarantineCandleDataSymbol(symbol, timeframe, reason) {
      const record = { symbol, timeframe, reason }; quarantines.push(record); return record;
    },
  });
  for (const symbol of ['TSLA', 'NVDA']) for (const timeframe of frames) {
    const context = new SymbolTradingContext(symbol, store, {
      timeframe,
      indicatorConfig: { ...ConfigLoader.get('indicators.engine'),
        ...resolvedConfig.config.internals.indicators.engine, tf: timeframe },
      emaCrossoverConfigProvider: () => ({ ...ConfigLoader.get('strategies.EMASMACrossover'),
        ...ConfigLoader.get('strategyBehavior.emaCrossover') }),
      maDynamicSRConfig: ConfigLoader.get('strategies.MADynamicSR'),
      maDynamicSRConfigProvider: () => ConfigLoader.get('strategies.MADynamicSR'),
      volumeProfileConfigProvider: () => ConfigLoader.get('strategies.VolumeProfile'),
    });
    contexts.set(symbol + ':' + timeframe, context);
    if (timeframe === bot.candleTimeframe) bot.symbolContexts.set(symbol, context);
  }
  bot.candleProcessor = new CandleProcessor(bot);
  return bot;
}


async function main() {
  const results = [];
  for (const depth of [60, 250]) {
    const bot = makeBot();
    bot.candleTimeframe = '15m';
    const timeframe = '15m';
    const rows = available.get('TSLA:' + timeframe).slice(-depth);
    for (const candle of rows) bot.candleProcessor.processNewCandle({ ...candle,
      ...scope, symbol: 'TSLA', timeframe }, { persist: false });
    const sent = [];
    bot.dashboardWsConnected = true;
    bot.dashboardWs = { readyState: 1, bufferedAmount: 0, send(text) {
      const message = JSON.parse(text);
      const consumedFields = structuredClone(message);
      delete consumedFields.overlays;
      if (consumedFields.data) delete consumedFields.data.overlays;
      sent.push({ type: message.type, bytes: Buffer.byteLength(text),
        consumedFieldsSha256: crypto.createHash('sha256').update(JSON.stringify(consumedFields)).digest('hex'),
        ...(message.type === 'price' ? {
          fieldBytes: Object.fromEntries(Object.entries(message).map(([k,v])=>[k,Buffer.byteLength(JSON.stringify(v))])),
          historyCount: message.candles.length,
          renderCandleCount: message.overlays ? message.overlays.candles.length : null,
          hasTopLevelOverlays: Object.hasOwn(message, 'overlays'),
          hasNestedOverlays: Object.hasOwn(message.data, 'overlays'),
          duplicateNestedOverlays: Object.hasOwn(message, 'overlays')
            && JSON.stringify(message.overlays) === JSON.stringify(message.data.overlays),
          duplicateNestedCandles: JSON.stringify(message.candles) === JSON.stringify(message.data.candles),
        } : {}) });
    } };
    bot.broadcastEdgeAnalytics = () => {};
    const latest = rows.at(-1);
    const started = performance.now();
    for (let index = 0; index < 10; index += 1) {
      const close = latest.c + 0.001 * index;
      const candle = { ...latest, c: close, v: latest.v + index };
      const result = bot.candleProcessor.handleMarketData({ ...scope, symbol: 'TSLA',
        timeframe, sessionRouterEpoch: 1, sourceEventTime: now,
        sourceEventKind: 'synthetic_native_revision',
        data: [candle.t, candle.etime, candle.o, candle.h, candle.l, candle.c, candle.c, candle.v, 1] },
        { traceId: 'fixture_dashboard_' + depth + '_' + index });
      assert.ok(result && result.candle.c === close);
    }
    const elapsedMs = performance.now() - started;
    const prices = sent.filter(row => row.type === 'price');
    assert.equal(prices.length, 10, 'Actual native update must publish its price payload');
    results.push({ depth, nativeUpdates: 10, elapsedMs, messages: sent.length,
      totalBytes: sent.reduce((n,row)=>n+row.bytes,0),
      priceBytes: prices.reduce((n,row)=>n+row.bytes,0), firstPrice: prices[0],
      priceConsumedFieldsHashes: prices.map(row=>row.consumedFieldsSha256),
      types: Object.fromEntries([...new Set(sent.map(r=>r.type))].map(type=>[type,sent.filter(r=>r.type===type).length])) });
  }
  console.log('DASHBOARD_PAYLOAD_MEASUREMENT '+JSON.stringify({
    source: Object.fromEntries(['core/CandleProcessor.js','core/indicators/IndicatorEngine.js','core/StateManager.js','config/settings.json','config/internals.json'].map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')])),
    results,
    limits: 'Actual CandleProcessor.handleMarketData and indicator rendering with synthetic history and a recording-only socket. Broker, network throughput, actual backlog ownership and browser rendering are not established.'
  }));
}
main().catch(error=>{console.error(error.stack);process.exitCode=1;});
