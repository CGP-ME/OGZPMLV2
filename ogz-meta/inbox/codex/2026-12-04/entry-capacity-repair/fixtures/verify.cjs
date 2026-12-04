'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const req = file => require(path.join(process.cwd(), file));
req('test/helpers/require-isolation.cjs')();
const variant = process.argv[2];
assert.ok(['before', 'working', 'candidate'].includes(variant));
const sources = JSON.parse(fs.readFileSync(path.join(__dirname, 'sources.json')));
const hash = x => crypto.createHash('sha256').update(x).digest('hex');
for (const [file, versions] of Object.entries(sources.variants)) {
  assert.equal(hash(fs.readFileSync(file)), versions.working.sha256);
  assert.equal(hash(versions[variant].source), versions[variant].sha256);
  fs.writeFileSync(file, versions[variant].source);
}
for (const [file, item] of Object.entries(sources.candidateDependencies)) {
  assert.equal(hash(fs.readFileSync(file)), item.snapshotSha256);
  if (variant === 'candidate') {
    assert.equal(hash(item.source), item.sha256);
    fs.writeFileSync(file, item.source);
  }
}
const scratch = fs.mkdtempSync('/tmp/entry-budget-verification-');
const dotenv = path.join(scratch, 'synthetic.env');
fs.writeFileSync(dotenv, 'ALPACA_API_KEY=synthetic-offline-key\nALPACA_API_SECRET=synthetic-offline-secret\nKRAKEN_API_KEY=synthetic-offline-key\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline-token\n');
process.env.DOTENV_CONFIG_PATH = dotenv;
process.env.PROFILE = 'paper';
const config = req('foundation/ConfigLoader');
config.load({ silent: true });
const state = req('core/StateManager').getInstance();
const OrderExecutor = req('core/OrderExecutor');
const TradingLoop = req('core/TradingLoop');
const PerformanceAnalyzer = req('core/PerformanceAnalyzer');
const contracts = req('core/ExitContractManager').getInstance();
const exitContract = contracts.createExitContract('RSI', { confidence: 0.9 }, { timeframe: '1m' });
const priceHistory = Array.from({ length: 100 }, (_, i) => ({
  timestamp: Date.UTC(2025, 0, 2, 15) + i * 60000,
  open: 99 + i / 100, high: 100 + i / 100, low: 98 + i / 100,
  close: 99.5 + i / 100, volume: 10000,
}));
const scope = { brokerId: 'alpaca', accountId: 'synthetic-account', accountIdSource: 'broker',
  assetClass: 'stocks', executionMode: 'paper', timeframe: '1m' };
const orch = { winnerStrategy: 'RSI', sizingMultiplier: 1, exitContract, marketCondition: 'ranging' };
const records = [];
function emit(name, data) {
  const record = { variant, name, ...data };
  records.push(record);
  console.log('CAPACITY_RECEIPT ' + JSON.stringify(record));
}
function fresh() {
  assert.equal(state.initializeFreshState(10000, { source: 'synthetic-capacity-repair' }).success, true);
}
function transport() {
  const modes = new Map();
  const sent = [];
  const cancelled = [];
  const router = {
    executionOrderOwner: () => ({ available: true }), normalizeSymbol: s => s,
    sendOrder: async request => {
      sent.push(request);
      if (modes.get(request.symbol)?.reject) return { success: false, brokerRequestAttempted: true, reason: 'synthetic_rejection' };
      return { success: true, orderId: `synthetic-${sent.length}-${request.symbol}` };
    },
    cancelExecutionOrder: async order => { cancelled.push(order.clientOrderId); return { available: true }; },
    getExecutionOrder: async order => {
      const mode = order.context.exitPlan ? { status: 'filled', terminal: true, full: true }
        : (modes.get(order.symbol) || { status: 'accepted', terminal: false, quantity: 0 });
      if (mode.unavailable) return { available: false, reason: 'synthetic_evidence_unavailable' };
      const quantity = mode.full ? order.requestedQuantity : mode.quantity;
      return { available: true, clientOrderId: order.clientOrderId, orderId: order.orderId,
        symbol: order.symbol, side: order.side, brokerId: order.brokerId, accountId: order.accountId,
        orderQuantity: order.requestedQuantity, filledAmount: quantity, filledNotional: quantity * 10,
        status: mode.status, terminal: mode.terminal, replacedBy: null,
        eventTimeMs: Date.UTC(2025, 0, 2, 15), observedAtMs: Date.UTC(2025, 0, 2, 15),
        evidenceSource: 'synthetic-offline-router', brokerFee: 0, feeSource: 'synthetic-offline-router' };
    },
  };
  return { router, modes, sent, cancelled };
}
function executor(wire, gate = async () => ({ allowed: true })) {
  return new OrderExecutor({ paperTrading: false, backtestMode: false, backtestFast: true,
    executionMode: 'live', config: { ...scope, executionMode: 'live' },
    orderRouter: wire.router, performanceAnalyzer: new PerformanceAnalyzer(), preOrderEntryGate: gate });
}
function submit(ex, symbol, action = 'BUY', fields = {}) {
  return ex.executeTrade({ action, confidence: 90, ...fields }, {}, 10,
    { volatility: 0.01 }, [], null, orch, symbol, '1m', { priceHistory });
}
function snapshot(ex) {
  return {
    occupied: ex.getOccupiedEntrySymbols ? [...ex.getOccupiedEntrySymbols()].sort() : null,
    requests: [...ex.pendingEntries.keys()].sort(),
    positions: [...state.get('activeTrades').values()].map(t => ({ symbol: t.symbol, quantity: t.remainingOrderQuantity })),
    orders: state.getBrokerOrders().map(o => ({ symbol: o.symbol, entry: !!o.context.entryPlan,
      settled: o.settled, appliedQuantity: o.appliedQuantity, requestedQuantity: o.requestedQuantity,
      cancelRequested: o.cancelRequested === true, receipts: o.receipts.length })),
  };
}
function expectCount(ex, count) { assert.equal(ex.getOccupiedEntrySymbols().size, count); }
async function sequence(action) {
  fresh();
  const wire = transport();
  let ex = executor(wire);
  for (const symbol of ['TSLA', 'NVDA', 'COIN']) assert.equal((await submit(ex, symbol, action)).orderAccepted, true);
  const fourth = await submit(ex, 'MARA', action);
  emit(`three_unfilled_${action}`, { fourth, dispatched: wire.sent.length, state: snapshot(ex) });
  if (variant === 'before') { assert.equal(wire.sent.length, 4); return; }
  assert.equal(wire.sent.length, 3); assert.equal(fourth.reason, 'max_positions'); expectCount(ex, 3);
  ex = executor(wire); // Fresh request owner; actual saved orders are retained.
  expectCount(ex, 3);
  assert.equal((await submit(ex, 'MARA', action)).reason, 'max_positions');
  emit(`fresh_executor_${action}`, snapshot(ex));

  const loop = new TradingLoop({ orderExecutor: ex });
  const gate = loop._entryRiskGates('buy', config.get('pipeline.directionFilter'), priceHistory, [], 3, 0.5, 0.9)
    .find(g => g.gate === 'max_positions');
  assert.equal(gate.value, 3); assert.equal(gate.passed, false);
  emit(`loop_capacity_receipt_${action}`, { gate });

  wire.modes.set('TSLA', { status: 'partially_filled', terminal: false, quantity: 7 });
  await ex.reconcileBrokerOrders({ symbol: 'TSLA' });
  assert.equal(state.getTradesBySymbol('TSLA')[0].remainingOrderQuantity, 7); expectCount(ex, 3);
  assert.equal((await submit(ex, 'MARA', action)).reason, 'max_positions');
  emit(`partial_entry_${action}`, snapshot(ex));

  await ex.reconcileBrokerOrders({ symbol: 'NVDA', cancelEntry: true });
  assert.equal(wire.cancelled.length, 1); expectCount(ex, 3);
  assert.equal(state.getBrokerOrders().find(o => o.symbol === 'NVDA').settled, false);
  emit(`cancel_ack_only_${action}`, snapshot(ex));
  wire.modes.set('NVDA', { status: 'canceled', terminal: true, quantity: 0 });
  await ex.reconcileBrokerOrders({ symbol: 'NVDA' }); expectCount(ex, 2);
  assert.equal((await submit(ex, 'MARA', action)).orderAccepted, true); expectCount(ex, 3);
  emit(`zero_fill_cancellation_releases_${action}`, snapshot(ex));

  wire.modes.set('TSLA', { status: 'partially_filled', terminal: false, quantity: 14 });
  await ex.reconcileBrokerOrders({ symbol: 'TSLA' });
  assert.equal(state.getTradesBySymbol('TSLA')[0].remainingOrderQuantity, 14); expectCount(ex, 3);
  wire.modes.set('TSLA', { status: 'filled', terminal: true, full: true });
  await ex.reconcileBrokerOrders({ symbol: 'TSLA' }); expectCount(ex, 3);
  const trade = state.getTradesBySymbol('TSLA')[0];
  assert.equal(trade.remainingOrderQuantity, 21);
  emit(`full_entry_${action}`, snapshot(ex));
  const exitAction = action === 'BUY' ? 'SELL' : 'COVER';
  const partialExit = await submit(ex, 'TSLA', exitAction, { tradeId: trade.orderId,
    exitFraction: 1 / 3, exitReason: 'take_profit' });
  assert.equal(partialExit.success, true, JSON.stringify(partialExit)); expectCount(ex, 3);
  assert.equal(state.getTradesBySymbol('TSLA')[0].remainingOrderQuantity, 14);
  emit(`partial_exit_retains_${action}`, { result: partialExit, state: snapshot(ex) });
  const finalExit = await submit(ex, 'TSLA', exitAction, { tradeId: trade.orderId,
    exitFraction: 1, exitReason: 'take_profit' });
  assert.equal(finalExit.success, true, JSON.stringify(finalExit)); expectCount(ex, 2);
  assert.equal(state.getTradesBySymbol('TSLA').length, 0);
  assert.ok(state.getBrokerOrders().some(o => o.symbol === 'TSLA' && o.settled && o.receipts.length > 0));
  emit(`full_exit_releases_despite_receipts_${action}`, { result: finalExit, state: snapshot(ex) });
  assert.equal((await submit(ex, 'PLTR', action)).orderAccepted, true); expectCount(ex, 3);
}
async function partialCancellation() {
  fresh(); const wire = transport(); const ex = executor(wire);
  await submit(ex, 'TSLA');
  wire.modes.set('TSLA', { status: 'canceled', terminal: true, quantity: 7 });
  await ex.reconcileBrokerOrders({ symbol: 'TSLA', cancelEntry: true });
  expectCount(ex, 1); assert.equal(state.getTradesBySymbol('TSLA')[0].remainingOrderQuantity, 7);
  await submit(ex, 'NVDA'); await submit(ex, 'COIN');
  assert.equal((await submit(ex, 'MARA')).reason, 'max_positions');
  emit('terminal_partial_cancellation_keeps_position', snapshot(ex));
}
async function uncertainAndRejected() {
  fresh(); const wire = transport(); const ex = executor(wire);
  await submit(ex, 'TSLA'); await submit(ex, 'NVDA');
  wire.modes.set('MARA', { reject: true });
  assert.equal((await submit(ex, 'MARA')).orderAccepted, false); expectCount(ex, 2);
  emit('rejection_releases', snapshot(ex));
  wire.modes.set('COIN', { unavailable: true });
  assert.equal((await submit(ex, 'COIN')).pending, true); expectCount(ex, 3);
  assert.equal((await submit(ex, 'PLTR')).reason, 'max_positions');
  emit('unavailable_evidence_retains', snapshot(ex));
}
async function concurrent() {
  fresh(); const wire = transport(); const releases = [];
  const ex = executor(wire, () => new Promise(resolve => releases.push(resolve)));
  const calls = ['TSLA', 'NVDA', 'COIN', 'MARA'].map(symbol => submit(ex, symbol));
  const duplicate = await submit(ex, 'TSLA', 'SELL_SHORT');
  assert.equal(duplicate.reason, 'asset_entry_in_progress'); expectCount(ex, 3);
  assert.equal((await calls[3]).reason, 'max_positions'); assert.equal(releases.length, 3);
  emit('concurrent_requests_reserve_before_await', { duplicate, state: snapshot(ex) });
  for (const release of releases) release({ allowed: false, reason: 'synthetic_decline' });
  await Promise.all(calls); expectCount(ex, 0); assert.equal(wire.sent.length, 0);
  emit('declined_requests_release', snapshot(ex));
}
(async () => {
  console.log('CAPACITY_IDENTITY ' + JSON.stringify({ variant, base: sources.base,
    sources: Object.fromEntries(Object.entries(sources.variants).map(([f,v]) => [f,v[variant].sha256])),
    dependencyMode: variant === 'candidate' ? 'committed' : 'inherited-working',
    maxPositions: config.get('positionSizing.maxPositions') }));
  assert.equal(config.get('positionSizing.maxPositions'), 3);
  for (const action of ['BUY', 'SELL_SHORT']) await sequence(action);
  if (variant !== 'before') {
    await partialCancellation(); await uncertainAndRejected(); await concurrent();
  }
  console.log('CAPACITY_COMPLETE ' + JSON.stringify({ variant, complete: true, records: records.length,
    limitation: 'Actual executor submission, fill and reconciliation methods with synthetic transport and explicit pre-order gate; no OS restart, live broker or full TradingLoop replay.' }));
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
