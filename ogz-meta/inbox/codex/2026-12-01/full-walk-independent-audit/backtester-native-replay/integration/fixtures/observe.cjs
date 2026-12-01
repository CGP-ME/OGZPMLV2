'use strict';
// Observation only: every wrapped production method still executes unchanged.
const fs = require('fs');
const path = require('path');
const output = path.join(path.dirname(process.env.BACKTEST_RUN_DESCRIPTOR_PATH), 'observed.jsonl');
const record = value => fs.appendFileSync(output, JSON.stringify(value) + '\n');
const Loop = require(path.join(process.cwd(), 'core/TradingLoop'));
const capture = Loop.prototype.captureDecisionInput;
Loop.prototype.captureDecisionInput = function (symbol, timeframe) {
  const input = capture.call(this, symbol, timeframe);
  record({ kind: 'capture', symbol, timeframe, candle: input.priceHistory.at(-1),
    mtf: Object.fromEntries(Object.entries(input.mtf.candles).map(([frame, candles]) => [frame,
      { count: candles.length, starts: candles.map(candle => candle.t), ends: candles.map(candle => candle.etime),
        symbols: [...new Set(candles.map(candle => candle.symbol))] }])) });
  return input;
};
const Executor = require(path.join(process.cwd(), 'core/OrderExecutor'));
const execute = Executor.prototype.executeTrade;
Executor.prototype.executeTrade = async function (...args) {
  const before = { kind: 'execute', action: args[0].action, exitReason: args[0].exitReason, traceId: args[0].traceId,
    tradeId: args[0].tradeId, price: args[2], symbol: args[7], timeframe: args[8],
    executionEventTimeMs: args[9]?.executionEventTimeMs,
    candleStartMs: args[9]?.marketData?.timestamp, candleEndMs: args[9]?.marketData?.etime };
  record(before);
  const result = await execute.apply(this, args);
  record({ ...before, kind: 'executeResult', success: result?.success, reason: result?.reason,
    executionScope: Object.fromEntries(['symbol', 'timeframe', 'brokerId', 'accountId', 'assetClass', 'executionMode']
      .map(key => [key, result?.[key]])) });
  return result;
};
const Risk = require(path.join(process.cwd(), 'core/RiskManager'));
const riskRecord = Risk.prototype.recordTradeResult;
Risk.prototype.recordTradeResult = function (trade) {
  record({ kind: 'riskResult', trade });
  return riskRecord.call(this, trade);
};
require(path.join(process.cwd(), 'core/TraceSpine')).subscribeTrace(payload => {
  if (payload.event.startsWith('REPLAY_') || ['STATE_MUTATION', 'ORDER_FILLED',
    'ORDER_EXECUTE_START', 'ORDER_PLAN', 'ORDER_BLOCKED', 'EVAL_RULE_CHECK', 'ORDER_EXCEPTION',
    'EXECUTE_HANDOFF', 'EXECUTE_RETURN'].includes(payload.event)) record(payload);
});
process.on('exit', () => {
  const manager = require(path.join(process.cwd(), 'core/StateManager')).getInstance();
  fs.writeFileSync(path.join(path.dirname(output), 'final-state.json'), JSON.stringify({
    balance: manager.get('balance'), realizedPnL: manager.get('realizedPnL'),
    position: manager.get('position'), activeTrades: manager.getAllTrades(),
    closedTrades: manager.get('closedTrades'), lastPrices: manager.get('lastPrices'),
    lastPriceTimes: manager.get('lastPriceTimes'),
  }, (key, value) => value instanceof Map ? Object.fromEntries(value) : value, 2));
});
