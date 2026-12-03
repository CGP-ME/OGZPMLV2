'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
require(path.resolve('test/helpers/require-isolation.cjs'))();

const variant = process.argv[2];
assert(['before', 'after'].includes(variant));
const fixtureEnv = path.join(__dirname, 'synthetic-credentials.env');
fs.writeFileSync(fixtureEnv, 'ALPACA_API_KEY=isolated-synthetic-key\nALPACA_API_SECRET=isolated-synthetic-secret\nKRAKEN_API_KEY=isolated-synthetic-key\nKRAKEN_API_SECRET=isolated-synthetic-secret\nWEBSOCKET_AUTH_TOKEN=isolated-synthetic-token\n');
process.env.DOTENV_CONFIG_PATH = fixtureEnv;
process.env.PROFILE = 'paper';
const ConfigLoader = require(path.resolve('foundation/ConfigLoader'));
ConfigLoader.load({ silent: true });
const TradingLoop = require(path.resolve('core/TradingLoop'));
const state = require(path.resolve('core/StateManager')).getInstance();
const { subscribeTrace } = require(path.resolve('core/TraceSpine'));
const autopsyLogger = require(path.resolve('core/DecisionAutopsyLogger'));

const traceEvents = [];
const unsubscribe = subscribeTrace(event => traceEvents.push(event));
const cases = [];
const bootTimeframe = '15m';
const scopeFor = timeframe => ({ brokerId: 'alpaca', accountId: 'isolated-synthetic-account', accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper', timeframe });
const historyFor = timeframe => Array.from({ length: 61 }, (_, i) => {
  const duration = Number.parseInt(timeframe, 10) * 60000;
  const time = Date.UTC(2026, 0, 2, 14, 30) + i * duration;
  return { o: 99 + i / 100, h: 100 + i / 100, l: 98 + i / 100, c: 99.5 + i / 100, v: 1000, time, timestamp: time, etime: time + duration, symbol: 'COIN', timeframe };
});
function savedRecord(traceId) {
  const matches = fs.readFileSync(autopsyLogger.fileForDate(), 'utf8').trim().split('\n').map(JSON.parse).filter(row => row.traceId === traceId);
  assert.equal(matches.length, 1);
  return matches[0];
}
function oneEvent(traceId, event) {
  const matches = traceEvents.filter(row => row.traceId === traceId && row.event === event);
  assert.equal(matches.length, 1, `${traceId}: ${event}`);
  return matches[0];
}

async function analyzeCase(timeframe) {
  state.set('activeTrades', new Map());
  state.set('balance', 10000);
  state.set('position', 0);
  const priceHistory = historyFor(timeframe);
  const latest = priceHistory.at(-1);
  const marketData = { symbol: 'COIN', price: latest.c, volume: latest.v, timestamp: latest.time, etime: latest.etime };
  state.set('lastPrices', new Map([['COIN', latest.c]]));
  const traceId = `timeframe_fixture_${variant}_${timeframe}`;
  const handoffs = [];
  const orchestratorInputs = [];
  const ctx = {
    candleTimeframe: bootTimeframe,
    config: { ...scopeFor(bootTimeframe), evalTraceEnabled: true, traceEventMaxBufferedBytes: 1048576 },
    backtestMode: false, backtestFast: true, paperTrading: true,
    marketData,
    getSymbolTimeframeContext: (symbol, requestedFrame) => {
      assert.equal(symbol, 'COIN'); assert.equal(requestedFrame, timeframe);
      return { timeframe, marketData, fibonacciDetector: null };
    },
    runner: { isSessionRoutingActive: () => true, getCandleScopeEnvelope: ({ timeframe: requestedFrame }) => scopeFor(requestedFrame) },
    patternChecker: { analyzePatterns: () => [] },
    broadcastPatternAnalysis: () => {},
    regimeDetection: ConfigLoader.get('regimeDetection'),
    strategyOrchestrator: {
      evaluate: (indicators, patterns, regime, candles, extras) => {
        orchestratorInputs.push({ symbol: extras.symbol, timeframe: extras.timeframe });
        // The synthetic strategy result enters the real TradingLoop producer.
        // This fixture does not certify a strategy detector or submit an order.
        return { direction: 'buy', confidence: 100, winnerStrategy: 'FixtureStrategy',
          allResults: [{ strategyName: 'FixtureStrategy', direction: 'buy', confidence: 1,
            reason: 'synthetic input for trace scope verification', rejected: false, rejectReason: null,
            decisionAttribution: { baseConfidence: 1, publicConfidence: 1, contributors: [] } }],
          filteredResults: [], confluence: { count: 1, strategies: ['FixtureStrategy'] }, sizingMultiplier: 1 };
      },
    },
    executeTrade: async (decision, confidenceData, price, indicators, patterns, unused, orchResult, symbol, handoffTimeframe) => {
      handoffs.push({ symbol, timeframe: handoffTimeframe, action: decision.action, ledgerTimeframe: decision.ledgerData.timeframe });
      return { ...scopeFor(handoffTimeframe), success: false, reason: 'fixture_capture_only', orderAccepted: false, stateMutationSucceeded: false };
    },
  };
  const loop = new TradingLoop(ctx);
  await loop._analyze('COIN', traceId, timeframe, {
    priceHistory, marketData,
    indicators: { atr: 1, rsi: 55, macd: 0.1, macdSignal: 0.05, adx: 25, ema20: latest.c, ema50: latest.c, superTrendDirection: 'bullish' },
    structure: { supports: [], resistances: [] }, executionEventTimeMs: latest.etime,
    emaCrossoverSignal: null, maDynamicSRSignal: null, liquiditySweepSignal: null, volumeProfile: null, mtf: null,
  });
  const record = savedRecord(traceId);
  assert.equal(record.timeframe, timeframe);
  assert.equal(record.decision.action, 'BUY');
  assert.deepEqual(orchestratorInputs, [{ symbol: 'COIN', timeframe }]);
  assert.deepEqual(handoffs, [{ symbol: 'COIN', timeframe, action: 'BUY', ledgerTimeframe: timeframe }]);
  const stages = {};
  for (const event of ['ANALYSIS_START', 'STRATEGY_DECISION', 'DECISION_AUTOPSY', 'EXECUTE_HANDOFF', 'EXECUTE_RETURN']) {
    const emitted = oneEvent(traceId, event);
    const expected = variant === 'before' && ['STRATEGY_DECISION', 'DECISION_AUTOPSY'].includes(event) ? bootTimeframe : timeframe;
    assert.equal(emitted.timeframe, expected, event);
    assert.equal(emitted.fields.timeframe, expected, `${event}.fields`);
    stages[event] = { timeframe: emitted.timeframe, fieldsTimeframe: emitted.fields.timeframe, action: emitted.fields.action ?? null };
  }
  assert.equal(oneEvent(traceId, 'DECISION_AUTOPSY').fields.persisted, true);
  assert.equal(oneEvent(traceId, 'EXECUTE_RETURN').fields.success, false);
  assert.equal(state.getTradesBySymbol('COIN').length, 0);
  cases.push({ kind: 'actual_analyze', timeframe, bootTimeframe, traceId, stages, persistedTimeframe: record.timeframe, action: record.decision.action, handoffs, actualFills: 0 });

  if (timeframe === '5m') {
    const exitTraceId = `timeframe_fixture_${variant}_exit_30m`;
    loop._writeDecisionAutopsy({ traceId: exitTraceId, symbol: 'COIN', price: latest.c, priceHistory, marketData, decision: { action: 'HOLD' }, source: 'exit_only', timeframe: '30m' });
    const exitRecord = savedRecord(exitTraceId);
    const exitEvent = oneEvent(exitTraceId, 'DECISION_AUTOPSY');
    assert.equal(exitRecord.timeframe, '30m');
    assert.equal(exitEvent.timeframe, variant === 'before' ? bootTimeframe : '30m');
    cases.push({ kind: 'actual_autopsy_exit_caller', timeframe: '30m', bootTimeframe, traceId: exitTraceId, persistedTimeframe: exitRecord.timeframe, traceTimeframe: exitEvent.timeframe, actualFills: 0 });
  }
}

(async () => {
  for (const timeframe of ['1m', '5m', '15m']) await analyzeCase(timeframe);
  unsubscribe();
  const sourceSha256 = {};
  for (const file of ['core/TradingLoop.js', 'core/TraceSpine.js', 'core/DecisionAutopsyLogger.js', 'core/StateManager.js', 'core/OutputPaths.js', 'foundation/ConfigLoader.js', 'config/settings.json', 'config/internals.json', 'scripts/test-isolated.py']) {
    sourceSha256[file] = crypto.createHash('sha256').update(fs.readFileSync(path.resolve(file))).digest('hex');
  }
  const receipt = { variant, sourceSha256, fixtureSha256: crypto.createHash('sha256').update(fs.readFileSync(__filename)).digest('hex'),
    configuration: ConfigLoader.getReceipt(), cases,
    scope: 'Actual TradingLoop._analyze, _writeDecisionAutopsy, TraceSpine subscriber payloads and persisted DecisionAutopsyLogger output in helper isolation. Synthetic strategy/market/scope dependencies; execution boundary captures and rejects requests. No broker calls or fills.' };
  await new Promise(resolve => process.stdout.write('TIMEFRAME_RECEIPT=' + JSON.stringify(receipt) + '\n', resolve));
  process.exit(0);
})().catch(error => { console.error(error.stack); process.exit(1); });
