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
  const bot = makeBot();
  const receipt = await bot.hydrateActiveTimeframeFromRest();
  const loop = new TradingLoop(bot);
  const rsi = bot.strategyOrchestrator.registeredStrategies.find(strategy => strategy.name === 'RSI');
  assert.ok(rsi);
  const observations = [];
  const expectedDepth = expected === 'before' ? 60 : bot._candleStore.config.maxCandles;
  assert.equal(requested.length, 14);
  assert.ok(requested.every(row => row.limit === expectedDepth));
  assert.equal(receipt.hydrated.length, 14);
  assert.equal(quarantines.length, 0);
  for (const request of requested) {
    const context = bot.getSymbolTimeframeContext(request.symbol, request.timeframe);
    const captured = loop.captureDecisionInput(request.symbol, request.timeframe);
    assert.equal(context.priceHistory.length, expectedDepth);
    assert.equal(captured.priceHistory.length, expectedDepth);
    assert.equal(context.lastDecisionCandle, null);
    assert.equal(context.lastNativeData, null);
    const original = available.get(request.symbol + ':' + request.timeframe).slice(-expectedDepth);
    for (let i = 0; i < original.length; i++) for (const key of ['t', 'etime', 'o', 'h', 'l', 'c', 'v']) {
      assert.equal(captured.priceHistory[i][key], original[i][key]);
    }
    const result = rsi.evaluate({ priceHistory: captured.priceHistory, indicators: captured.indicators,
      extras: { symbol: request.symbol, timeframe: request.timeframe, mtf: captured.mtf } });
    assert.equal(Number.isFinite(captured.indicators.sma200), expected === 'after');
    assert.equal(result?.direction === 'buy', expected === 'after');
    observations.push({ symbol: request.symbol, timeframe: request.timeframe,
      requested: request.limit, received: context.priceHistory.length,
      sma200: captured.indicators.sma200 ?? null, rsiDirection: result?.direction ?? null,
      regimeMa: result?.signalData?.regimeMa ?? null,
      dispatchedEntryCandle: context.lastDecisionCandle, nativeHeartbeat: context.lastNativeData });
  }
  // A repeat hydration must replace matching native bars, never duplicate them.
  await bot.hydrateActiveTimeframeFromRest();
  for (const row of observations) assert.equal(bot._candleStore.getCandleCount(row.symbol, row.timeframe), expectedDepth);
  const sourceFiles = ['run-empire-v2.js', 'config/internals.json', 'config/settings.json',
    'core/CandleProcessor.js', 'core/CandleStore.js', 'core/SymbolTradingContext.js',
    'core/indicators/IndicatorEngine.js', 'core/TradingLoop.js', 'core/StrategyOrchestrator.js',
    'modules/RSIStrategy.js', 'foundation/ConfigLoader.js'];
  const additionalCases = [];
  if (expected === 'after') {
    // The request follows the store's actual capacity, not a new hardcoded 250.
    const otherCapacity = makeBot();
    otherCapacity._candleStore.config.maxCandles = 230;
    requested.length = 0;
    const capacityReceipt = await otherCapacity.hydrateActiveTimeframeFromRest(['TSLA']);
    assert.ok(requested.every(row => row.limit === 230));
    assert.ok(capacityReceipt.hydrated.every(row => row.candles === 230 && row.requestedCandles === 230 && row.historyComplete));
    additionalCases.push({ name: 'store_capacity_230', requests: requested.length, hydrated: capacityReceipt.hydrated });
    // A short provider response is kept honestly; no fabricated/padded bars.
    for (const [key, rows] of available) available.set(key, rows.slice(-80));
    const short = makeBot();
    const shortReceipt = await short.hydrateActiveTimeframeFromRest(['NVDA']);
    assert.ok(shortReceipt.hydrated.every(row => row.candles === 80 && row.requestedCandles === 250 && row.historyComplete === false));
    assert.equal(short.getSymbolTimeframeContext('NVDA', '1m').indicatorEngine.getSnapshot().indicators.sma200, undefined);
    additionalCases.push({ name: 'short_provider_response', hydrated: shortReceipt.hydrated,
      limitation: 'Hydration availability remains separate from strategy-specific readiness.' });
  }
  const evidence = { expected, pinnedSource, sourceHashes: Object.fromEntries(sourceFiles.map(file => [file,
    crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')])),
    receiptStatus: receipt.status, observations, additionalCases, repeatHydrationDidNotDuplicate: true,
    brokerInput: 'synthetic distinct native timeframe arrays, no local aggregation',
    executed: ['actual extracted runner hydration methods', 'actual CandleProcessor', 'actual CandleStore',
      'actual SymbolTradingContext and IndicatorEngine', 'actual TradingLoop.captureDecisionInput', 'actual RSI evaluator'],
    limits: ['No broker network, strategy competition, order, fill or live activation is exercised.',
      'Quarantine endpoint is an observed synthetic boundary; its financial behavior is not tested here.'] };
  console.log('HYDRATION_EVIDENCE_JSON ' + JSON.stringify(evidence));
  console.log('HYDRATION_BEHAVIOR_VERIFIED ' + JSON.stringify({ expected, frames: observations.length, expectedDepth }));
}
main().catch(error => { console.error(error.stack); process.exitCode = 1; });
