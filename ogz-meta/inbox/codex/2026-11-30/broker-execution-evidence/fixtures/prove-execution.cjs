'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
if (process.argv.includes('--candidate')) {
  const overlay = JSON.parse(fs.readFileSync(path.join(__dirname, 'candidate-overlay.json'), 'utf8'));
  for (const file of overlay) {
    const bytes = fs.readFileSync(file.fixture);
    assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'), file.sha256);
    fs.copyFileSync(file.fixture, file.target);
  }
}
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
const TradeJournal = require(root + '/core/TradeJournal');
const { positionEffectFromAction } = require(root + '/core/PositionEffect');
const axios = require('axios');
const scope = { symbol: 'TSLA', brokerId: 'alpaca', accountId: 'synthetic-execution',
  accountIdSource: 'broker:fixture', assetClass: 'stocks', executionMode: 'paper', timeframe: '1h' };
let sends = 0, loseReply = false, readFailure = false, rejectNext = false;
const orders = new Map();
axios.post = async (url, body) => {
  assert.ok(url.endsWith('/v2/orders'));
  assert.ok(state.getBrokerOrders().some(order => order.clientOrderId === body.client_order_id), 'identity must be saved before dispatch');
  sends++;
  if (rejectNext) { rejectNext = false; const e = new Error('synthetic rejected order'); e.response = { status: 422, data: { message: 'synthetic quantity rejected' } }; throw e; }
  const order = { id: `fixture-order-${sends}`, client_order_id: body.client_order_id,
    qty: String(body.qty), filled_qty: '0', filled_avg_price: null, symbol: body.symbol,
    side: body.side, status: 'accepted', updated_at: new Date().toISOString() };
  orders.set(order.id, order);
  if (loseReply) { loseReply = false; const e = new Error('synthetic lost response'); e.request = {}; throw e; }
  return { data: { ...order } };
};
axios.get = async (url, options) => {
  if (readFailure) throw new Error('synthetic broker read unavailable');
  const order = url.endsWith('/v2/orders:by_client_order_id')
    ? [...orders.values()].find(o => o.client_order_id === options.params.client_order_id)
    : orders.get(decodeURIComponent(url.split('/').pop()));
  assert.ok(order, `Unknown synthetic order ${url}`);
  return { data: { ...order } };
};
axios.delete = async url => { const o = orders.get(url.split('/').pop()); o.status = 'canceled'; return { status: 204 }; };
const adapter = new AlpacaAdapter({ apiKey: 'fixture', apiSecret: 'fixture', mode: 'paper' });
adapter.accountId = scope.accountId; adapter.accountIdSource = scope.accountIdSource;
const router = new OrderRouter(); router.registerBroker(adapter, ['TSLA']);
const bridge = new TradeJournalBridge({ readState: () => state.getState(),
  readReplayHistory: () => ({ ok: true, priceHistory: [] }),
  readRuntimeScope: () => scope, send: () => {}, emitTrace: () => {},
  readDashboardSocket: () => null,
}, { journalRoot: path.join(root, 'data', 'execution-proof-journals'), startingBalance: 10000,
  maxInMemoryTrades: 100, maxEquityPoints: 100, replayCandlesBefore: 3, replayCandlesAfter: 0,
  maxPendingVisibilityErrors: 20 });
const ctx = { config: { tradingMode: 'PAPER' }, paperTrading: false, backtestMode: false,
  orderRouter: router, runner: { journalBridge: bridge },
  logTrade: () => {}, notifyTrade: async () => {}, notifyTradeClose: async () => {},
  discordNotifier: { notifyTrade: () => {} },
  performanceAnalyzer: { processTrade: () => {} }, safetyNet: { updateTradeResult: () => {} },
};
let executor = new OrderExecutor(ctx);
async function reconcile() {
  const results = await executor.reconcileBrokerOrders();
  for (const result of results) assert.notEqual(result.reason, 'broker_execution_processing_failed', JSON.stringify(result));
  return results;
}
function context(action, quantity = 10) {
  const exitContract = ecm.createExitContract('EMASMACrossover', { confidence: 0.8 }, { timeframe: '1h', volatility: 0.5 });
  const frozenExitPolicy = PolicyBuilder.buildForTrade({ strategyName: 'EMASMACrossover',
    configuration: ConfigLoader.getReceipt(), exitContract, nowMs: Date.now(), volatility: 0.5,
    confidence: 0.8, marketCondition: 'trending', entryDirection: action === 'SELL_SHORT' ? 'short' : 'long' });
  const decision = { action, confidence: 80, decisionId: `fixture-${action}-${sends}`, traceId: 'fixture-trace', signalId: 'fixture-signal' };
  return { replayTimestamp: null, decision, symbol: 'TSLA', exitPlan: null,
    entryPlan: { ...scope, entryStrategy: 'EMASMACrossover', sizingMultiplier: 1,
      exitContract, frozenExitPolicy, orderQuantity: quantity, quantityUnit: 'shares', sizeUsd: quantity * 100,
      configuredBasePercent: 0.05 },
    positionEffect: positionEffectFromAction(action), traceId: decision.traceId, signalId: decision.signalId,
    price: 100, positionSize: quantity * 100, patterns: [], indicators: { rsi: 50, trend: 'up' },
    traiDecision: null, currentEquity: 10000, currentBalance: 10000, tradeConfidence: 0.8,
    confidenceMultiplier: 1, orchResult: null, executionRoute: 'broker', executionVenue: 'alpaca',
    marketDataBrokerId: 'alpaca', isWebhookExecutionRoute: false, exitIntent: null, executionScope: scope };
}
function plan(side, quantity) { return { side, orderQuantity: quantity, quantityUnit: 'shares', sizeUsd: quantity * 100 }; }
function fill(order, quantity, price, status) { Object.assign(order, { filled_qty: String(quantity), filled_avg_price: String(price), status,
  updated_at: new Date().toISOString(), ...(status === 'filled' ? { filled_at: new Date().toISOString() } : {}) }); }
function expectedFee(quantity, notional, side) {
  if (ConfigLoader.get('fees.model') === 'percent') return notional * ConfigLoader.get(side === 'entry' ? 'fees.makerFee' : 'fees.takerFee');
  return Math.max(quantity * ConfigLoader.get('fees.perShare'), ConfigLoader.get('fees.minOrderFee'));
}
async function main() {
  assert.equal(state.get('activeTrades').size, 0);
  const entry = await executor._submitBrokerExecution(context('BUY'), plan('buy', 10));
  assert.equal(entry.pending, true); assert.equal(sends, 1); assert.equal(state.get('activeTrades').size, 0);
  assert.equal(state.getBrokerOrders().length, 1);
  assert.equal(state.getAvailableCapital(100), 9000, 'unfilled entry reserves its planned capital');
  const duplicate = await executor.executeTrade({ action: 'BUY', confidence: 80 }, {}, 100,
    { rsi: 50, trend: 'up' }, [], null, null, 'TSLA', '1h');
  assert.equal(duplicate.reason, 'broker_order_reconciliation_in_progress'); assert.equal(sends, 1);
  const o = orders.get(entry.orderId);
  assert.ok(o.client_order_id); assert.equal(state.getBrokerOrders()[0].clientOrderId, o.client_order_id);
  fill(o, 4, 101, 'partially_filled');
  await reconcile();
  let trade = state.get('activeTrades').get(o.id);
  assert.ok(trade, 'first confirmed fill opens the position');
  assert.equal(trade.entryOrderQuantity, 4); assert.equal(trade.entryPrice, 101); assert.equal(trade.sizeUsd, 404);
  const firstFee = trade.entryFee;
  assert.equal(firstFee, expectedFee(4, 404, 'entry'));
  const policyHash = trade.frozenExitPolicy.policyHash;
  const firstCount = state.get('tradeCount');
  await reconcile();
  assert.equal(state.get('tradeCount'), firstCount); assert.equal(state.get('activeTrades').get(o.id).entryFee, firstFee);
  state.load(); executor = new OrderExecutor(ctx);
  fill(o, 10, 102, 'filled');
  const bundle = [...bridge._journalBundles.values()][0];
  if (!process.argv.includes('--skip-incremental-failure')) {
    const originalAppend = fs.appendFileSync;
    fs.appendFileSync = function(filename, ...args) {
      if (filename === bundle.journal.paths.ledger) {
        const error = new Error('synthetic incremental journal append failure'); error.code = 'EIO'; throw error;
      }
      return originalAppend.call(this, filename, ...args);
    };
    try { await reconcile(); } finally { fs.appendFileSync = originalAppend; }
    assert.equal(state.get('activeTrades').get(o.id).entryOrderQuantity, 10);
    assert.equal(bundle.journal.openTrades.get(o.id).size, 404);
    const outstanding = state.getBrokerOrders().find(order => order.orderId === o.id);
    assert.equal(outstanding?.receipts.length, 1, 'failed incremental append must retain the durable fill receipt');
    assert.equal(outstanding.settled, true, 'recording failure must not retain a trading reservation');
    state.load(); executor = new OrderExecutor(ctx);
  }
  await reconcile();
  trade = state.get('activeTrades').get(o.id);
  assert.equal(trade.remainingOrderQuantity, 10); assert.equal(trade.entryOrderQuantity, 10);
  assert.equal(trade.entryPrice, 102); assert.equal(trade.sizeUsd, 1020);
  assert.equal(trade.entryFee, expectedFee(10, 1020, 'entry'));
  const entryFeeTotal = trade.entryFee;
  assert.equal(trade.frozenExitPolicy.policyHash, policyHash); assert.equal(state.get('tradeCount'), firstCount);
  assert.equal(state.getBrokerOrders().filter(x => !x.settled).length, 0); assert.equal(sends, 1);
  assert.equal(bundle.journal.openTrades.get(o.id).entryPrice, 102);
  assert.equal(bundle.journal.openTrades.get(o.id).size, 1020);
  const ledger = fs.readFileSync(bundle.journal.paths.ledger, 'utf8').trim().split('\n').map(JSON.parse);
  assert.deepEqual(ledger.map(x => x.event), ['ENTRY', 'ENTRY_FILL']);
  const restoredJournal = new TradeJournal({ scope, dataDir: bundle.journal.paths.dir,
    startingBalance: 10000, maxInMemoryTrades: 100, maxEquityPoints: 100 });
  assert.equal(restoredJournal.openTrades.get(o.id).size, 1020);
  const exitContext = context('SELL');
  exitContext.entryPlan = null;
  exitContext.decision.tradeId = o.id;
  exitContext.decision.exitReason = 'fixture_exit';
  exitContext.exitPlan = executor._buildExitPlan({ decision: exitContext.decision, symbol: 'TSLA', price: 105 });
  const reserve = await state.reserveExitSlot(o.id, 'fixture-exit-intent', { submittedAtMs: Date.now(),
    sourceEventId: exitContext.decision.decisionId, exitFraction: 1, expectedRemainingQuantity: 0, targetQuantity: 10 });
  assert.equal(reserve.reserved, true, JSON.stringify(reserve));
  exitContext.exitIntent = reserve.pendingExitIntent;
  const exit = await executor._submitBrokerExecution(exitContext, plan('sell', 10));
  assert.equal(exit.pending, true); assert.equal(state.get('activeTrades').get(o.id).remainingOrderQuantity, 10);
  const sell = orders.get(exit.orderId);
  fill(sell, 4, 110, 'partially_filled');
  await reconcile();
  assert.equal(state.get('activeTrades').get(o.id).remainingOrderQuantity, 6);
  const partialNet = 32 - entryFeeTotal - expectedFee(4, 440, 'exit');
  assert.equal(state.get('realizedPnL'), partialNet);
  await reconcile(); assert.equal(state.get('realizedPnL'), partialNet);
  state.load(); executor = new OrderExecutor(ctx);
  fill(sell, 10, 112, 'filled');
  await reconcile();
  const longNet = 100 - entryFeeTotal - expectedFee(10, 1120, 'exit');
  assert.equal(state.get('activeTrades').size, 0); assert.equal(state.get('realizedPnL'), longNet);
  assert.equal(sends, 2);
  const exitRows = bundle.journal.readClosedTrades().filter(row => row.orderId === o.id);
  assert.equal(exitRows.length, 2); assert.equal(exitRows.reduce((n,row) => n + row.grossPnl, 0), 100);
  assert.equal(exitRows.reduce((n,row) => n + row.exitFees, 0), expectedFee(10, 1120, 'exit'));
  loseReply = true;
  const lost = await executor._submitBrokerExecution(context('BUY'), plan('buy', 10));
  assert.equal(lost.pending, true); assert.equal(sends, 3); assert.equal(state.get('activeTrades').size, 0);
  const lostOrder = orders.get(lost.orderId);
  lostOrder.status = 'canceled';
  await reconcile(); assert.equal(state.getBrokerOrders().filter(x => !x.settled).length, 0);
  assert.equal(sends, 3); assert.equal(state.get('activeTrades').size, 0);
  rejectNext = true;
  const rejected = await executor._submitBrokerExecution(context('BUY'), plan('buy', 10));
  assert.equal(rejected.orderAccepted, false); assert.equal(sends, 4);
  assert.equal(state.getBrokerOrders().filter(x => !x.settled).length, 0);
  const pending = await executor._submitBrokerExecution(context('SELL_SHORT'), plan('sell', 10));
  const shortOrder = orders.get(pending.orderId);
  const pendingSaved = state.getBrokerOrders().find(x => x.orderId === pending.orderId);
  adapter.accountId = 'different-synthetic-account';
  const wrongAccount = await reconcile();
  assert.equal(wrongAccount[0].reason, 'broker_order_scope_mismatch');
  assert.equal(state.get('activeTrades').size, 0);
  adapter.accountId = scope.accountId;
  readFailure = true;
  const unavailable = await reconcile();
  assert.equal(unavailable[0].pending, true); assert.equal(state.get('activeTrades').size, 0);
  readFailure = false;
  const originalSymbol = shortOrder.symbol;
  shortOrder.symbol = 'NVDA';
  const mismatch = await reconcile();
  assert.equal(mismatch[0].reason, 'broker_execution_identity_mismatch');
  shortOrder.symbol = originalSymbol;
  fill(shortOrder, 3, 103, 'partially_filled');
  await reconcile();
  const shortTrade = state.get('activeTrades').get(shortOrder.id);
  assert.equal(shortTrade.direction, 'short'); assert.equal(shortTrade.remainingOrderQuantity, 3);
  const originalGet = axios.get;
  let releaseRead, announceRead, held = false;
  const inFlightRead = new Promise(resolve => { releaseRead = resolve; });
  const readStarted = new Promise(resolve => { announceRead = resolve; });
  axios.get = async (url, options) => {
    if (url.endsWith('/' + shortOrder.id) && !held) {
      held = true; announceRead(); await inFlightRead;
    }
    return originalGet(url, options);
  };
  const ordinaryReconciliation = reconcile();
  await readStarted;
  const exitWhileReading = await executor.executeTrade({ action: 'COVER', confidence: 80,
    tradeId: shortOrder.id, exitReason: 'protective_exit_during_read' }, {}, 100,
  { rsi: 50, trend: 'up' }, [], null, null, 'TSLA', '1h');
  assert.equal(exitWhileReading.reason, 'broker_order_reconciliation_in_progress');
  assert.equal(state.getBrokerOrders().find(order => order.orderId === shortOrder.id).cancelRequested,
    true, 'exit cancellation must persist while the original order read is busy');
  releaseRead(); await ordinaryReconciliation; axios.get = originalGet;
  assert.equal(shortOrder.status, 'canceled');
  assert.equal(state.getBrokerOrders().filter(x => !x.settled).length, 0);
  assert.equal(state.get('activeTrades').get(shortOrder.id).remainingOrderQuantity, 3);
  const coverContext = context('COVER', 3); coverContext.entryPlan = null;
  coverContext.decision.tradeId = shortOrder.id; coverContext.decision.exitReason = 'fixture_cover';
  coverContext.exitPlan = executor._buildExitPlan({ decision: coverContext.decision, symbol: 'TSLA', price: 100 });
  const coverReserve = await state.reserveExitSlot(shortOrder.id, 'fixture-cover-intent', { submittedAtMs: Date.now(),
    sourceEventId: coverContext.decision.decisionId, exitFraction: 1, expectedRemainingQuantity: 0, targetQuantity: 3 });
  assert.equal(coverReserve.reserved, true); coverContext.exitIntent = coverReserve.pendingExitIntent;
  const cover = await executor._submitBrokerExecution(coverContext, plan('buy', 3));
  fill(orders.get(cover.orderId), 3, 100, 'filled'); await reconcile();
  const shortNet = 9 - expectedFee(3, 309, 'entry') - expectedFee(3, 300, 'exit');
  assert.equal(state.get('activeTrades').size, 0); assert.equal(state.get('realizedPnL'), longNet + shortNet);
  assert.equal(sends, 6); assert.equal(state.getBrokerOrders().length, 0);
  const reportingOrder = await executor._submitBrokerExecution(context('BUY', 2), plan('buy', 2));
  fill(orders.get(reportingOrder.orderId), 2, 99, 'filled');
  const append = fs.appendFileSync;
  fs.appendFileSync = function(filename, ...args) {
    if (filename === bundle.journal.paths.ledger) { const e = new Error('synthetic journal disk failure'); e.code = 'EIO'; throw e; }
    return append.call(this, filename, ...args);
  };
  await reconcile();
  fs.appendFileSync = append;
  const retained = state.getBrokerOrders().find(x => x.orderId === reportingOrder.orderId);
  assert.equal(retained.settled, true); assert.equal(retained.receipts.length, 1);
  assert.equal(state.get('activeTrades').get(reportingOrder.orderId).remainingOrderQuantity, 2);
  assert.equal(state.getBrokerOrders().filter(x => !x.settled).length, 0, 'journal failure must not retain a trading reservation');
  const pnlAfterRecordingFailure = state.get('realizedPnL');
  state.load(); executor = new OrderExecutor(ctx); await reconcile();
  assert.equal(state.get('realizedPnL'), pnlAfterRecordingFailure);
  assert.equal(state.getBrokerOrders().length, 0);
  assert.equal(bundle.journal.openTrades.get(reportingOrder.orderId).size, 198);
  assert.deepEqual(state.get('symbolEntryHalts'), {});
  const equalExitContext = context('SELL', 2); equalExitContext.entryPlan = null;
  equalExitContext.decision.tradeId = reportingOrder.orderId; equalExitContext.decision.exitReason = 'equal_fills';
  equalExitContext.exitPlan = executor._buildExitPlan({ decision: equalExitContext.decision, symbol: 'TSLA', price: 110 });
  const equalReserve = await state.reserveExitSlot(reportingOrder.orderId, 'equal-fills-intent', { submittedAtMs: Date.now(),
    sourceEventId: equalExitContext.decision.decisionId, exitFraction: 1, expectedRemainingQuantity: 0, targetQuantity: 2 });
  assert.equal(equalReserve.reserved, true); equalExitContext.exitIntent = equalReserve.pendingExitIntent;
  const equal = await executor._submitBrokerExecution(equalExitContext, plan('sell', 2));
  const timestamp = new Date(state.get('activeTrades').get(reportingOrder.orderId).entryTime + 1000).toISOString();
  const equalOrder = orders.get(equal.orderId);
  fill(equalOrder, 1, 110, 'partially_filled'); equalOrder.updated_at = timestamp;
  await reconcile();
  fill(equalOrder, 2, 110, 'filled'); equalOrder.updated_at = timestamp; equalOrder.filled_at = timestamp;
  await reconcile();
  const equalRows = bundle.journal.readClosedTrades().filter(row => row.orderId === reportingOrder.orderId);
  assert.equal(equalRows.length, 2); assert.equal(new Set(equalRows.map(row => row.fillId)).size, 2);
  assert.equal(equalRows[0].holdTimeMs, equalRows[1].holdTimeMs);
  assert.equal(equalRows[0].size, equalRows[1].size); assert.equal(equalRows[0].grossPnl, equalRows[1].grossPnl);
  assert.equal(state.get('realizedPnL'), pnlAfterRecordingFailure + 22 - expectedFee(2, 220, 'exit'));
  assert.equal(state.get('activeTrades').size, 0); assert.equal(state.getBrokerOrders().length, 0);
  const previousGet = axios.get;
  axios.get = async (url, options) => new Promise((resolve, reject) => options.signal.addEventListener('abort',
    () => reject(new Error('synthetic HTTP request aborted')), { once: true }));
  const abort = new AbortController();
  const reading = router.getExecutionOrder({ orderId: equal.orderId, clientOrderId: equalOrder.client_order_id, ...scope }, { signal: abort.signal });
  abort.abort(); const aborted = await reading; axios.get = previousGet;
  assert.equal(aborted.available, false); assert.match(aborted.error, /aborted/);
  console.log('EXECUTION_PROOF_JSON=' + JSON.stringify({ acknowledgmentCreatesPosition: false,
    sends, entryQuantity: trade.entryOrderQuantity, entryPrice: trade.entryPrice, entryNotional: trade.sizeUsd,
    tradeCount: firstCount, entryEvents: ledger.map(x => x.event), reloadPreservedStrategy: trade.entryStrategy,
    policyHash, exitRows: exitRows.map(row => ({ fillId: row.fillId, size: row.size, exitPrice: row.exitPrice, pnl: row.grossPnl })),
    realizedPnL: state.get('realizedPnL'), lostReplyResolvedWithoutResend: true,
    accountAndSymbolMismatchDoNotMutate: true, shortPartialCancellationAndCoverVerified: true,
    journalFailureDidNotGateTradingAndRecoveredReceipt: true,
    incrementalJournalFailureRetainedReceiptAndRecovered: !process.argv.includes('--skip-incremental-failure'),
    overlappingExitCancellationPreservedAndApplied: true,
    identicalExitLegsBothRecorded: true, brokerReadCancellationReachesHttp: true,
    pending: state.getBrokerOrders().filter(x => !x.settled).length }));
}
main().catch(error => { console.error(error.stack); process.exitCode = 1; });
