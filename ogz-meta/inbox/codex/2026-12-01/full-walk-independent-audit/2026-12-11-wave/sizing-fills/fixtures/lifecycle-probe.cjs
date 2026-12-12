'use strict';

// Research fixture. Production methods run only inside the required launcher.
// Broker transport and upstream strategy decisions below are synthetic boundaries.
// No runner, broker provider, live state, learned bank, or operator credential is used.
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = '/tmp/sizing-fills-synthetic.env';
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH, 'ALPACA_API_KEY=synthetic-key\nALPACA_API_SECRET=synthetic-secret\nKRAKEN_API_KEY=synthetic-key\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-isolated-token\n');
const ConfigLoader = require(root + '/foundation/ConfigLoader');
ConfigLoader.load({ silent: true });
const { getInstance, StateManager } = require(root + '/core/StateManager');
const state = getInstance();
const OrderExecutor = require(root + '/core/OrderExecutor');
const OrderRouter = require(root + '/core/OrderRouter');
const WebhookOrderAdapter = require(root + '/core/WebhookOrderAdapter');
const { TradeJournalBridge } = require(root + '/core/TradeJournalBridge');
const { getInstance: getExitContracts } = require(root + '/core/ExitContractManager');
const { subscribeTrace } = require(root + '/core/TraceSpine');
const receipt = {
  fixtureVersion: 2,
  scope: 'Isolated real methods; synthetic upstream signals and broker/HTTP responses; not a live acceptance test',
  sourceHashes: Object.fromEntries(['core/OrderExecutor.js', 'core/StateManager.js', 'core/OrderRouter.js', 'core/TradeJournalBridge.js', 'core/TradeJournal.js', 'foundation/ConfigLoader.js', 'config/settings.json'].map(p => [p, crypto.createHash('sha256').update(fs.readFileSync(path.join(root, p))).digest('hex')])),
  effectiveConfiguration: { receipt: ConfigLoader.getReceipt(), sizing: ConfigLoader.get('positionSizing'), fees: ConfigLoader.get('fees'), mode: ConfigLoader.get('mode'), absoluteCap: ConfigLoader.get('entryLogic.sizing.absoluteCapPercent') },
  scenarios: [],
};
let sequence = 0;
let traces = [];
const unsubscribe = subscribeTrace(event => traces.push(event));
const history = Array.from({ length: 50 }, (_, i) => ({ o: 10, h: 10.05, l: 9.95, c: 10, v: 100000, t: 1800000000000 + i * 900000, etime: 1800000900000 + i * 900000 }));
const clone = x => JSON.parse(JSON.stringify(x));
function snapshot() {
  return { equity: state.getEquity(), available: state.getAvailableCapital(), realizedPnL: state.get('realizedPnL'), tradeCount: state.get('tradeCount'), active: clone([...state.get('activeTrades').values()]), orders: clone(state.getBrokerOrders()) };
}
function reset() {
  const result = state.initializeFreshState(10000, { source: 'synthetic_sizing_fills_fixture' });
  assert.equal(result.success, true);
  traces = [];
}
function bridge(label) {
  return new TradeJournalBridge({
    readReplayHistory: () => ({ ok: true, priceHistory: history }),
    readRuntimeScope: () => ({}),
    readActiveTrades: () => state.get('activeTrades'),
    readAuthoritativeState: () => state.getState(),
    broadcastMessage: () => false,
  }, {
    journalRoot: path.join('/tmp/sizing-fills-journals', label),
    startingBalance: 10000, maxInMemoryTrades: 100, maxEquityPoints: 100,
    replayCandlesBefore: 10, replayCandlesAfter: 10, maxPendingVisibilityErrors: 100,
  });
}
function context(mode, label, extra = {}) {
  return {
    config: { brokerId: 'alpaca', accountId: 'synthetic-account', accountIdSource: 'config', assetClass: 'stocks', executionMode: mode, timeframe: '15m', enableBacktestMode: false },
    backtestMode: false, backtestFast: true, paperTrading: mode === 'paper', executionMode: mode, candleTimeframe: '15m',
    runner: { isSessionRoutingActive: () => false, journalBridge: bridge(label) },
    ...extra,
  };
}
function input(symbol, action = 'BUY', confidence = 75, sizingMultiplier = 1) {
  const contract = getExitContracts().createExitContract('RSI', {}, { timeframe: '15m', volatility: 0 });
  contract.strategyName = 'RSI';
  const id = 'synthetic-decision-' + (++sequence);
  const decision = { action, confidence, decisionId: id, traceId: id + '-trace', signalId: id + '-signal', ledgerData: {
    candleTimestamp: history.at(-1).t,
    strategySignals: [{ name: 'RSI', direction: action === 'BUY' ? 'long' : 'short', baseConfidence: confidence / 100, reason: 'synthetic boundary signal' }],
    orchestratorDecision: { winnerStrategy: 'RSI', finalConfidence: confidence / 100, reason: 'synthetic boundary signal' },
    confluence: { count: 1, sizingMultiplier },
    exitContract: contract,
  } };
  const orch = { winnerStrategy: 'RSI', sizingMultiplier, exitContract: contract, marketCondition: 'ranging', sizingContributors: { synthetic: true }, entryConfirmation: { synthetic: true } };
  return [decision, { totalConfidence: confidence }, 10, { rsi: 25, macd: { macd: 0, signal: 0 }, trend: 'ranging', volatility: 0 }, [], null, orch, symbol, '15m', { priceHistory: history }];
}
function journalEntry(ctx, orderId) {
  for (const bundle of ctx.runner.journalBridge._journalBundles.values()) {
    if (bundle.journal?.openTrades.has(orderId)) return clone(bundle.journal.openTrades.get(orderId));
  }
  return null;
}
function fakeBroker(symbol, options = {}) {
  const control = { submissions: [], reads: 0, cancels: 0, evidence: null, beforeRead: null, onCancel: null };
  const adapter = {
    executionEvidenceVersion: 1,
    getBrokerName: () => 'alpaca',
    getAccountIdentity: () => ({ brokerId: 'alpaca', accountId: 'synthetic-account' }),
    supportsFractionalShares: () => true,
    async placeBuyOrder(asset, quantity, limit, request) {
      control.submissions.push({ symbol: asset, quantity, clientOrderId: request.clientOrderId, persistedBeforeSubmit: state.getBrokerOrders().some(o => o.clientOrderId === request.clientOrderId) });
      control.evidence = { available: true, orderId: 'synthetic-broker-' + sequence, clientOrderId: request.clientOrderId, symbol: asset, side: 'buy', orderQuantity: quantity, filledAmount: 0, filledNotional: 0, status: 'new', terminal: false, eventTimeMs: 1800000000000, observedAtMs: 1800000000001, brokerFee: 0, feeSource: 'synthetic_actual_broker_fee', evidenceSource: 'synthetic_rest_response' };
      if (options.lostResponse) throw new Error('synthetic lost submit response');
      return { success: true, orderId: control.evidence.orderId };
    },
    async getOrderStatus() {
      control.reads++;
      if (control.beforeRead) await control.beforeRead();
      return clone(control.evidence);
    },
    async cancelOrder() {
      control.cancels++;
      if (control.onCancel) control.onCancel();
      return { cancelled: true };
    },
  };
  const router = new OrderRouter();
  router.registerBroker(adapter, [symbol]);
  return { control, router };
}
async function paperConcurrency() {
  reset();
  const gates = [];
  const ctx = context('paper', 'paper', { preOrderEntryGate: plan => new Promise(resolve => gates.push({ plan: clone(plan), resolve })) });
  const executor = new OrderExecutor(ctx);
  const first = executor.executeTrade(...input('AAPL'));
  const duplicate = await executor.executeTrade(...input('AAPL', 'SELL_SHORT'));
  const second = executor.executeTrade(...input('MSFT', 'SELL_SHORT'));
  const third = executor.executeTrade(...input('TSLA'));
  const fourth = await executor.executeTrade(...input('NVDA'));
  assert.equal(gates.length, 3);
  assert.equal(duplicate.reason, 'asset_entry_in_progress');
  assert.equal(fourth.reason, 'max_positions');
  const pending = [...executor.pendingEntries];
  // Resolve out of submission order; this is intentionally not a sequential happy path.
  gates[1].resolve({ allowed: true });
  await second;
  gates[2].resolve({ allowed: false, failedRules: [{ ruleId: 'synthetic_gate_refusal' }] });
  await third;
  gates[0].resolve({ allowed: true });
  const results = await Promise.all([first, second, third]);
  assert.equal(results[0].success, true);
  assert.equal(results[1].success, true);
  assert.equal(results[2].reason, 'eval_rule_gate');
  assert.equal(state.get('activeTrades').size, 2);
  assert.equal(executor.pendingEntries.size, 0);
  for (const t of state.get('activeTrades').values()) assert.ok(Math.abs(t.sizeUsd - t.entryOrderQuantity * t.entryPrice) < 1e-8);
  const repeat = await executor.executeTrade(...input('AAPL'));
  assert.equal(repeat.reason, 'asset_already_open');
  receipt.scenarios.push({ name: 'paper_concurrent_and_reordered_gates', pending, planned: gates.map(g => g.plan), results, duplicate, fourth, repeat, final: snapshot() });
}
async function brokerLifecycle() {
  reset();
  const { control, router } = fakeBroker('AAPL', { lostResponse: true });
  const ctx = context('live', 'broker', { orderRouter: router });
  const executor = new OrderExecutor(ctx);
  const submitted = await executor.executeTrade(...input('AAPL'));
  assert.equal(control.submissions.length, 1);
  assert.equal(control.submissions[0].persistedBeforeSubmit, true);
  assert.equal(state.get('activeTrades').size, 0);
  const pending = snapshot();
  const order = state.getBrokerOrders()[0];
  const firstQty = 2;
  control.evidence = { ...control.evidence, filledAmount: firstQty, filledNotional: 20, status: 'partially_filled', brokerFee: 0.5 };
  const first = await executor.reconcileBrokerOrders();
  const afterFirst = snapshot();
  assert.equal(afterFirst.active[0].entryOrderQuantity, firstQty);
  const duplicate = await executor.reconcileBrokerOrders();
  assert.equal(state.get('activeTrades').values().next().value.sizeUsd, 20);
  control.evidence = { ...control.evidence, filledAmount: 1, filledNotional: 10 };
  const stale = await executor.reconcileBrokerOrders();
  assert.equal(stale[0].reason, 'broker_execution_quantity_or_notional_inconsistent');
  assert.equal(state.get('activeTrades').values().next().value.sizeUsd, 20);
  // Persist/reload partial execution, keeping the production singleton object.
  assert.equal(state.save().success, true);
  const loaded = new StateManager();
  assert.equal(loaded.getBrokerOrders()[0].appliedQuantity, firstQty);
  assert.equal(loaded.get('activeTrades').values().next().value.sizeUsd, 20);
  state.state = loaded.state;
  const restartedExecutor = new OrderExecutor(ctx);
  const beforeRestartContinue = snapshot();
  control.evidence = { ...control.evidence, filledAmount: order.requestedQuantity, filledNotional: 20 + (order.requestedQuantity - firstQty) * 11, status: 'filled', terminal: true, brokerFee: 3 };
  const final = await restartedExecutor.reconcileBrokerOrders();
  const finalState = snapshot();
  const actual = finalState.active[0];
  assert.equal(actual.entryOrderQuantity, order.requestedQuantity);
  assert.equal(actual.sizeUsd, control.evidence.filledNotional);
  assert.equal(state.getBrokerOrders().length, 0);
  assert.equal(control.submissions.length, 1);
  const journal = journalEntry(ctx, actual.orderId);
  assert.ok(journal);
  assert.equal(journal.size, actual.sizeUsd);
  receipt.scenarios.push({ name: 'broker_lost_response_partial_duplicate_stale_reload_full', submitted, submission: control.submissions, pending, first, afterFirst, duplicate, stale, beforeRestartContinue, final, finalState, finalJournal: journal, observedDifferences: {
    actualPositionNotional: actual.sizeUsd, ledgerFinalSizeUsd: actual.decisionLedger.positionSizing.finalSizeUsd,
    actualVwap: actual.entryPrice, ledgerEntryPrice: actual.decisionLedger.entryPrice,
    actualQuantity: actual.entryOrderQuantity, initialStop: actual.initialStop, currentStop: actual.currentStop,
    reportedBrokerFee: actual.brokerExecution.brokerFee, accountedEntryFee: actual.entryFee, feeBasis: actual.brokerExecution.feeBasis,
  } });
}
async function cancellationRace() {
  reset();
  const { control, router } = fakeBroker('MSFT');
  const ctx = context('live', 'cancel', { orderRouter: router });
  const executor = new OrderExecutor(ctx);
  await executor.executeTrade(...input('MSFT'));
  let unblock;
  control.beforeRead = () => new Promise(resolve => { unblock = resolve; });
  const inFlight = executor.reconcileBrokerOrders();
  const cancellationRequest = await executor.reconcileBrokerOrders({ symbol: 'MSFT', cancelEntry: true });
  assert.equal(state.getBrokerOrders()[0].cancelRequested, true);
  control.beforeRead = null;
  control.onCancel = () => { control.evidence = { ...control.evidence, filledAmount: 3, filledNotional: 30.3, status: 'canceled', terminal: true, brokerFee: 0.3 }; };
  unblock();
  const result = await inFlight;
  assert.equal(control.cancels, 1);
  assert.equal(control.submissions.length, 1);
  assert.equal(state.getBrokerOrders().length, 0);
  assert.equal(state.get('activeTrades').values().next().value.entryOrderQuantity, 3);
  receipt.scenarios.push({ name: 'cancel_requested_during_order_read_then_terminal_partial_fill', cancellationRequest, result, submissions: control.submissions, reads: control.reads, cancels: control.cancels, final: snapshot() });
}
async function webhookAcknowledgment() {
  reset();
  const adapter = new WebhookOrderAdapter({ enabled: true, dryRun: false, liveTrading: true, webhookUrl: 'https://synthetic.invalid/orders', timeout: 1000, entryThrottleMs: 0, orderLogCap: 10 });
  let transportCalls = 0;
  adapter._post = async () => { transportCalls++; return { status: 202, body: JSON.stringify({ status: 'accepted' }) }; };
  const ctx = context('live', 'webhook', { webhookAdapter: adapter });
  const executor = new OrderExecutor(ctx);
  const result = await executor.executeTrade(...input('TSLA'));
  assert.equal(transportCalls, 1);
  assert.equal(result.brokerFillConfirmed, false);
  assert.equal(result.orderAccepted, true);
  assert.equal(result.stateMutationSucceeded, true);
  assert.equal(state.get('activeTrades').size, 1);
  assert.equal(state.getBrokerOrders().length, 0);
  receipt.scenarios.push({ name: 'webhook_202_acknowledgment_without_order_id_or_fill', conditionalRoute: true, transportCalls, result, adapterLog: adapter.orderLog, final: snapshot() });
}
async function sizingBoundaries() {
  reset();
  const executor = new OrderExecutor(context('paper', 'budgets'));
  const args = input('AAPL');
  const makePlan = (changes = {}) => executor._buildEntryPlan({
    decision: args[0], symbol: 'AAPL', timeframe: '15m', price: 10,
    priceHistory: history, positionSize: 500, currentBalance: 10000, currentEquity: 10000,
    tradeConfidence: 0.75, confidenceMultiplier: 1.5, orchResult: args[6],
    entryVolatility: 0, absoluteCapPercent: 0.075, ...changes,
  });
  const fullBudget = makePlan();
  const tooSmallForMinimum = makePlan({ positionSize: 15 });
  assert.equal(tooSmallForMinimum.orderQuantity, 0);
  // Method-level synthetic balance inputs exercise a near-full book without
  // changing any configuration or constructing an impossible default-profile run.
  executor.pendingEntries.set('MSFT', 90);
  const nearBookCap = makePlan({ currentBalance: 7600 });
  assert.equal(nearBookCap.remainingExposureUsd, 10);
  assert.equal(nearBookCap.orderQuantity, 0);
  executor.pendingEntries.set('MSFT', 100);
  const exhausted = makePlan({ currentBalance: 7600 });
  assert.equal(exhausted.stockShareRangeBlockReason, 'max_total_exposure');
  executor.pendingEntries.clear();
  const short = makePlan({ decision: { ...args[0], action: 'SELL_SHORT' } });
  for (const p of [fullBudget, short]) assert.ok(p.sizeUsd <= 500 + 1e-10);
  receipt.scenarios.push({ name: 'real_plan_method_budget_rounding_boundaries', level: 'method inputs synthetic; no full-loop reachability assertion', fullBudget, tooSmallForMinimum, nearBookCap, exhausted, short });
}
async function orbLimitIntent() {
  reset();
  const OpeningRangeBreakout = require(root + '/modules/OpeningRangeBreakout');
  const orb = new OpeningRangeBreakout(() => ConfigLoader.get('strategies.OpeningRangeBreakout'), () => ConfigLoader.get('exitContracts.OpeningRangeBreakout'));
  const start = Date.parse('2026-12-10T14:30:00Z');
  const rows = [[9.95, 10, 9.9, 9.98], [10.03, 10.12, 10.02, 10.1], [10.14, 10.2, 10.13, 10.18], [10.25, 10.4, 10.21, 10.3]];
  const candles = rows.map(([o,h,l,c], i) => ({ o,h,l,c,v:100000,t:start+i*900000,etime:start+(i+1)*900000,timeframe:'15m',symbol:'AAPL',brokerId:'alpaca',historyComplete:true }));
  const signals = candles.map(c => orb.update(c));
  const signal = signals.find(Boolean);
  assert.ok(signal, 'actual ORB update must generate the synthetic FVG signal');
  assert.equal(signal.orderType, 'LIMIT');
  assert.ok(signal.limitPrice < candles.at(-1).c);
  const contract = getExitContracts().createExitContract('OpeningRangeBreakout', signal.exitContractHint, { timeframe: '15m', volatility: 0 });
  const args = input('AAPL', 'BUY', signal.confidence * 100);
  args[0].ledgerData.strategySignals = [{ name:'OpeningRangeBreakout',direction:'long',baseConfidence:signal.confidence,reason:signal.reason }];
  args[0].ledgerData.orchestratorDecision = { winnerStrategy:'OpeningRangeBreakout', finalConfidence:signal.confidence,reason:signal.reason };
  args[0].ledgerData.exitContract = contract;
  args[2] = candles.at(-1).c;
  // Retaining the hint here is stricter than the current orchestrator public
  // output, which omits both fields. The actual executor still does not use it.
  args[6] = { ...args[6],winnerStrategy:'OpeningRangeBreakout',exitContract:contract,orderTypeHint:signal.orderType,limitPrice:signal.limitPrice };
  const ctx = context('paper','orb');
  const result = await new OrderExecutor(ctx).executeTrade(...args);
  assert.equal(result.success, true);
  assert.ok(result.price > signal.limitPrice);
  const final = snapshot();
  receipt.scenarios.push({ name:'actual_orb_fvg_limit_signal_consumed_as_immediate_paper_fill', boundary:'Actual ORB update and executor; strategy selection represented by a valid synthetic handoff, not a full TradingLoop replay', candles, signal, result, final });
}
(async () => {
  await paperConcurrency();
  await brokerLifecycle();
  await cancellationRace();
  await webhookAcknowledgment();
  await sizingBoundaries();
  await orbLimitIntent();
  unsubscribe();
  console.log('SIZING_FILLS_RECEIPT_BEGIN');
  console.log(JSON.stringify(receipt, null, 2));
  console.log('SIZING_FILLS_RECEIPT_END');
})().catch(error => { console.error('SIZING_FILLS_PROBE_FAILED', error.stack); process.exitCode = 1; });
