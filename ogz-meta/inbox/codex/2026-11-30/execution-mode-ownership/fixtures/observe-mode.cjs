'use strict';

// Actual executor/router/state methods; synthetic Alpaca HTTP responses and
// disposable files only. This observes the component boundary, not full runner
// startup or a real account. Run exclusively through scripts/test-isolated.py.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
const envPath = path.join(__dirname, 'synthetic.env');
fs.writeFileSync(envPath, 'ALPACA_API_KEY=fixture\nALPACA_API_SECRET=fixture\nKRAKEN_API_KEY=fixture\nKRAKEN_API_SECRET=fixture\nWEBSOCKET_AUTH_TOKEN=fixture\n');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = envPath;

const ConfigLoader = require(root + '/foundation/ConfigLoader');
ConfigLoader.load({ role: 'bot', silent: true });
const state = require(root + '/core/StateManager').getInstance();
const ecm = require(root + '/core/ExitContractManager').getInstance();
const PolicyBuilder = require(root + '/core/PolicyBuilder');
const OrderExecutor = require(root + '/core/OrderExecutor');
const OrderRouter = require(root + '/core/OrderRouter');
const AlpacaAdapter = require(root + '/brokers/AlpacaAdapter');
const { TradeJournalBridge } = require(root + '/core/TradeJournalBridge');
const axios = require('axios');
const scope = { symbol: 'TSLA', brokerId: 'alpaca', accountId: 'synthetic-live-owner',
  accountIdSource: 'broker:fixture', assetClass: 'stocks', executionMode: 'live', timeframe: '1h' };
const calls = { submit: 0, read: 0, cancel: 0 };
let originalOrder;
axios.post = async (url, body) => {
  assert.ok(url.endsWith('/v2/orders'));
  assert.ok(state.getBrokerOrders().some(order => order.clientOrderId === body.client_order_id));
  calls.submit++;
  originalOrder = { id: 'synthetic-original-order', client_order_id: body.client_order_id,
    qty: String(body.qty), filled_qty: '0', filled_avg_price: null, symbol: body.symbol,
    side: body.side, status: 'accepted', updated_at: new Date().toISOString() };
  return { data: { ...originalOrder } };
};
axios.get = async url => {
  calls.read++;
  assert.ok(url.includes('/v2/orders'));
  return { data: { ...originalOrder } };
};
axios.delete = async () => {
  calls.cancel++;
  originalOrder.status = 'canceled';
  return { status: 204 };
};
const adapter = new AlpacaAdapter({ apiKey: 'fixture', apiSecret: 'fixture', mode: 'live' });
adapter.accountId = scope.accountId;
adapter.accountIdSource = scope.accountIdSource;
const router = new OrderRouter();
router.registerBroker(adapter, ['TSLA']);
const bridge = new TradeJournalBridge({ readState: () => state.getState(),
  readReplayHistory: () => ({ ok: true, priceHistory: [] }), readRuntimeScope: () => scope,
  send: () => {}, emitTrace: () => {}, readDashboardSocket: () => null,
}, { journalRoot: path.join(root, 'data', 'mode-observation-journals'), startingBalance: 10000,
  maxInMemoryTrades: 100, maxEquityPoints: 100, replayCandlesBefore: 3,
  replayCandlesAfter: 0, maxPendingVisibilityErrors: 20 });
const ctx = { config: { tradingMode: 'PAPER', executionMode: 'live' }, executionMode: 'live',
  paperTrading: false, backtestMode: false, backtestFast: true, orderRouter: router,
  marketData: { price: 100, timestamp: Date.now() },
  runner: { journalBridge: bridge, getSymbolTimeframeContext: () => ({ marketData: ctx.marketData, priceHistory: [] }) },
  logTrade: () => {}, notifyTrade: async () => {}, notifyTradeClose: async () => {},
  discordNotifier: { notifyTrade: () => {} }, performanceAnalyzer: { processTrade: () => {} },
};
let executor = new OrderExecutor(ctx);

async function main() {
  const exitContract = ecm.createExitContract('EMASMACrossover', { confidence: .8 }, { timeframe: '1h', volatility: .5 });
  const frozenExitPolicy = PolicyBuilder.buildForTrade({ strategyName: 'EMASMACrossover',
    exitContract, nowMs: Date.now(), volatility: .5, confidence: .8,
    marketCondition: 'trending', entryDirection: 'long' });
  const decision = { action: 'BUY', confidence: 80, decisionId: 'fixture-entry', traceId: 'fixture-trace', signalId: 'fixture-signal' };
  const context = { replayTimestamp: null, decision, symbol: scope.symbol, exitPlan: null,
    entryPlan: { ...scope, entryStrategy: 'EMASMACrossover', sizingMultiplier: 1,
      exitContract, frozenExitPolicy, orderQuantity: 10, quantityUnit: 'shares', sizeUsd: 1000, configuredBasePercent: .05 },
    positionEffect: 'open_long', traceId: decision.traceId, signalId: decision.signalId,
    price: 100, positionSize: 1000, patterns: [], indicators: { rsi: 50, trend: 'up' },
    traiDecision: null, currentEquity: 10000, currentBalance: 10000, tradeConfidence: .8,
    confidenceMultiplier: 1, orchResult: null, executionRoute: 'broker', executionVenue: 'alpaca',
    marketDataBrokerId: 'alpaca', isWebhookExecutionRoute: false, exitIntent: null, executionScope: scope };
  const entry = await executor._submitBrokerExecution(context,
    { side: 'buy', orderQuantity: 10, quantityUnit: 'shares', sizeUsd: 1000 });
  assert.equal(entry.pending, true);
  assert.equal(state.get('activeTrades').size, 0);
  const saved = state.getBrokerOrders()[0];
  const cancelCase = process.argv.includes('--cancel');
  if (cancelCase) await state.updateBrokerOrder(saved.clientOrderId, { cancelRequested: true });
  else Object.assign(originalOrder, { filled_qty: '10', filled_avg_price: '100', status: 'filled', filled_at: new Date().toISOString() });

  // Same-process reload/new executor: deliberately retains the original live
  // adapter to observe the ownership boundary. Alpaca runner startup normally
  // changes endpoints; the separately traced Kraken startup path retains its
  // real-account adapter. This fixture does not execute either startup policy.
  state.load();
  ctx.paperTrading = true;
  ctx.executionMode = 'paper';
  ctx.config.executionMode = 'paper';
  executor = new OrderExecutor(ctx);
  const callsBeforeRecovery = { ...calls };
  const recovery = await executor.reconcileBrokerOrders();
  const recovered = state.get('activeTrades').get(originalOrder.id);
  let closeResult = null;
  if (recovered) {
    ctx.marketData = { price: 110, timestamp: Date.now() };
    state.updateLastPrice(scope.symbol, 110, ctx.marketData.timestamp);
    closeResult = await executor.executeTrade({ action: 'SELL', tradeId: recovered.orderId,
      exitFraction: 1, exitReason: 'stop_loss', confidence: 100 },
    { totalConfidence: 100 }, 110, { rsi: 50, trend: 'up' }, [], null, null, scope.symbol, scope.timeframe);
  }
  const summary = { case: cancelCase ? 'saved_cancel_request' : 'filled_original_entry',
    componentObservationOnly: true, fullRunnerRestart: false, brokerPositionQueried: false,
    injectedExitDecision: Boolean(recovered),
    savedExecutionMode: saved.context.executionScope.executionMode, currentExecutionMode: ctx.executionMode,
    callsBeforeRecovery, callsAfter: calls, recovery, recoveredTradeMode: recovered?.executionMode || null,
    closeResult, localActivePositionsAfter: state.get('activeTrades').size,
    originalEntryFilledQuantityAfter: Number(originalOrder.filled_qty),
    closedRecords: state.get('closedTrades').map(trade => ({ tradeId: trade.tradeId,
      executionMode: trade.executionMode, simulated: trade.simulated, pnl: trade.pnl })),
  };
  console.log('MODE_OWNERSHIP_OBSERVATION=' + JSON.stringify(summary));
}
main().then(() => process.exit(0)).catch(error => { console.error(error.stack); process.exit(1); });
