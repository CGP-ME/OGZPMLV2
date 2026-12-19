'use strict';
const pin = require('./restore-source.cjs');
const path = require('path');
const assert = require('assert/strict');
const root = process.cwd();
process.env.PROFILE = 'paper';
for (const key of ['WEBSOCKET_AUTH_TOKEN', 'ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET']) {
  process.env[key] = 'liquidity-review-synthetic-not-a-credential';
}
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
const loaded = ConfigLoader.load({ loadDotenv: false, silent: true });
const { StrategyOrchestrator } = require(path.join(root, 'core/StrategyOrchestrator'));
const TradingLoop = require(path.join(root, 'core/TradingLoop'));
const OrderExecutor = require(path.join(root, 'core/OrderExecutor'));
const state = require(path.join(root, 'core/StateManager')).getInstance();
const { subscribeTrace } = require(path.join(root, 'core/TraceSpine'));
const records = [];
const traces = [];
subscribeTrace(event => traces.push(event));
const realNow = Date.now;
let now = Date.parse('2026-12-18T14:00:00Z');
Date.now = () => now;
const emit = (name, data) => {
  const record = { name, ...data }; records.push(record);
  console.log('CASE ' + JSON.stringify(record));
};
const minute = 60000;
const day = 86400000;
const openTime = Date.parse('2026-12-18T14:30:00Z');
const candle = (time, open, high, low, close, timeframe = '1m') => ({
  t: time, etime: time + (timeframe === '1d' ? day : minute), o: open, h: high, l: low, c: close, v: 10000,
  symbol: 'TSLA', brokerId: 'alpaca', accountId: 'review-account', accountIdSource: 'broker',
  assetClass: 'stocks', executionMode: 'paper', timeframe, historyComplete: true,
});
function scenario(pattern, direction) {
  const before = Array.from({ length: 80 }, (_, i) => candle(openTime - (80 - i) * minute, 99.5, 99.8, 99.2, 99.5));
  const opening = Array.from({ length: 15 }, (_, i) => candle(openTime + i * minute, 99.5, 100.1, 98.9, 99.6));
  const exit = candle(openTime + 15 * minute, 98.7, 98.75, 98.2, 98.4);
  const signal = pattern === 'engulfing'
    ? candle(openTime + 16 * minute, 98.35, 98.85, 98.3, 98.8)
    : candle(openTime + 16 * minute, 98.6, 98.72, 98.0, 98.7);
  let rows = [...before, ...opening, exit, signal];
  if (direction === 'short') rows = rows.map(row => ({ ...row,
    o: 199 - row.o, h: 199 - row.l, l: 199 - row.h, c: 199 - row.c }));
  const daily = Array.from({ length: 60 }, (_, i) => candle(openTime - (61 - i) * day, 99.5, 100, 99, 99.5, '1d'));
  const next = direction === 'long'
    ? candle(signal.etime, 99.3, 99.5, 99.0, 99.2)
    : candle(signal.etime, 99.7, 100, 99.5, 99.8);
  return { rows, daily, next };
}
function makeOrchestrator() {
  const instance = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
  const strategy = instance.registeredStrategies.find(item => item.name === 'LiquiditySweep');
  assert(strategy, 'real LiquiditySweep registration missing');
  // Isolate one genuine registered strategy; no production implementation or
  // configured value is replaced. Competing-strategy selection is a named gap.
  instance.registeredStrategies = [strategy];
  instance.strategies = [strategy];
  instance.builtinStrategies = new Set([strategy]);
  return instance;
}
function evaluate(orch, rows, daily) {
  const latest = rows.at(-1); now = latest.etime;
  return orch.evaluate({ atr: 1, volatility: 1, rsi: 50, adx: 25 }, [], null, rows, {
    symbol: 'TSLA', timeframe: '1m', price: latest.c,
    mtf: { symbol: 'TSLA', timeframe: '1m', candleEndTime: latest.etime,
      indicators: {}, candles: { '1d': daily }, confluence: null },
  });
}
function resetState() {
  state.initializeFreshState(20000, { source: 'independent_liquidity_review' });
  state.state.brokerOrders = {};
  state.state.lastPrices = new Map(); state.state.lastPriceTimes = new Map();
}
function executor(mode = 'paper') {
  const plans = []; const journals = [];
  const ex = new OrderExecutor({ config: { ...loaded.config, brokerId: 'alpaca', accountId: 'review-account',
    accountIdSource: 'broker', assetClass: 'stocks', executionMode: mode, timeframe: '1m', enableBacktestMode: mode === 'backtest' },
    executionMode: mode, backtestMode: mode === 'backtest', paperTrading: mode === 'paper', backtestFast: true,
    orderRouter: { normalizeSymbol: value => value,
      resolveLimitPrice: ({ requestedLimitPrice }) => ({ available: true, limitPrice: requestedLimitPrice,
        limitPriceText: String(requestedLimitPrice), orderLifetime: { timeInForce: 'day', sessionPolicy: 'regular', extendedHours: false } }) },
    runner: { journalBridge: { recordEntry: trade => { journals.push(trade); return { journalRecorded: true }; },
      recordExit: () => true } }, performanceAnalyzer: { processTrade: () => {} }, logTrade: () => {},
  });
  const original = ex._buildEntryPlan.bind(ex);
  ex._buildEntryPlan = args => { const plan = original(args); plans.push(structuredClone(plan)); return plan; };
  return { ex, plans, journals };
}
async function executeWinner(orch, rows, mode = 'paper') {
  const latest = rows.at(-1); now = latest.etime;
  const { ex, plans, journals } = executor(mode);
  const loop = new TradingLoop({ config: loaded.config, regimeDetection: ConfigLoader.get('regimeDetection') });
  const decision = loop._checkRiskAndBuildDecision(orch.direction, orch, ConfigLoader.get('confidence.minStrategyConfidence'), orch.confidence / 100);
  state.updateLastPrice('TSLA', latest.c, latest.etime);
  const input = { priceHistory: rows, marketData: latest,
    executionEventTimeMs: latest.etime, executionPriceEvidence: state.getLastPriceObservation('TSLA') };
  const result = await ex.executeTrade(decision, { totalConfidence: orch.confidence }, latest.c,
    { atr: 1, volatility: 1 }, [], null, orch, 'TSLA', '1m', input);
  return { result, decision, plans, journals, trades: [...state.get('activeTrades').values()], orders: state.getBrokerOrders() };
}
async function main() {
  emit('configuration', { receipt: ConfigLoader.getReceipt(), liquidity: ConfigLoader.get('strategies.LiquiditySweep'),
    minStrategyConfidence: ConfigLoader.get('confidence.minStrategyConfidence'), slippage: ConfigLoader.get('fees.slippage') });
  for (const pattern of ['engulfing', 'hammer']) for (const direction of ['long', 'short']) {
    resetState();
    const data = scenario(pattern, direction); const orch = makeOrchestrator();
    let winner;
    for (let i = 19; i < data.rows.length; i++) winner = evaluate(orch, data.rows.slice(0, i + 1), data.daily);
    emit(`${pattern}_${direction}_selected`, { winner, signalCandle: data.rows.at(-1), nextCandleNotYetDelivered: data.next });
    assert.equal(winner.winnerStrategy, 'LiquiditySweep', 'fixture did not produce a selected LiquiditySweep signal');
    const produced = winner.allResults.find(item => item.strategyName === 'LiquiditySweep').signalData;
    assert.equal(produced.entryType, pattern === 'engulfing' ? 'limit_order' : 'next_candle_open');
    assert.equal(produced.direction, direction === 'long' ? 'buy' : 'sell');
    const execution = await executeWinner(winner, data.rows);
    emit(`${pattern}_${direction}_execution`, { requested: produced, selectedOrderType: winner.orderTypeHint ?? null,
      selectedLimit: winner.limitPrice ?? null, signalCandleEnd: data.rows.at(-1).etime,
      nextCandleNotYetDelivered: data.next, ...execution });
    assert.equal(execution.result.success, true, 'fixture executor did not complete');
    const after = evaluate(orch, [...data.rows, data.next], data.daily);
    emit(`${pattern}_${direction}_next_candle`, { after, activeTrades: state.get('activeTrades').size,
      detectorStatus: orch.symbolStrategyModules.get('LiquiditySweep').get('TSLA').get('1m').getStatus() });
  }
  console.log('REVIEW_COMPLETE ' + JSON.stringify({ head: pin.head, variant: pin.variant,
    records: records.length, traceEvents: traces.length, limits: ['synthetic candles and indicator context',
      'one genuine registered strategy retained for selection', 'journal/performance are recording collaborators', 'no runtime or broker network'] }));
}
main().then(() => { Date.now = realNow; process.exit(0); }).catch(error => {
  console.error('REVIEW_DIAGNOSTIC_FAILURE', error.stack); Date.now = realNow; process.exit(1);
});
