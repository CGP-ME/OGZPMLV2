'use strict';

// Independent, disposable dependency-boundary fixture. Whole pinned modules are
// evaluated unchanged; state persistence, accounting, and HTTP are named doubles.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const pack = JSON.parse(fs.readFileSync(path.join(__dirname, 'candidate-sources.json'), 'utf8'));
assert.equal(pack.tree, '6b77c783ce8b18af53a49fc1f74d91c834192df5');
assert.equal(pack.sha256['core/OrderExecutor.js'], 'cccc1b111d42ea4bacd03bd63e9aee58f78563a9a08405786d20d4f032bb7108');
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
const order = () => ({
  clientOrderId: 'fixture-limit', orderId: 'SIM_fixture-limit', symbol: 'TSLA', side: 'buy',
  brokerId: 'alpaca', accountId: 'fixture-paper', requestedQuantity: 2, quantityUnit: 'shares',
  context: { decision: { action: 'BUY', decisionId: 'fixture-decision' },
    entryPlan: { orderType: 'limit', limitPrice: 100, sizeUsd: 200 },
    executionScope: { brokerId: 'alpaca', accountId: 'fixture-paper' }, price: 103 },
  feeModel: {}, createdAtMs: creation, status: 'open', settled: false, simulated: true,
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
  const candleResults = await instance.reconcileBrokerOrders({ symbol: 'TSLA', candle: touchingCandle });
  assert.deepEqual(candleResults, []);
  releaseWrite();
  await timerReconciliation;
  await instance.reconcileBrokerOrders({ symbol: 'TSLA', candle: followingCandle });
  await instance.reconcileBrokerOrders();
  assert.equal(accountingCalls, 0);
  assert.equal(savedOrders[0].settled, false);
  assert.equal(savedOrders[0].appliedQuantity, 0);
  receipts.push({ case: 'touch_during_timer_write_is_lost', candleResults,
    laterReconciliations: 2, accountingCalls, status: savedOrders[0].status,
    settled: savedOrders[0].settled, appliedQuantity: savedOrders[0].appliedQuantity });

  const Fvg = loadPinned('modules/FairValueGapDetector.js', {
    '../core/CandleHelper': { c: c => c.c, o: c => c.o, h: c => c.h,
      l: c => c.l, v: c => c.v, t: c => c.t },
  });
  const detector = new Fvg({ minFVGPercent: 0.01, maxFVGPercent: 2 });
  const gap = { direction: 'bullish', gapHigh: 100.02, gapLow: 99.99,
    midpoint: (100.02 + 99.99) / 2, firstCandleLow: 99.5, firstCandleHigh: 99.99 };
  const levels = detector.calculateLevels(gap, 'middle', 0.05, 2);
  assert.ok(levels);
  assert.equal(levels.entry, 100.005);
  let requestBody;
  const Alpaca = loadPinned('brokers/AlpacaAdapter.js', {
    '../foundation/IBrokerAdapter': class {},
    axios: { async post(_url, body) { requestBody = structuredClone(body); return { data: { fixture: true } }; } },
    '../foundation/ConfigLoader': config,
    ws: class {},
    '../foundation/ResilientWebSocket': class {},
    '../core/AuthFailureGuard': {},
    '../core/TraceSpine': {},
  });
  const adapter = Object.create(Alpaca.prototype);
  adapter.baseUrl = 'https://fixture.invalid';
  adapter._authHeaders = () => ({});
  adapter.toBrokerSymbol = symbol => symbol;
  adapter._orderEvidence = data => data;
  await adapter.placeBuyOrder('TSLA', 2, levels.entry, { clientOrderId: 'fixture-price' });
  assert.equal(requestBody.type, 'limit');
  assert.equal(requestBody.limit_price, '100.005');
  receipts.push({ case: 'supported_middle_entry_produces_subpenny_request',
    level: levels.entry, requestBody, actualNetworkCalls: 0,
    outcome: 'request bytes verified; venue rejection established separately from official documentation' });
  console.log('INDEPENDENT_ORB_REVIEW_RESULT ' + JSON.stringify({ tree: pack.tree,
    sources: pack.sha256, assertions: 'passed', receipts }));
}
run().catch(error => { console.error(error.stack); process.exitCode = 1; });
