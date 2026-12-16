'use strict';

// Exact production method boundaries only. External venue replies, state-file
// writes, and final position accounting are explicit fixture boundaries.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const acorn = require('acorn');
require(path.join(process.cwd(), 'test/helpers/require-isolation.cjs'))();
const pinned = require('./pinned-source-v4.json');
for (const [filename, source] of Object.entries(pinned.sources)) {
  assert.equal(crypto.createHash('sha256').update(source).digest('hex'), pinned.sha256[filename], filename);
}
const settings = JSON.parse(pinned.sources['config/settings.json']);
const internals = JSON.parse(pinned.sources['config/internals.json']);
const at = (object, key) => key.split('.').reduce((value, part) => value[part], object);
const ConfigLoader = { get: key => at(settings, key), getInternalsFileValue: key => at(internals, key) };
function moduleText(filename, dependencies = {}) {
  const module = { exports: {} };
  new Function('module', 'exports', 'require', pinned.sources[filename])(
    module, module.exports, name => {
      assert.ok(Object.hasOwn(dependencies, name), `unprovided dependency ${filename}:${name}`);
      return dependencies[name];
    });
  return module.exports;
}
const registry = moduleText('core/AssetRegistry.js');
const getMarketCalendar = moduleText('foundation/MarketCalendar.js', { './ConfigLoader': ConfigLoader }).getInstance;
const FeeModel = moduleText('core/FeeModel.js', { '../foundation/ConfigLoader': ConfigLoader });
function exactMethods(filename, names, bindings = {}, functionNames = []) {
  const source = pinned.sources[filename];
  const ast = acorn.parse(source, { ecmaVersion: 'latest', sourceType: 'script' });
  const classNode = ast.body.find(node => node.type === 'ClassDeclaration');
  assert.ok(classNode, filename);
  const methods = names.map(name => {
    const method = classNode.body.body.find(node => node.type === 'MethodDefinition' && node.key.name === name);
    assert.ok(method, `${filename}:${name}`);
    return source.slice(method.start, method.end);
  });
  const declarations = functionNames.map(name => {
    const fn = ast.body.find(node => node.type === 'FunctionDeclaration' && node.id.name === name);
    assert.ok(fn, `${filename}:${name}`);
    return source.slice(fn.start, fn.end);
  });
  return new Function(...Object.keys(bindings), `${declarations.join('\n')}\nreturn {${methods.join(',\n')}};`)(...Object.values(bindings));
}

async function runCase(cancelWhileBusy) {
  const calls = [];
  const traces = [];
  const stateManager = Object.assign({
    state: { brokerOrders: {} }, acquireLock: async () => undefined, releaseLock: () => undefined,
    _applyStateUpdatesLocked(updates) { Object.assign(this.state, structuredClone(updates)); return { success: true }; },
  }, exactMethods('core/StateManager.js', ['getBrokerOrders', 'saveBrokerOrder', 'updateBrokerOrder', '_brokerExecutionUpdates']));
  const executor = Object.assign({ brokerOrderWork: new Map(),
    ctx: { backtestMode: false, paperTrading: true,
      orderRouter: { normalizeSymbol: value => value },
      runner: { journalBridge: { recordEntry: () => ({ journalRecorded: true }) } },
    },
  }, exactMethods('core/OrderExecutor.js', ['_isEntryAction', '_submitSimulatedLimit', '_simulatedLimitEvidence',
    '_reconcileBrokerExecution', 'reconcileBrokerOrders', '_executionEvidenceIssue',
    '_recordBrokerExecutionReceipts', '_recordBrokerExecutionUnavailable', '_resolveExecutedEntryPlan'],
    { stateManager, ConfigLoader, FeeModel, getMarketCalendar, randomUUID: crypto.randomUUID,
      emitTrace: (_ctx, event, fields) => traces.push({ event, fields }),
    }));
  executor._completeTradeExecution = async (context, result) => {
    calls.push({ price: context.price, quantity: result.orderQuantity, eventTimeMs: result.brokerExecution.eventTimeMs });
    Object.assign(stateManager.state, stateManager._brokerExecutionUpdates(result.brokerExecution, { type: 'entry', trade: calls.at(-1) }));
    return { success: true, fixtureAccountingBoundary: true };
  };
  const alpaca = Object.assign({ toBrokerSymbol: symbol => symbol },
    exactMethods('brokers/AlpacaAdapter.js', ['getLimitPriceRules'], { ConfigLoader }));
  const context = { symbol: 'TSLA', price: 102,
    executionScope: { brokerId: 'alpaca', accountId: 'fixture-account', executionMode: 'paper', assetClass: 'stocks', timeframe: '1m' },
    decision: { action: 'BUY', decisionId: 'fixture-morning-limit' }, traceId: 'fixture-race', signalId: 'fixture-race-signal',
    exitPlan: null, exitIntent: null,
    entryPlan: { symbol: 'TSLA', side: 'buy', orderType: 'limit', limitPrice: 95,
      orderQuantity: 10, quantityUnit: 'shares', sizeUsd: 950,
      limitPriceResolution: { ...alpaca.getLimitPriceRules('TSLA', 95), limitPrice: 95, limitPriceText: '95.00' },
    },
  };
  const actualNow = Date.now;
  const submittedAt = Date.parse('2026-12-16T15:00:00Z'); // 10:00 ET, before wind-down entry cutoff.
  const candle = { symbol: 'TSLA', brokerId: 'alpaca', timeframe: '1m',
    t: Date.parse('2026-12-16T20:54:00Z'), etime: Date.parse('2026-12-16T20:55:00Z'),
    o: 96, h: 103, l: 94, c: 102 };
  try {
    Date.now = () => submittedAt;
    const accepted = await executor._submitSimulatedLimit(context, context.entryPlan);
    assert.equal(accepted.pending, true);
    const order = stateManager.getBrokerOrders()[0];
    assert.equal(order.createdAtMs, submittedAt);
    assert.equal(order.context.executionScope.executionMode, 'paper');
    assert.equal(order.lifetime.sessionDate, '2026-12-16');
    const eligibleBeforeCancellation = executor._simulatedLimitEvidence(order, candle, null);
    assert.equal(eligibleBeforeCancellation.status, 'filled');
    assert.equal(eligibleBeforeCancellation.filledNotional, 950);
    let release;
    executor.brokerOrderWork.set(order.clientOrderId, new Promise(resolve => { release = resolve; }));
    Date.now = () => candle.etime + 1;
    const cancellationFirst = cancelWhileBusy === 'cancel_first';
    if (cancellationFirst) Date.now = () => candle.t - 100;
    const earlierCancel = cancellationFirst ? executor.reconcileBrokerOrders({ cancelEntry: true }) : null;
    Date.now = () => candle.etime + 1;
    const queuedCandle = executor.reconcileBrokerOrders({ symbol: 'TSLA', candle });
    Date.now = () => candle.etime + 100;
    const cancellation = earlierCancel || (cancelWhileBusy ? executor.reconcileBrokerOrders({ cancelEntry: true }) : Promise.resolve());
    await Promise.resolve();
    await Promise.resolve();
    const cancellationBeforeDrain = stateManager.getBrokerOrders()[0].cancelRequested === true;
    release({ success: false, pending: true });
    await Promise.all([queuedCandle, cancellation]);
    return { cancelWhileBusy, submittedAt, receivedCompletedCandleAt: candle.etime + 1,
      cancellationRequestedAt: cancellationFirst ? candle.t - 100 : cancelWhileBusy ? candle.etime + 100 : null,
      beforeWindDownEntryCutoff: true, cancellationBeforeDrain,
      candle, eligibleBeforeCancellation, accountingCalls: calls,
      pendingOrders: stateManager.getBrokerOrders(), workers: executor.brokerOrderWork.size,
      reconciliations: traces.filter(item => item.event === 'BROKER_EXECUTION_RECONCILED') };
  } finally { Date.now = actualNow; }
}

async function nativeCancellation() {
  const accountingCalls = [];
  let cancelCalls = 0;
  const stateManager = Object.assign({
    state: { brokerOrders: {} }, acquireLock: async () => undefined, releaseLock: () => undefined,
    _applyStateUpdatesLocked(updates) { Object.assign(this.state, structuredClone(updates)); return { success: true }; },
  }, exactMethods('core/StateManager.js', ['getBrokerOrders', 'saveBrokerOrder', 'updateBrokerOrder', '_brokerExecutionUpdates']));
  let announceRead;
  const firstReadStarted = new Promise(resolve => { announceRead = resolve; });
  let releaseRead;
  const firstRead = new Promise(resolve => { releaseRead = resolve; });
  const nativeEvidence = { available: true, clientOrderId: 'native-cancel-case', orderId: 'native-original-order',
    symbol: 'TSLA', brokerId: 'alpaca', accountId: 'fixture-account', side: 'buy', orderQuantity: 10,
    filledAmount: 4, filledNotional: 380, status: 'partially_filled', terminal: false,
    eventTimeMs: Date.parse('2026-12-16T20:55:00Z'), observedAtMs: Date.parse('2026-12-16T20:55:00Z'),
    evidenceSource: 'fixture_original_native_order' };
  let reads = 0;
  const executor = Object.assign({ brokerOrderWork: new Map(), ctx: { backtestMode: false, paperTrading: false,
    runner: { journalBridge: { recordEntry: () => ({ journalRecorded: true }) } },
    orderRouter: { normalizeSymbol: value => value,
      getExecutionOrder: async order => {
        assert.equal(order.clientOrderId, 'native-cancel-case');
        assert.equal(order.orderId, 'native-original-order');
        reads++;
        if (reads === 1) { announceRead(); await firstRead; }
        return structuredClone(nativeEvidence);
      },
      cancelExecutionOrder: async order => {
        assert.equal(order.orderId, 'native-original-order');
        cancelCalls++;
        Object.assign(nativeEvidence, { filledAmount: 6, filledNotional: 570, status: 'canceled', terminal: true });
        return { available: true };
      },
    },
  } }, exactMethods('core/OrderExecutor.js', ['_isEntryAction', '_reconcileBrokerExecution', 'reconcileBrokerOrders',
    '_executionEvidenceIssue', '_recordBrokerExecutionReceipts', '_recordBrokerExecutionUnavailable'],
    { stateManager, ConfigLoader, FeeModel, emitTrace: () => undefined }));
  executor._completeTradeExecution = async (context, result) => {
    accountingCalls.push({ price: context.price, quantity: result.orderQuantity, confirmed: result.brokerFillConfirmed });
    Object.assign(stateManager.state, stateManager._brokerExecutionUpdates(result.brokerExecution,
      { type: 'entry', trade: accountingCalls.at(-1) }));
    return { success: true, fixtureAccountingBoundary: true };
  };
  await stateManager.saveBrokerOrder({ clientOrderId: 'native-cancel-case', orderId: 'native-original-order',
    symbol: 'TSLA', brokerId: 'alpaca', accountId: 'fixture-account', side: 'buy', requestedQuantity: 10,
    quantityUnit: 'shares', status: 'accepted', settled: false, simulated: false,
    feeModel: FeeModel.fromTradingConfig(), appliedQuantity: 0, appliedNotional: 0, appliedFee: 0, receipts: [],
    context: { symbol: 'TSLA', price: 102, decision: { action: 'BUY', decisionId: 'native-fixture-decision' },
      entryPlan: { orderType: 'limit', limitPrice: 95, orderQuantity: 10, sizeUsd: 950, quantityUnit: 'shares' },
      exitPlan: null, traceId: 'native-fixture-trace', signalId: 'native-fixture-signal' },
  });
  const poll = executor.reconcileBrokerOrders();
  await firstReadStarted;
  const cancellation = executor.reconcileBrokerOrders({ cancelEntry: true });
  releaseRead();
  await Promise.all([poll, cancellation]);
  return { cancelCalls, reads, accountingCalls, pendingOrders: stateManager.getBrokerOrders(), workers: executor.brokerOrderWork.size };
}

(async () => {
  const control = await runCase(false);
  const laterCancel = await runCase(true);
  const earlierCancel = await runCase('cancel_first');
  const native = await nativeCancellation();
  assert.equal(control.accountingCalls.length, 1);
  assert.equal(control.accountingCalls[0].price, 95);
  assert.equal(laterCancel.accountingCalls.length, 1);
  assert.equal(laterCancel.accountingCalls[0].price, 95);
  assert.equal(laterCancel.cancellationBeforeDrain, false);
  assert.equal(earlierCancel.accountingCalls.length, 0);
  assert.equal(earlierCancel.pendingOrders.length, 0);
  assert.equal(native.cancelCalls, 1);
  assert.deepEqual(native.accountingCalls.map(row => row.quantity), [4, 2]);
  assert.equal(native.pendingOrders.length, 0);
  assert.equal(laterCancel.pendingOrders.length, 0);
  assert.equal(laterCancel.workers, 0);
  console.log(JSON.stringify({ candidate: pinned.candidate, orderExecutorSha256: pinned.sha256['core/OrderExecutor.js'],
    boundary: 'real paper-mode submission/evidence/reconciler/order-state methods; deliberately delayed existing worker; fixture accounting callback; no broker/state-file/runtime operations',
    control, laterCancel, earlierCancel, native }, null, 2));
})().catch(error => { console.error(error.stack); process.exitCode = 1; });

