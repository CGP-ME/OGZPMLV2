'use strict';

// Exact production method boundaries only. External venue replies, state-file
// writes, and final position accounting are explicit fixture boundaries.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const acorn = require('acorn');
require(path.join(process.cwd(), 'test/helpers/require-isolation.cjs'))();
const pinned = require('./pinned-source.json');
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

async function main() {
  const traces = [];
  const submissions = [];
  const applied = [];
  const reported = [];
  const fixedTime = Date.parse('2026-12-16T15:00:00Z');
  const stateManager = Object.assign({
    state: { brokerOrders: {} },
    acquireLock: async () => undefined,
    releaseLock: () => undefined,
    _applyStateUpdatesLocked(updates) { Object.assign(this.state, structuredClone(updates)); return { success: true }; },
  }, exactMethods('core/StateManager.js', ['getBrokerOrders', 'saveBrokerOrder', 'updateBrokerOrder', '_brokerExecutionUpdates']));
  const alpaca = Object.assign({
    getBrokerName: () => 'alpaca', toBrokerSymbol: value => value,
    getAccountIdentity: () => ({ brokerId: 'alpaca', accountId: 'fixture-account' }),
    executionEvidenceVersion: 1,
  }, exactMethods('brokers/AlpacaAdapter.js', ['getLimitPriceRules']));
  const kraken = Object.assign({
    getBrokerName: () => 'kraken',
    kraken: { assetPairs: new Map([['XXBTZUSD', { tick_size: '0.1', pair_decimals: 1 }],
      ['SHIBUSD', { tick_size: '0.00000001', pair_decimals: 8 }]]) },
  }, exactMethods('brokers/KrakenIBrokerAdapter.js', ['getLimitPriceRules'], registry));
  const router = Object.assign({
    symbolToAdapter: new Map([['TSLA', alpaca], ['BTC-USD', kraken], ['SHIB-USD', kraken]]),
  }, exactMethods('core/OrderRouter.js', ['resolveLimitPrice', '_normalizeBrokerName', 'getBrokerForSymbol',
    'normalizeSymbol', 'sendOrder', 'executionOrderOwner', 'getExecutionOrder', 'cancelExecutionOrder'], {},
    ['priceDecimal', 'priceDecimalText']));
  const priceCases = [];
  for (const item of [
    { symbol: 'TSLA', brokerId: 'alpaca', side: 'buy', requestedLimitPrice: 279.345, expected: '279.34' },
    { symbol: 'TSLA', brokerId: 'alpaca', side: 'sell', requestedLimitPrice: 279.345, expected: '279.35' },
    { symbol: 'TSLA', brokerId: 'alpaca', side: 'buy', requestedLimitPrice: 128.17, expected: '128.17' },
    { symbol: 'TSLA', brokerId: 'alpaca', side: 'sell', requestedLimitPrice: 0.99995, expected: '1.00' },
    { symbol: 'TSLA', brokerId: 'alpaca', side: 'buy', requestedLimitPrice: 0.99995, expected: '0.9999' },
    { symbol: 'BTC-USD', brokerId: 'kraken', side: 'buy', requestedLimitPrice: 96340.59, expected: '96340.5' },
    { symbol: 'BTC-USD', brokerId: 'kraken', side: 'sell', requestedLimitPrice: 96340.59, expected: '96340.6' },
    { symbol: 'SHIB-USD', brokerId: 'kraken', side: 'buy', requestedLimitPrice: 0.000017235, expected: '0.00001723' },
  ]) {
    const result = router.resolveLimitPrice(item);
    assert.equal(result.available, true);
    assert.equal(result.limitPriceText, item.expected);
    assert.ok(item.side === 'buy' ? result.limitPrice <= item.requestedLimitPrice : result.limitPrice >= item.requestedLimitPrice);
    priceCases.push(result);
  }
  const missingMetadata = router.resolveLimitPrice({ symbol: 'BTC-USD', brokerId: 'kraken', side: 'buy', requestedLimitPrice: 100 });
  assert.equal(missingMetadata.available, true);
  kraken.kraken.assetPairs.clear();
  const missingRules = router.resolveLimitPrice({ symbol: 'BTC-USD', brokerId: 'kraken', side: 'buy', requestedLimitPrice: 100 });
  assert.equal(missingRules.available, false);
  assert.equal(missingRules.reason, 'kraken_pair_metadata_unavailable');
  const badScope = router.resolveLimitPrice({ symbol: 'TSLA', brokerId: 'kraken', side: 'buy', requestedLimitPrice: 100 });
  assert.equal(badScope.reason, 'limit_price_broker_scope_mismatch');

  let nativeEvidence;
  alpaca.getOrderStatus = async () => structuredClone(nativeEvidence);
  const venueSubmit = side => async (symbol, amount, price, options) => {
    submissions.push({ side, symbol, amount, price, clientOrderId: options.clientOrderId });
    nativeEvidence = { available: true, orderId: 'fixture-native-order', clientOrderId: options.clientOrderId,
      symbol, side, orderQuantity: amount, filledAmount: 0, filledNotional: 0,
      status: 'open', terminal: false, eventTimeMs: fixedTime, observedAtMs: fixedTime,
      evidenceSource: 'fixture_native_venue' };
    return { success: true, orderId: nativeEvidence.orderId };
  };
  alpaca.placeBuyOrder = venueSubmit('buy');
  alpaca.placeSellOrder = venueSubmit('sell');
  const executor = Object.assign({
    brokerOrderWork: new Map(),
    ctx: { backtestMode: true, paperTrading: false, orderRouter: router,
      runner: { journalBridge: { recordEntry: trade => { reported.push(structuredClone(trade)); return { journalRecorded: true }; } } } },
  }, exactMethods('core/OrderExecutor.js', ['_isEntryAction', '_submitBrokerExecution', '_submitSimulatedLimit',
    '_simulatedLimitEvidence', '_reconcileBrokerExecution', 'reconcileBrokerOrders',
    '_executionEvidenceIssue', '_recordBrokerExecutionReceipts', '_recordBrokerExecutionUnavailable',
    '_resolveExecutedEntryPlan', '_webhookExecutionBlockReason', '_webhookQuantityBlockReason'],
    { stateManager, ConfigLoader, FeeModel, randomUUID: crypto.randomUUID,
      emitTrace: (_ctx, event, fields) => traces.push({ event, fields }) }));
  // Final fill/accounting boundary: record the exact context/result supplied by
  // the real reconciler and use its real entry-plan and order-progress writers.
  // This is not a real StateManager.openPosition or persisted account ledger.
  executor._completeTradeExecution = async (context, result) => {
    const entryPlan = executor._resolveExecutedEntryPlan(context.entryPlan, result);
    const row = { clientOrderId: result.brokerExecution.clientOrderId, price: context.price,
      replayTimestamp: context.replayTimestamp, amount: entryPlan.sizeUsd,
      quantity: entryPlan.orderQuantity, simulated: result.brokerExecution.simulated,
      brokerFillConfirmed: result.brokerFillConfirmed, eventTimeMs: result.brokerExecution.eventTimeMs,
      cumulativeFee: result.brokerExecution.cumulativeFee };
    applied.push(row);
    Object.assign(stateManager.state, stateManager._brokerExecutionUpdates(result.brokerExecution,
      { type: 'entry', trade: row }));
    return { success: true, fixtureAccountingBoundary: true };
  };
  function makeContext(side, limitPrice, currentPrice, createdAt = fixedTime) {
    const plan = { side, orderType: 'limit', limitPrice, orderQuantity: 10,
      quantityUnit: 'shares', sizeUsd: 10 * limitPrice, symbol: 'TSLA',
      limitPriceResolution: router.resolveLimitPrice({ symbol: 'TSLA', side,
        requestedLimitPrice: limitPrice, brokerId: 'alpaca' }) };
    return { symbol: 'TSLA', replayTimestamp: createdAt, price: currentPrice,
      executionScope: { brokerId: 'alpaca', accountId: 'fixture-account', executionMode: 'backtest',
        assetClass: 'stocks', timeframe: '1m' },
      entryPlan: plan, exitPlan: null, exitIntent: null,
      decision: { action: side === 'buy' ? 'BUY' : 'SELL_SHORT', decisionId: `fixture-${side}-${createdAt}` },
      traceId: 'fixture-trace', signalId: 'fixture-signal' };
  }
  const nativeContext = makeContext('buy', 99.12, 101);
  nativeContext.executionScope.executionMode = 'live';
  await executor._submitBrokerExecution(nativeContext, nativeContext.entryPlan);
  assert.equal(submissions[0].price, '99.12');
  assert.equal(submissions[0].amount, 10);
  assert.equal(applied.length, 0);
  Object.assign(nativeEvidence, { filledAmount: 4, filledNotional: 392, status: 'partially_filled' });
  await executor.reconcileBrokerOrders();
  assert.equal(applied.at(-1).price, 98);
  assert.equal(applied.at(-1).quantity, 4);
  assert.equal(applied.at(-1).brokerFillConfirmed, true);
  Object.assign(nativeEvidence, { filledAmount: 10, filledNotional: 974, status: 'filled', terminal: true });
  await executor.reconcileBrokerOrders();
  assert.equal(applied.at(-1).price, 97);
  assert.equal(applied.at(-1).quantity, 6);
  const nativeApplyCount = applied.length;
  await executor.reconcileBrokerOrders();
  assert.equal(applied.length, nativeApplyCount);
  assert.equal(stateManager.getBrokerOrders().length, 0);

  const resting = makeContext('buy', 100, 102);
  const accepted = await executor._submitSimulatedLimit(resting, resting.entryPlan);
  assert.equal(accepted.pending, true);
  const pending = stateManager.getBrokerOrders()[0];
  const noFillBefore = applied.length;
  const candle = { symbol: 'TSLA', brokerId: 'alpaca', timeframe: '1m',
    t: fixedTime, etime: fixedTime + 60000, o: 99, h: 103, l: 98, c: 102 };
  await executor.reconcileBrokerOrders({ symbol: 'TSLA', candle: { ...candle, t: fixedTime - 60000 } });
  assert.equal(applied.length, noFillBefore);
  await executor.reconcileBrokerOrders({ symbol: 'TSLA', candle: { ...candle, symbol: 'NVDA' } });
  assert.equal(applied.length, noFillBefore);
  let releasePoll;
  const busyPoll = new Promise(resolve => { releasePoll = resolve; });
  executor.brokerOrderWork.set(pending.clientOrderId, busyPoll);
  const queuedCandle = executor.reconcileBrokerOrders({ symbol: 'TSLA', candle });
  const joinedPoll = executor.reconcileBrokerOrders();
  await Promise.resolve();
  assert.equal(applied.length, noFillBefore);
  releasePoll({ success: false, pending: true });
  await Promise.all([queuedCandle, joinedPoll]);
  assert.equal(applied.length, noFillBefore + 1);
  assert.equal(applied.at(-1).price, 99);
  assert.equal(applied.at(-1).replayTimestamp, candle.etime);
  assert.equal(applied.at(-1).brokerFillConfirmed, false);
  assert.equal(applied.at(-1).simulated, true);
  await executor.reconcileBrokerOrders({ symbol: 'TSLA', candle });
  assert.equal(applied.length, noFillBefore + 1);
  assert.equal(executor.brokerOrderWork.size, 0);

  const short = makeContext('sell', 105, 103, fixedTime + 120000);
  await executor._submitSimulatedLimit(short, short.entryPlan);
  await executor.reconcileBrokerOrders({ symbol: 'TSLA', candle: { ...candle,
    t: fixedTime + 120000, etime: fixedTime + 180000, o: 106, h: 107, l: 103, c: 104 } });
  assert.equal(applied.at(-1).price, 106);
  const beforeCancel = applied.length;
  const cancelContext = makeContext('buy', 95, 102, fixedTime + 240000);
  await executor._submitSimulatedLimit(cancelContext, cancelContext.entryPlan);
  await executor.reconcileBrokerOrders({ symbol: 'TSLA', cancelEntry: true });
  assert.equal(applied.length, beforeCancel);
  assert.equal(stateManager.getBrokerOrders().length, 0);
  const immediate = makeContext('buy', 100, 99, fixedTime + 300000);
  await executor._submitSimulatedLimit(immediate, immediate.entryPlan);
  assert.equal(applied.at(-1).price, 99);
  assert.equal(applied.at(-1).eventTimeMs, fixedTime + 300000);

  // Observe the venue DAY lifecycle across supplied trading dates. The native
  // Alpaca producer uses the pinned day time-in-force configuration.
  const dayContext = makeContext('buy', 95, 102, fixedTime + 360000);
  await executor._submitSimulatedLimit(dayContext, dayContext.entryPlan);
  const beforeDayBoundary = applied.length;
  await executor.reconcileBrokerOrders({ symbol: 'TSLA', candle: { ...candle,
    t: fixedTime + 5 * 60 * 60000, etime: fixedTime + 5 * 60 * 60000 + 60000,
    o: 102, h: 103, l: 101, c: 102 } });
  assert.equal(applied.length, beforeDayBoundary);
  const retainedLateSameDay = stateManager.getBrokerOrders().filter(order => !order.settled).length;
  await executor.reconcileBrokerOrders({ symbol: 'TSLA', candle: { ...candle,
    t: fixedTime + 24 * 60 * 60000, etime: fixedTime + 24 * 60 * 60000 + 60000,
    o: 94, h: 97, l: 93, c: 96 } });
  const dayOrderNextSession = { nativeAlpacaTimeInForce: internals.broker.alpacaOrder.timeInForce,
    retainedLateSameDay, additionalFills: applied.length - beforeDayBoundary,
    nextSessionFill: structuredClone(applied.at(-1)) };
  assert.equal(dayOrderNextSession.additionalFills, 1);
  executor.ctx.webhookAdapter = { dryRun: false };
  assert.equal(executor._webhookExecutionBlockReason(resting.entryPlan, 'BUY'),
    'webhook_limit_execution_evidence_unavailable');

  console.log(JSON.stringify({ candidate: pinned.candidate, sourceSha256: pinned.sha256,
    boundaries: { exactPriceRules: true, exactNativeSubmissionAndReconciliation: true,
      exactSimulatedLifecycleAndWorkerQueue: true, stateFilePersistence: false,
      fullSelectorExecution: false, fullPositionAccounting: false, realBrokerCalls: false },
    priceCases, missingRules, badScope, submissions, applied, reported, traces, dayOrderNextSession,
    remainingOrders: stateManager.getBrokerOrders(), workerCount: executor.brokerOrderWork.size }, null, 2));
}

main().catch(error => { console.error(error.stack); process.exitCode = 1; });
