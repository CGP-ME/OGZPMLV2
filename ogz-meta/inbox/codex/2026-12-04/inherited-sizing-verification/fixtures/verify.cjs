'use strict';
// Offline behavioral receipt only. Run through scripts/test-isolated.py.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const req = file => require(path.join(process.cwd(), file));
req('test/helpers/require-isolation.cjs')();
const variant = process.argv[2];
assert.ok(['committed', 'working'].includes(variant));
const sources = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-variants.json')));
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
for (const [file, expected] of Object.entries(sources.common)) {
  assert.equal(hash(fs.readFileSync(file)), expected, `common source changed: ${file}`);
}
// This is the disposable source snapshot, not the operator's checkout.
for (const [file, versions] of Object.entries(sources.variants)) {
  assert.equal(hash(fs.readFileSync(file)), versions.workingSha256, `source drift: ${file}`);
  fs.writeFileSync(file, versions[variant]);
  assert.equal(hash(fs.readFileSync(file)), versions[`${variant}Sha256`]);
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
const emit = record => { records.push(record); console.log('SIZING_RECEIPT ' + JSON.stringify({ variant, ...record })); };
const close = (a, b) => Math.abs(a - b) < 1e-8;
const snap = plan => Object.fromEntries([
  'symbol', 'action', 'sizeUsd', 'orderQuantity', 'quantityUnit', 'currentEquity', 'accountBalance',
  'baseSizeUsd', 'requestedSizeUsd', 'budgetPrice', 'maxPositionSizeUsd', 'absoluteCapSizeUsd',
  'openExposureUsd', 'pendingExposureUsd', 'remainingExposureUsd', 'stockShareRangeBlockReason',
  'stockShareRange',
].map(key => [key, plan[key] ?? null]));
function fresh() {
  assert.equal(state.initializeFreshState(10000, { source: 'synthetic-sizing-verification' }).success, true);
}
function executor(gate, assetClass = 'stocks') {
  return new OrderExecutor({ paperTrading: true, backtestMode: false,
    config: { ...scope, assetClass, brokerId: assetClass === 'crypto' ? 'kraken' : 'alpaca' },
    preOrderEntryGate: gate });
}
async function position({ symbol, size, direction = 'long', mark = 100 }) {
  const action = direction === 'long' ? 'BUY' : 'SELL_SHORT';
  const result = await state.openPosition(size, 100, { ...scope, symbol, orderId: `position-${symbol}`,
    action, direction, entryStrategy: 'RSI', exitContract,
    entryTime: Date.UTC(2025, 0, 2, 15), entryOrderQuantity: size / 100,
    remainingOrderQuantity: size / 100, entryOrderQuantityUnit: 'shares', remainingOrderQuantityUnit: 'shares' });
  assert.equal(result.success, true, JSON.stringify(result));
  state.updateLastPrice(symbol, mark);
}
async function brokerOrder({ symbol, size, appliedSize = 0, settled = false }) {
  const result = await state.saveBrokerOrder({ clientOrderId: `pending-${symbol}`, orderId: `broker-${symbol}`,
    ...scope, symbol, side: 'buy', requestedQuantity: size / 100, quantityUnit: 'shares',
    context: { entryPlan: { sizeUsd: size }, decision: { action: 'BUY' } },
    createdAtMs: Date.UTC(2025, 0, 2, 15), status: settled ? 'filled' : 'accepted', settled,
    appliedQuantity: appliedSize / 100, appliedNotional: appliedSize, appliedFee: 0, receipts: [] });
  assert.equal(result.success, true, JSON.stringify(result));
}
function plan(ex, options = {}) {
  return ex._buildEntryPlan({ decision: { action: options.action || 'BUY', confidence: 90 },
    symbol: 'MARA', timeframe: '1m', price: options.price || 100, priceHistory,
    positionSize: options.request || 750, currentBalance: state.getAvailableCapital(100),
    currentEquity: state.getEquity(100), tradeConfidence: 0.9, confidenceMultiplier: 1,
    orchResult: orch, entryVolatility: 0.01,
    absoluteCapPercent: config.get('entryLogic.sizing.absoluteCapPercent') });
}
async function budgetCase(name, positions, orders = [], pending = [], options = {}) {
  fresh();
  for (const item of positions) await position(item);
  for (const item of orders) await brokerOrder(item);
  const ex = executor(null, options.assetClass);
  if (ex.pendingEntries) for (const [symbol, size] of pending) ex.pendingEntries.set(symbol, size);
  const equityExpected = 10000 + positions.reduce((sum, p) => sum + p.size * ((p.mark ?? 100) - 100) / 100 * (p.direction === 'short' ? -1 : 1), 0);
  const reservedExpected = positions.reduce((sum, p) => sum + p.size, 0)
    + orders.reduce((sum, p) => sum + (p.settled ? 0 : p.size - (p.appliedSize || 0)), 0);
  const inFlightExpected = pending.reduce((sum, [symbol, size]) => sum + (
    positions.some(p => p.symbol === symbol) || orders.some(p => p.symbol === symbol && !p.settled) ? 0 : size), 0);
  const availableExpected = Math.max(0, equityExpected - reservedExpected);
  const remainingExpected = Math.max(0, equityExpected * config.get('positionSizing.maxTotalExposure') - reservedExpected - inFlightExpected);
  const expectedBudget = Math.min(options.request || 750, equityExpected * config.get('entryLogic.sizing.absoluteCapPercent'),
    availableExpected * config.get('positionSizing.maxPositionSize'), availableExpected, remainingExpected);
  const actual = plan(ex, options);
  emit({ name, kind: 'actual_capital_and_plan', inputs: { positions, orders, pending, options },
    expected: { equity: equityExpected, available: availableExpected, reserved: reservedExpected,
      inFlight: inFlightExpected, remaining: remainingExpected, budgetCeiling: expectedBudget },
    actual: snap(actual), checks: {
      equity: close(state.getEquity(100), equityExpected), available: close(state.getAvailableCapital(100), availableExpected),
      reservedReceipt: actual.openExposureUsd === undefined ? null : close(actual.openExposureUsd, reservedExpected),
      pendingReceipt: actual.pendingExposureUsd === undefined ? null : close(actual.pendingExposureUsd, inFlightExpected),
      withinBudget: actual.sizeUsd <= expectedBudget + 1e-8,
      zeroBudgetNoOrder: expectedBudget > 0 || actual.orderQuantity === 0,
    } });
}
async function requestCase(name, positions, orders, requests) {
  fresh();
  for (const item of positions) await position(item);
  for (const item of orders) await brokerOrder(item);
  const plans = [];
  const releases = [];
  // Existing async dependency seam: inspect the real plan then decline before dispatch.
  const ex = executor(p => { plans.push(snap(p)); return new Promise(resolve => releases.push(resolve)); });
  const work = requests.map(({ symbol, action = 'BUY', price = 10 }) => ex.executeTrade(
    { action, confidence: 90 }, {}, price, { volatility: 0.01 }, [], null, orch, symbol, '1m', { priceHistory }));
  const pendingAtGate = ex.pendingEntries ? [...ex.pendingEntries] : null;
  for (const release of releases) release({ allowed: false, reason: 'synthetic_observation_boundary' });
  const outcomes = await Promise.all(work);
  emit({ name, kind: 'actual_executeTrade_to_preorder_boundary',
    inputs: { positions, orders, requests }, plans, pendingAtGate,
    outcomes: outcomes.map(x => ({ success: x.success, reason: x.reason, occupied: x.occupied ?? null, maxPositions: x.maxPositions ?? null })),
    pendingAfter: ex.pendingEntries ? [...ex.pendingEntries] : null,
    persistedPositionsAfter: state.get('activeTrades').size,
    brokerOrdersAfter: state.getBrokerOrders().filter(x => !x.settled).length });
}
async function acknowledgedUnfilledLifecycle() {
  fresh();
  const dispatched = [];
  // Replace only the network-facing router with explicit accepted/unfilled replies.
  // All executor submission, persistence, evidence validation and reconciliation run.
  const orderRouter = {
    executionOrderOwner: () => ({ available: true }),
    normalizeSymbol: symbol => symbol,
    sendOrder: async request => {
      dispatched.push({ symbol: request.symbol, amount: request.amount, sizeUsd: request.options.sizeUsd });
      return { success: true, orderId: `synthetic-broker-${request.symbol}` };
    },
    getExecutionOrder: async order => ({ available: true, clientOrderId: order.clientOrderId,
      orderId: order.orderId, symbol: order.symbol, side: order.side,
      brokerId: order.brokerId, accountId: order.accountId,
      orderQuantity: order.requestedQuantity, filledAmount: 0, filledNotional: 0,
      status: 'accepted', terminal: false, replacedBy: null,
      eventTimeMs: Date.UTC(2025, 0, 2, 15), observedAtMs: Date.UTC(2025, 0, 2, 15),
      evidenceSource: 'synthetic-offline-router' }),
  };
  const ex = new OrderExecutor({ paperTrading: false, backtestMode: false, executionMode: 'live',
    config: { ...scope, executionMode: 'live' }, orderRouter,
    preOrderEntryGate: async () => ({ allowed: true }) });
  const steps = [];
  for (const symbol of ['TSLA', 'NVDA', 'COIN', 'MARA']) {
    const result = await ex.executeTrade({ action: 'BUY', confidence: 90 }, {}, 10,
      { volatility: 0.01 }, [], null, orch, symbol, '1m', { priceHistory });
    steps.push({ symbol, result, active: state.get('activeTrades').size,
      pendingMemory: ex.pendingEntries ? [...ex.pendingEntries] : null,
      pendingBroker: state.getBrokerOrders().filter(x => !x.settled).length,
      available: state.getAvailableCapital(10) });
  }
  emit({ name: 'acknowledged_unfilled_lifecycle', kind: 'actual_executor_submission_and_reconciliation',
    maxPositions: config.get('positionSizing.maxPositions'), dispatched, steps,
    exceedsConfiguredPositionSlots: state.getBrokerOrders().filter(x => !x.settled).length > config.get('positionSizing.maxPositions'),
    limitation: 'Network transport and pre-order rule result are explicit fixture collaborators; no real broker was contacted.' });
}
async function savedOrderHandoff(writer, reader, action) {
  fresh();
  const loadExecutor = version => {
    const file = path.join(process.cwd(), 'core/OrderExecutor.js');
    fs.writeFileSync(file, sources.variants['core/OrderExecutor.js'][version]);
    delete require.cache[require.resolve(file)];
    return require(file);
  };
  let filled = false;
  const orderRouter = {
    executionOrderOwner: () => ({ available: true }), normalizeSymbol: symbol => symbol,
    sendOrder: async () => ({ success: true, orderId: 'synthetic-handoff-order' }),
    getExecutionOrder: async order => ({ available: true, clientOrderId: order.clientOrderId,
      orderId: order.orderId, symbol: order.symbol, side: order.side,
      brokerId: order.brokerId, accountId: order.accountId, orderQuantity: order.requestedQuantity,
      filledAmount: filled ? order.requestedQuantity : 0,
      filledNotional: filled ? order.requestedQuantity * 10 : 0,
      status: filled ? 'filled' : 'accepted', terminal: filled, replacedBy: null,
      eventTimeMs: Date.UTC(2025, 0, 2, 15), observedAtMs: Date.UTC(2025, 0, 2, 15),
      evidenceSource: 'synthetic-offline-router', brokerFee: 0, feeSource: 'synthetic-offline-router' }),
  };
  const ctx = { paperTrading: false, backtestMode: false, backtestFast: true, executionMode: 'live',
    config: { ...scope, executionMode: 'live' }, orderRouter,
    preOrderEntryGate: async () => ({ allowed: true }) };
  const Writer = loadExecutor(writer);
  const original = new Writer(ctx);
  const submitted = await original.executeTrade({ action, confidence: 90 }, {}, 10,
    { volatility: 0.01 }, [], null, orch, 'TSLA', '1m', { priceHistory });
  const saved = state.getBrokerOrders()[0];
  assert.equal(submitted.orderAccepted, true);
  assert.equal(saved.appliedQuantity, 0);
  const persistedContext = JSON.parse(JSON.stringify(saved.context));
  filled = true;
  const Reader = loadExecutor(reader);
  const resumed = new Reader(ctx);
  const reconciliation = await resumed.reconcileBrokerOrders({ symbol: 'TSLA' });
  const after = state.getBrokerOrders()[0];
  emit({ name: `saved_order_${writer}_to_${reader}_${action}`, kind: 'actual_saved_order_context_handoff',
    writer, reader, action, savedTopLevelEquity: persistedContext.currentEquity ?? null,
    savedPlanEquity: persistedContext.entryPlan.currentEquity, submitted: { reason: submitted.reason, orderAccepted: submitted.orderAccepted },
    reconciliation, activePositions: [...state.get('activeTrades').values()].map(x => ({
      symbol: x.symbol, direction: x.direction, sizeUsd: x.sizeUsd, remainingOrderQuantity: x.remainingOrderQuantity })),
    orderAfter: after ? { appliedQuantity: after.appliedQuantity, settled: after.settled,
      lastEvidenceIssue: after.lastEvidenceIssue ?? null, lastEvidenceError: after.lastEvidenceError ?? null } : null,
    limitation: 'Uses the genuinely saved broker-order object and fresh executor instances, not an OS process restart; journal transport is absent and notifications are disabled.' });
}
(async () => {
  emit({ name: 'identity', head: sources.head, source: sources.variants['core/OrderExecutor.js'][`${variant}Sha256`],
    commonSources: sources.common, configuration: config.getReceipt(), effective: {
      base: config.get('positionSizing.basePositionSize'), maxPosition: config.get('positionSizing.maxPositionSize'),
      maxExposure: config.get('positionSizing.maxTotalExposure'), maxPositions: config.get('positionSizing.maxPositions'),
      absoluteCap: config.get('entryLogic.sizing.absoluteCapPercent'), slippage: config.get('fees.slippage'),
      makerFee: config.get('fees.makerFee'), takerFee: config.get('fees.takerFee') } });
  await budgetCase('flat', []);
  await budgetCase('long_reserved', [{ symbol: 'TSLA', size: 2200 }]);
  await budgetCase('short_reserved', [{ symbol: 'TSLA', size: 2200, direction: 'short' }]);
  await budgetCase('mixed_marked', [{ symbol: 'TSLA', size: 1000, mark: 110 }, { symbol: 'NVDA', size: 1000, direction: 'short', mark: 90 }]);
  await budgetCase('long_loss_at_cap', [{ symbol: 'TSLA', size: 2500, mark: 95 }]);
  await budgetCase('short_loss_at_cap', [{ symbol: 'TSLA', size: 2500, direction: 'short', mark: 105 }]);
  await budgetCase('unfilled_broker_reservation', [], [{ symbol: 'TSLA', size: 2300 }]);
  await budgetCase('partial_fill_owned_once', [{ symbol: 'TSLA', size: 400 }], [{ symbol: 'TSLA', size: 2300, appliedSize: 400 }], [['TSLA', 2300]]);
  await budgetCase('settled_fill_owned_once', [{ symbol: 'TSLA', size: 2300 }], [{ symbol: 'TSLA', size: 2300, appliedSize: 2300, settled: true }], [['TSLA', 2300]]);
  await budgetCase('prebroker_pending', [{ symbol: 'TSLA', size: 2200 }], [], [['NVDA', 200]]);
  await budgetCase('stock_minimum_above_requested_budget', [], [], [], { request: 100, price: 100 });
  await budgetCase('short_share_rounding', [], [], [], { action: 'SELL_SHORT', request: 500, price: 100 });
  await budgetCase('crypto_fractional_boundary', [], [{ symbol: 'BTC-USD', size: 2450 }], [], { assetClass: 'crypto', price: 30000 });
  await requestCase('same_asset_concurrent', [], [], [{ symbol: 'MARA' }, { symbol: 'MARA', action: 'SELL_SHORT' }]);
  await requestCase('four_distinct_concurrent', [], [], ['MARA', 'RIOT', 'COIN', 'PLTR'].map(symbol => ({ symbol })));
  await requestCase('three_active_then_fourth', ['TSLA', 'NVDA', 'COIN'].map(symbol => ({ symbol, size: 200 })), [], [{ symbol: 'MARA' }]);
  await requestCase('three_unfilled_then_fourth', [], ['TSLA', 'NVDA', 'COIN'].map(symbol => ({ symbol, size: 200 })), [{ symbol: 'MARA' }]);
  await requestCase('equity_basis_with_existing_short', [{ symbol: 'TSLA', size: 1000, direction: 'short' }], [], [{ symbol: 'MARA' }]);
  await acknowledgedUnfilledLifecycle();
  if (variant === 'working') {
    for (const action of ['BUY', 'SELL_SHORT']) {
      for (const [writer, reader] of [['committed', 'committed'], ['working', 'working'], ['committed', 'working'], ['working', 'committed']]) {
        await savedOrderHandoff(writer, reader, action);
      }
    }
  }
  console.log('SIZING_COMPLETE ' + JSON.stringify({ variant, records: records.length, complete: true,
    limitations: ['Synthetic offline inputs, not a market replay or live acceptance.',
      'Request-boundary cases intentionally decline at the gate; lifecycle cases use synthetic broker transport and actual local submission, reconciliation and fill accounting.',
      'State and money methods are real; no monkeypatches to sizing, capital or executor methods.',
      'Entry capital reservation is measured separately from current market notional.',
      'TradingLoop variants are source-reviewed; this fixture does not execute the loop.',
      'Saved-order compatibility uses new executor instances and retained genuine order records, not an OS process restart.'] }));
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
