'use strict';
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const acorn = require('acorn');
const phase = process.argv[2];
const payload = JSON.parse(fs.readFileSync(__dirname + '/' + (phase === 'before' ? 'before' : 'candidate') + '.json'));
for (const [file, body] of Object.entries(payload.files)) fs.writeFileSync(file, body);
const sourceHashes = JSON.parse(fs.readFileSync(__dirname + '/sources.json'));
Object.assign(sourceHashes, payload.hashes);
for (const [file, digest] of Object.entries(sourceHashes)) {
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'), digest, file);
}
fs.writeFileSync(__dirname + '/synthetic.env', 'ALPACA_API_KEY=fixture\nALPACA_API_SECRET=fixture\nKRAKEN_API_KEY=fixture\nKRAKEN_API_SECRET=fixture\nWEBSOCKET_AUTH_TOKEN=fixture\n');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = __dirname + '/synthetic.env';
const Config = require(process.cwd() + '/foundation/ConfigLoader');
Config.load({ role: 'bot', silent: true });
const { StrategyOrchestrator } = require(process.cwd() + '/core/StrategyOrchestrator');
const { CandleStore } = require(process.cwd() + '/core/CandleStore');
const { SymbolTradingContext } = require(process.cwd() + '/core/SymbolTradingContext');
const CandleProcessor = require(process.cwd() + '/core/CandleProcessor');
const TradingLoop = require(process.cwd() + '/core/TradingLoop');
const { TIMEFRAME_MS } = require(process.cwd() + '/core/TimeframeEngine');
const { normalizeOhlc, toTimestampMs } = require(process.cwd() + '/foundation/ohlc-normalize');
const { confirmedClosedCandleAtBoundary } = require(process.cwd() + '/core/ReplayClosedCandleBoundary');
const source = fs.readFileSync('run-empire-v2.js', 'utf8');
const tree = acorn.parse(source, { ecmaVersion: 'latest', sourceType: 'script' });
let handlerNode;
function visit(node) {
  if (!node || typeof node !== 'object') return;
  if (node.type === 'VariableDeclarator' && node.id.name === 'ohlcHandler') handlerNode = node.init;
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === 'object') visit(value);
  }
}
visit(tree);
assert.ok(handlerNode);
const now = Date.UTC(2026, 11, 9, 17);
Date.now = () => now;
const scope = { symbol: 'BTC-USD', brokerId: 'kraken', accountId: 'synthetic-closure',
  accountIdSource: 'fixture', assetClass: 'crypto', executionMode: 'paper' };
const store = new CandleStore({ maxCandles: 250, historyRequirements: () => [] });
const frames = new Map();
for (const tf of ['1m', '1h', '1d']) {
  frames.set(tf, new SymbolTradingContext(scope.symbol, store, {
    timeframe: tf, indicatorConfig: { ...Config.get('indicators.engine'), ...Config.get('internals.indicators.engine'), symbol: scope.symbol, tf },
    emaCrossoverConfigProvider: () => ({ ...Config.get('strategies.EMASMACrossover'), ...Config.get('strategyBehavior.emaCrossover') }),
    maDynamicSRConfig: Config.get('strategies.MADynamicSR'),
    maDynamicSRConfigProvider: () => Config.get('strategies.MADynamicSR'),
    volumeProfileConfigProvider: () => Config.get('strategies.VolumeProfile'),
  }));
}
const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
const captured = [];
const ctx = { config: { ...scope, dataFeed: Config.get('dataFeed'), enableBacktestMode: false },
  tradingPair: scope.symbol, candleTimeframe: '15m', _candleStore: store, candleSaveCounter: 0,
  observationTimeframes: ['1m', '1h', '1d'], evaluationTimeframes: ['1m', '1h'],
  getSymbolTimeframeContext: (symbol, tf) => { assert.equal(symbol, scope.symbol); return frames.get(tf); },
  strategyOrchestrator: orchestrator, saveCandleHistory() {},
  sessionRouter: { activeSession: 'crypto', cryptoSymbols: [scope.symbol] },
  getCandleScopeEnvelope: input => ({ ...scope, timeframe: input.timeframe }),
  syncDashboardRuntimeScope() {}, _trackRuntimeOperation: (label, callback) => callback(),
  runTradingCycle: (symbol, traceId, tf, input) => captured.push({ tf, input }),
};
ctx.candleProcessor = new CandleProcessor(ctx);
ctx.handleMarketData = input => ctx.candleProcessor.handleMarketData(input);
ctx.tradingLoop = Object.create(TradingLoop.prototype); ctx.tradingLoop.ctx = ctx;
const bindings = { Date, console, confirmedClosedCandleAtBoundary, normalizeOhlc, toTimestampMs,
  createTraceId: () => 'fixture-closure', emitTrace() {}, stateManager: { updateLastPrice: () => true } };
for (const name of ['normalizeRuntimeSymbol', 'describeSymbolContexts', 'ohlcTimestampMs', 'normalizeOhlcForProcessor']) {
  const node = tree.body.find(item => item.type === 'FunctionDeclaration' && item.id.name === name);
  bindings[name] = vm.runInNewContext('(' + source.slice(node.start, node.end) + ')', bindings);
}
const handler = vm.runInNewContext('(function(){ return (' + source.slice(handlerNode.start, handlerNode.end) + '); })', bindings).call(ctx);
function candle(tf, index) {
  const duration = TIMEFRAME_MS[tf];
  const etime = now - (89 - index) * duration;
  const close = index === 89 ? 10000 : 200 - index + Math.sin(index) * 2;
  return { ...scope, timeframe: tf, t: etime - duration, etime, o: close - 1, h: close + 2,
    l: close - 2, c: close, v: 100, historyComplete: index < 89,
    historyOrigin: 'broker_native', historyObservedAt: now - 1 };
}
for (const tf of frames.keys()) {
  for (let i = 0; i < 90; i++) ctx.candleProcessor.processNewCandle(candle(tf, i), { persist: false });
}
function event(tf, start = now) {
  const c = candle(tf, 89);
  return { ...scope, timeframe: tf, sessionRouterBrokerId: 'kraken', sessionRouterEpoch: 1,
    sourceEventTime: start, sourceEventKind: 'fixture-native', priceTimestamp: start,
    candleClosed: false, data: [start / 1000, (start + TIMEFRAME_MS[tf]) / 1000, c.o, c.h, c.l, c.c, c.c, c.v, 1] };
}
handler(event('1m'));
const beforeHourClose = captured.at(-1).input.mtf;
assert.equal(beforeHourClose.candles['1h'].length, phase === 'before' ? 90 : 89);
assert.equal(beforeHourClose.indicators['1h'].trend, phase === 'before' ? 'bullish' : 'bearish');
handler(event('1h'));
const hourClose = captured.at(-1).input.mtf;
assert.equal(hourClose.candles['1h'].length, 90);
assert.equal(hourClose.candles['1h'].at(-1).historyComplete, phase !== 'before');
assert.equal(hourClose.indicators['1h'].trend, 'bullish');
const decisionCount = captured.length;
handler(event('1d'));
assert.equal(captured.length, decisionCount, 'observation frame must not start entries');
const dayClose = orchestrator.captureDecisionMtf(scope.symbol, candle('1m', 89));
assert.equal(dayClose.candles['1d'].length, 90);
assert.equal(dayClose.candles['1d'].at(-1).historyComplete, phase !== 'before');
assert.ok(dayClose.candles['1d'].every(row => row.etime <= now));
const gapStart = now + 2 * TIMEFRAME_MS['1d'];
Date.now = () => gapStart;
const requestedBackfills = [];
ctx.candleProcessor.startBackfill = (...args) => requestedBackfills.push(args.slice(0, 2));
handler(event('1d', gapStart));
const afterGap = orchestrator.captureDecisionMtf(scope.symbol, { ...candle('1m', 89), etime: gapStart });
const lastPriorDay = afterGap.candles['1d'].find(row => row.t === now);
assert.ok(lastPriorDay);
assert.equal(lastPriorDay.historyComplete, phase !== 'before');
assert.equal(captured.length, decisionCount);
assert.equal(requestedBackfills.length, 1);
console.log('CLOSURE_RECEIPT ' + JSON.stringify({ phase, source: sourceHashes,
  beforeHourClose: { rows: beforeHourClose.candles['1h'].length, trend: beforeHourClose.indicators['1h'].trend },
  afterHourClose: { rows: hourClose.candles['1h'].length, complete: hourClose.candles['1h'].at(-1).historyComplete, trend: hourClose.indicators['1h'].trend },
  observationOnlyDay: { rows: dayClose.candles['1d'].length, complete: dayClose.candles['1d'].at(-1).historyComplete, entryCycles: captured.length },
  observationGap: { priorEnd: lastPriorDay.etime, nextStart: gapStart,
    priorComplete: lastPriorDay.historyComplete, requestedBackfills },
  scope: 'Actual native handler extracted unchanged with AST, actual processor/store/frame engines/MTF/decision capture; synthetic events, no broker calls/orders.' }));
process.exit(0);
