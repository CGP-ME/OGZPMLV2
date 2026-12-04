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
  bot.observationTimeframes = ['15m'];
  bot.candleTimeframe = '15m';
  const engine = bot.getSymbolTimeframeContext('TSLA', '15m').indicatorEngine;
  const latest = available.get('TSLA:15m').at(-1);
  bot.candleProcessor.processNewCandle({ ...latest, symbol: 'TSLA', timeframe: '15m', ...scope }, { persist: false });
  const counts = { applied: 0, replayed: 0, checkpoints: 0 };
  const durations = { checkpointMs: 0, indicatorMs: 0 };
  const proto = Object.getPrototypeOf(engine);
  for (const [name, key] of [['_applyCandle', 'applied'], ['_replayRetainedCandles', 'replayed'], ['_captureLatestCandleCheckpoint', 'checkpoints']]) {
    const actual = proto[name];
    proto[name] = function(...args) {
      if (this !== engine) return actual.apply(this, args);
      counts[key] += 1;
      const start = performance.now();
      const result = actual.apply(this, args);
      if (key === 'checkpoints') durations.checkpointMs += performance.now() - start;
      return result;
    };
  }
  const actualUpdate = proto.updateCandle;
  proto.updateCandle = function(...args) {
    if (this !== engine) return actualUpdate.apply(this, args);
    const start = performance.now(); const result = actualUpdate.apply(this, args);
    durations.indicatorMs += performance.now() - start; return result;
  };
  const start = performance.now();
  const receipt = await bot.hydrateActiveTimeframeFromRest(['TSLA']);
  const elapsedMs = performance.now() - start;
  assert.equal(receipt.hydrated.length, 1);
  assert.equal(bot.getSymbolTimeframeContext('TSLA','15m').priceHistory.length, 250);
  const snapshot = engine.getSnapshot();
  const evidence = { observedAt: new Date().toISOString(), source: Object.fromEntries(['run-empire-v2.js','core/CandleProcessor.js','core/indicators/IndicatorEngine.js'].map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')])),
    scenario: 'Actual hydration of one 250-bar frame after the same native latest bar arrived first; instrumentation only in this isolated fixture', counts, durations, elapsedMs,
    snapshot, snapshotSha256: crypto.createHash('sha256').update(JSON.stringify(snapshot)).digest('hex') };
  console.log('HISTORY_REPLAY_PROFILE '+JSON.stringify(evidence));
}
main().catch(error => { console.error(error.stack); process.exitCode = 1; });
