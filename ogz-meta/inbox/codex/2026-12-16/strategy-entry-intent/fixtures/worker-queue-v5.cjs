'use strict';

// Independent, disposable dependency-boundary fixture. Whole pinned modules are
// evaluated unchanged; state persistence, accounting, and HTTP are named doubles.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
fs.writeFileSync(__dirname + '/synthetic.env', 'ALPACA_API_KEY=fixture\nALPACA_API_SECRET=fixture\nKRAKEN_API_KEY=fixture\nKRAKEN_API_SECRET=fixture\nWEBSOCKET_AUTH_TOKEN=fixture\n');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = __dirname + '/synthetic.env';
require(process.cwd() + '/foundation/ConfigLoader').load({ role: 'bot', silent: true });
const marketCalendar = require(process.cwd() + '/foundation/MarketCalendar');
const AlpacaAdapter = require(process.cwd() + '/brokers/AlpacaAdapter');
const source = fs.readFileSync('core/OrderExecutor.js', 'utf8');
const pack = { tree: 'bb0f0418bb33e2db5ca38ea0690a61e3dbbbedd9',
  sources: { 'core/OrderExecutor.js': source },
  sha256: { 'core/OrderExecutor.js': crypto.createHash('sha256').update(source).digest('hex') } };
assert.equal(pack.sha256['core/OrderExecutor.js'], '25d3a5a60cdda7e5f84388e22e344b574c4cbd416754887487634999f3df03cd');
const receipts = [];
function loadPinned(name, dependencies) {
  const source = pack.sources[name];
  assert.equal(crypto.createHash('sha256').update(source).digest('hex'), pack.sha256[name]);
  const module = { exports: {} };
  const script = new vm.Script('(function(require,module,exports){' + source + '\n})', { filename: name });
  script.runInThisContext()((request) => {
    assert.ok(Object.hasOwn(dependencies, request), 'Undeclared dependency: ' + request);
    return dependencies[request];
  }, module, module.exports);
  return module.exports;
}

let savedOrders = [];
let firstWriteGate = null;
const stateManager = {
  getBrokerOrders: () => structuredClone(savedOrders),
  async updateBrokerOrder(id, fields) {
    if (firstWriteGate) {
      const gate = firstWriteGate;
      firstWriteGate = null;
      gate.entered();
      await gate.releasePromise;
    }
    const order = savedOrders.find(row => row.clientOrderId === id);
    if (!order) return { success: false, reason: 'broker_order_already_retired' };
    Object.assign(order, structuredClone(fields));
    return { success: true };
  },
};
const config = {
  getInternalsFileValue(key) {
    if (key === 'executionPolicy.orderExecutor.fillLifecycleQuantityTolerance') return 1e-8;
    if (key === 'broker.alpacaOrder.timeInForce') return 'day';
    assert.fail('Unexpected config: ' + key);
  },
};
class FeeModel {
  calculateOrderFee() { return 0; }
}
const OrderExecutor = loadPinned('core/OrderExecutor.js', {
  crypto,
  './StateManager': { getInstance: () => stateManager },
  '../foundation/ConfigLoader': config,
  '../foundation/MarketCalendar': marketCalendar,
  './ExitContractManager': {},
  '../brokers/BrokerRegistry': {},
  '../ogz-meta/claudito-logger': {},
  './UnifiedPatternMemory': {},
  './TraceSpine': { emitTrace() {}, createTraceId: () => 'fixture-trace' },
  './TradeNarrator': {},
  './FeeModel': FeeModel,
  './dto/ExitContractOwnership': {},
  './PolicyBuilder': {},
  './IndicatorCalculator': {},
  './PositionEffect': {},
});

const creation = Date.parse('2026-12-15T15:00:00.000Z');
const calendar = marketCalendar.getInstance();
const lifetime = {
  ...AlpacaAdapter.prototype.getLimitPriceRules.call({ toBrokerSymbol: x => x }, 'TSLA', 100).orderLifetime,
  sessionDate: calendar.getNYTimeParts(new Date(creation)).date,
  timeZone: calendar.timezone, regularOpenMinute: calendar.sessions.regular.start,
  regularCloseMinute: calendar.getMarketPhase(new Date(creation)).rthCloseMinute,
  calendarSource: 'foundation/MarketCalendar',
};
const order = () => ({
  clientOrderId: 'fixture-limit', orderId: 'SIM_fixture-limit', symbol: 'TSLA', side: 'buy',
  brokerId: 'alpaca', accountId: 'fixture-paper', requestedQuantity: 2, quantityUnit: 'shares',
  context: { decision: { action: 'BUY', decisionId: 'fixture-decision' },
    entryPlan: { orderType: 'limit', limitPrice: 100, sizeUsd: 200 },
    executionScope: { brokerId: 'alpaca', accountId: 'fixture-paper' }, price: 103 },
  lifetime: { ...lifetime }, feeModel: {}, createdAtMs: creation, status: 'open', settled: false, simulated: true,
  appliedQuantity: 0, appliedNotional: 0, appliedFee: 0, receipts: [],
});
const touchingCandle = { symbol: 'TSLA', brokerId: 'alpaca', timeframe: '1m',
  t: creation + 60000, etime: creation + 120000, o: 103, h: 105, l: 99, c: 104 };
const followingCandle = { ...touchingCandle, t: creation + 120000,
  etime: creation + 180000, o: 104, h: 106, l: 103, c: 105 };
let accountingCalls = 0;
function executor() {
  const instance = new OrderExecutor({ backtestMode: true, paperTrading: true,
    orderRouter: { normalizeSymbol: symbol => symbol } });
  // This accounting double records the exact real reconciliation fill request.
  // It deliberately does not claim StateManager/applyFill or journal coverage.
  instance._completeTradeExecution = async (_context, fill) => {
    accountingCalls++;
    await stateManager.updateBrokerOrder(fill.brokerExecution.clientOrderId, {
      appliedQuantity: fill.brokerExecution.cumulativeQuantity,
      appliedNotional: fill.brokerExecution.cumulativeNotional,
    });
    return { success: true };
  };
  return instance;
}

async function run() {
  savedOrders = [order()];
  let instance = executor();
  await instance.reconcileBrokerOrders({ symbol: 'TSLA', candle: touchingCandle });
  assert.equal(savedOrders[0].settled, true);
  assert.equal(savedOrders[0].appliedQuantity, 2);
  receipts.push({ case: 'serial_touch_control', fillQuantity: savedOrders[0].appliedQuantity,
    fillNotional: savedOrders[0].appliedNotional, settled: savedOrders[0].settled });

  savedOrders = [order()];
  accountingCalls = 0;
  instance = executor();
  let releaseWrite;
  let enteredWrite;
  const writing = new Promise(resolve => { enteredWrite = resolve; });
  const releasePromise = new Promise(resolve => { releaseWrite = resolve; });
  firstWriteGate = { entered: enteredWrite, releasePromise };
  const timerReconciliation = instance.reconcileBrokerOrders();
  await writing;
  assert.equal(instance.brokerOrderWork.has('fixture-limit'), true);
  const touchWork = instance.reconcileBrokerOrders({ symbol: 'TSLA', candle: touchingCandle });
  const followingWork = instance.reconcileBrokerOrders({ symbol: 'TSLA', candle: followingCandle });
  releaseWrite();
  await Promise.all([timerReconciliation, touchWork, followingWork]);
  await instance.reconcileBrokerOrders();
  assert.equal(accountingCalls, 1);
  assert.equal(savedOrders[0].settled, true);
  assert.equal(savedOrders[0].appliedQuantity, 2);
  assert.equal(savedOrders[0].appliedNotional, 200);
  assert.equal(instance.brokerOrderWork.size, 0);
  receipts.push({ case: 'touch_and_following_candle_queue_behind_timer', accountingCalls,
    settled: savedOrders[0].settled, appliedQuantity: savedOrders[0].appliedQuantity,
    appliedNotional: savedOrders[0].appliedNotional, remainingWorkers: instance.brokerOrderWork.size });

  savedOrders = [order()]; accountingCalls = 0; instance = executor();
  let releaseCancelWrite, enteredCancelWrite;
  const cancellationWriting = new Promise(resolve => { enteredCancelWrite = resolve; });
  firstWriteGate = { entered: enteredCancelWrite,
    releasePromise: new Promise(resolve => { releaseCancelWrite = resolve; }) };
  const cancellationTimer = instance.reconcileBrokerOrders();
  await cancellationWriting;
  const cancellation = instance.reconcileBrokerOrders({ cancelEntry: true });
  await Promise.resolve();
  releaseCancelWrite();
  await Promise.all([cancellationTimer, cancellation]);
  assert.equal(savedOrders[0].settled, true);
  assert.equal(savedOrders[0].status, 'canceled');
  assert.equal(accountingCalls, 0);
  assert.equal(instance.brokerOrderWork.size, 0);
  receipts.push({ case: 'cancel_while_timer_active', status: savedOrders[0].status,
    settled: savedOrders[0].settled, accountingCalls });
  console.log('ENTRY_WORKER_RECEIPT ' + JSON.stringify({ tree: pack.tree,
    sources: pack.sha256, assertions: 'passed', receipts }));
}
run().catch(error => { console.error(error.stack); process.exitCode = 1; });
