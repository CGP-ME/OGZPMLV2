'use strict';
// Actual TradingLoop and TraceSpine methods; synthetic inputs, no broker execution.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const req = file => require(path.resolve(file));
req('test/helpers/require-isolation.cjs')();
const identity = req(process.argv[2]);
const phase = process.argv[3];
assert(['before', 'after'].includes(phase));
const digest = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const verifySource = () => {
  for (const [file, hash] of Object.entries(identity.hashes)) assert.equal(digest(file), hash, file);
};
verifySource();
const scratch = fs.mkdtempSync('/tmp/decision-trace-scope-');
process.env.DOTENV_CONFIG_PATH = path.join(scratch, 'synthetic.env');
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH,
  'ALPACA_API_KEY=synthetic-offline-key\nALPACA_API_SECRET=synthetic-offline-secret\nKRAKEN_API_KEY=synthetic-offline-key\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline-token\n');
process.env.PROFILE = 'paper';
const Config = req('foundation/ConfigLoader');
Config.load({ silent: true });
const TradingLoop = req('core/TradingLoop');
const state = req('core/StateManager').getInstance();
const autopsy = req('core/DecisionAutopsyLogger');
const { subscribeTrace } = req('core/TraceSpine');
const normalGet = Config.get.bind(Config);
let selectedFilter = 'both';
// Only the supplied direction-filter setting varies to reach both real emitters.
Config.get = key => key === 'pipeline.directionFilter' ? selectedFilter : normalGet(key);
const warmup = Config.get('entryLogic.warmupCandles');
const minimum = Config.get('confidence.minTradeConfidence');
assert(Number.isInteger(warmup) && warmup > 0 && warmup < 250);
assert(minimum > 0 && minimum <= 1);
const traces = [];
const unsubscribe = subscribeTrace(event => traces.push(event));
const cases = [];
const frames = { '1m': 60000, '5m': 300000, '15m': 900000, '30m': 1800000,
  '1h': 3600000, '4h': 14400000, '1d': 86400000 };
const modes = ['missing_price', 'warmup', 'direction_filtered', 'hold', 'low_confidence', 'entry_control'];
const scopes = [
  { symbol: 'COIN', brokerId: 'alpaca', assetClass: 'stocks' },
  { symbol: 'BTC-USD', brokerId: 'kraken', assetClass: 'crypto' },
];
function one(traceId, event) {
  const hits = traces.filter(row => row.traceId === traceId && row.event === event);
  assert.equal(hits.length, 1, `${traceId}:${event}`);
  return hits[0];
}
async function runCase(asset, timeframe, mode) {
  state.set('activeTrades', new Map());
  state.set('balance', 10000);
  state.set('position', 0);
  const { symbol } = asset;
  const scopeFor = frame => ({ ...asset, accountId: 'synthetic-account', accountIdSource: 'fixture',
    executionMode: 'paper', timeframe: frame });
  const traceId = `trace_scope_${phase}_${symbol}_${timeframe}_${mode}`;
  const length = mode === 'warmup' ? warmup - 1 : 250;
  const priceHistory = Array.from({ length }, (_, i) => {
    const time = Date.UTC(2026, 0, 2, 14, 30) + i * frames[timeframe];
    return { o: 99 + i / 100, h: 101 + i / 100, l: 98 + i / 100,
      c: 100 + i / 100, v: 1000, time, timestamp: time, etime: time + frames[timeframe], symbol, timeframe };
  });
  const latest = priceHistory.at(-1);
  const price = mode === 'missing_price' ? NaN : latest?.c || 100;
  const marketData = { symbol, price, volume: 1000,
    timestamp: latest?.time || Date.UTC(2026, 0, 2, 14, 30),
    etime: latest?.etime || Date.UTC(2026, 0, 2, 14, 31) };
  const direction = mode === 'hold' ? 'hold' : mode === 'direction_filtered' ? 'sell' : 'buy';
  const confidence = mode === 'hold' ? 0 : mode === 'low_confidence' ? minimum * 50 : 90;
  selectedFilter = mode === 'direction_filtered' ? 'long_only' : 'both';
  state.set('lastPrices', new Map([[symbol, latest?.c || 100]]));
  const framesSent = [], handoffs = [], orchestratorInputs = [];
  const ctx = {
    candleTimeframe: '15m', config: { ...scopeFor('15m'), evalTraceEnabled: true,
      traceEventMaxBufferedBytes: 1048576 },
    marketData, backtestMode: false, backtestFast: true, paperTrading: true,
    dashboardWs: { readyState: 1, bufferedAmount: 0, send: text => framesSent.push(JSON.parse(text)) },
    getSymbolTimeframeContext: (requestedSymbol, requestedFrame) => {
      assert.equal(requestedSymbol, symbol); assert.equal(requestedFrame, timeframe);
      return { timeframe, marketData, fibonacciDetector: null };
    },
    runner: { isSessionRoutingActive: () => true,
      getCandleScopeEnvelope: ({ timeframe: requestedFrame }) => scopeFor(requestedFrame) },
    patternChecker: { analyzePatterns: () => [] }, broadcastPatternAnalysis: () => {},
    regimeDetection: Config.get('regimeDetection'),
    orderExecutor: { getOccupiedEntrySymbols: () => new Set() },
    strategyOrchestrator: { evaluate: (indicators, patterns, regime, candles, extra) => {
      orchestratorInputs.push({ symbol: extra.symbol, timeframe: extra.timeframe });
      // Simulate an unrelated native-frame update after analysis has captured its frame.
      if (mode === 'hold') ctx.candleTimeframe = '4h';
      return { direction, confidence, winnerStrategy: direction === 'hold' ? null : 'FixtureStrategy',
        allResults: direction === 'hold' ? [] : [{ strategyName: 'FixtureStrategy', direction,
          confidence: confidence / 100, reason: 'synthetic scope input', rejected: false, rejectReason: null,
          decisionAttribution: { baseConfidence: confidence / 100, publicConfidence: confidence / 100, contributors: [] } }],
        filteredResults: [], confluence: { count: direction === 'hold' ? 0 : 1,
          strategies: direction === 'hold' ? [] : ['FixtureStrategy'] }, sizingMultiplier: 1 };
    } },
    executeTrade: async (decision, confidenceData, executionPrice, indicators, patterns, unused, orch, target, frame) => {
      handoffs.push({ symbol: target, timeframe: frame, action: decision.action,
        ledgerTimeframe: decision.ledgerData.timeframe, price: executionPrice });
      return { ...scopeFor(frame), success: false, reason: 'fixture_capture_only', orderAccepted: false, stateMutationSucceeded: false };
    },
  };
  const loop = new TradingLoop(ctx);
  await loop._analyze(symbol, traceId, timeframe, { priceHistory, marketData,
    indicators: { atr: 1, rsi: 55, macd: 0.1, macdSignal: 0.05, adx: 25,
      ema20: latest?.c || 100, ema50: latest?.c || 100, superTrendDirection: 'bullish' },
    structure: { supports: [], resistances: [] }, executionEventTimeMs: marketData.etime,
    emaCrossoverSignal: null, maDynamicSRSignal: null, liquiditySweepSignal: null, volumeProfile: null, mtf: null });
  const records = fs.readFileSync(autopsy.fileForDate(), 'utf8').trim().split('\n').map(JSON.parse).filter(x => x.traceId === traceId);
  assert.equal(records.length, 1);
  const saved = records[0];
  assert.equal(saved.timeframe, timeframe);
  const events = ['ANALYSIS_START', 'DECISION_AUTOPSY'];
  if (mode === 'missing_price' || mode === 'warmup') events.push('ANALYSIS_SKIP');
  else {
    events.push('STRATEGY_DECISION');
    if (mode === 'entry_control') events.push('EXECUTE_HANDOFF', 'EXECUTE_RETURN');
    else events.push('DECISION_SKIP');
  }
  const rows = events.map(event => {
    const emitted = one(traceId, event);
    const isSkip = event === 'ANALYSIS_SKIP' || event === 'DECISION_SKIP';
    const expected = phase === 'before' && isSkip ? ctx.candleTimeframe : timeframe;
    assert.equal(emitted.timeframe, expected, `${traceId}:${event}`);
    assert.equal(emitted.fields.timeframe, expected);
    assert.equal(emitted.symbol, symbol);
    const websocket = framesSent.filter(x => x.type === 'trace_event' && x.traceId === traceId && x.event === event);
    assert.equal(websocket.length, 1);
    assert.equal(websocket[0].timeframe, expected);
    assert.equal(websocket[0].fields.timeframe, expected);
    return { event, timeframe: emitted.timeframe, websocketTimeframe: websocket[0].timeframe,
      reason: emitted.fields.reason || emitted.fields.skipReason || null, action: emitted.fields.action || null };
  });
  assert.equal(one(traceId, 'DECISION_AUTOPSY').fields.persisted, true);
  assert.equal(saved.decision.action, mode === 'entry_control' ? 'BUY' : 'HOLD');
  assert.equal(handoffs.length, mode === 'entry_control' ? 1 : 0);
  if (handoffs.length) assert.deepEqual(handoffs[0], { symbol, timeframe, action: 'BUY', ledgerTimeframe: timeframe, price });
  assert.equal(state.getTradesBySymbol(symbol).length, 0);
  cases.push({ symbol, timeframe, mode, ambientTimeframe: ctx.candleTimeframe, traces: rows,
    decision: saved.decision, persistedTimeframe: saved.timeframe, skipReason: saved.skipReason,
    orchestratorInputs, handoffs, actualFills: 0 });
}
(async () => {
  for (const asset of scopes) for (const timeframe of Object.keys(frames)) for (const mode of modes) {
    await runCase(asset, timeframe, mode);
  }
  unsubscribe();
  Config.get = normalGet;
  verifySource();
  const loadedSources = Object.fromEntries(Object.keys(require.cache)
    .filter(f => f.startsWith(process.cwd() + '/') && !f.includes('/node_modules/'))
    .map(f => [path.relative(process.cwd(), f), digest(f)]));
  console.log('DECISION_TRACE_RESULT=' + JSON.stringify({ phase, head: identity.head,
    sourceFilesVerifiedBeforeAndAfter: Object.keys(identity.hashes).length, loadedSources, cases,
    limits: 'Actual analysis, early/decision skip producers, trace transport, subscriber and saved-autopsy methods. Synthetic candles/strategy/filter; execution boundary captures without placing orders. No broker, browser or full strategy acceptance.' }));
  process.exit(0);
})().catch(error => { console.error(error.stack); process.exit(1); });
