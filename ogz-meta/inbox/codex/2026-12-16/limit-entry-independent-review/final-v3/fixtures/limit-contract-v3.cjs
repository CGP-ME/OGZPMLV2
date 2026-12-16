'use strict';

// Exact production method boundaries only. External venue replies, state-file
// writes, and final position accounting are explicit fixture boundaries.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const acorn = require('acorn');
require(path.join(process.cwd(), 'test/helpers/require-isolation.cjs'))();
const pinned = require('./pinned-source-v3.json');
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
  }, exactMethods('brokers/AlpacaAdapter.js', ['getLimitPriceRules'], { ConfigLoader }));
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
    submissions.push({ side, symbol, amount, price, clientOrderId: options.clientOrderId, timeInForce: options.timeInForce });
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
    { stateManager, ConfigLoader, FeeModel, getMarketCalendar, randomUUID: crypto.randomUUID,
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
  assert.equal(submissions[0].timeInForce, 'day');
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
  assert.equal(dayOrderNextSession.additionalFills, 0);
  assert.equal(stateManager.getBrokerOrders().length, 0);
  assert.ok(traces.some(item => item.event === 'BROKER_EXECUTION_RECONCILED' && item.fields.evidenceSource === 'simulated_limit_day_expiry'));
  await extraCases({ executor, stateManager, router, alpaca, kraken, traces, applied, makeContext, exactMethods, fixedTime });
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

async function extraCases({ executor, stateManager, router, alpaca, kraken, traces, applied, makeContext, exactMethods, fixedTime }) {
  const cases = [];
  const stamp = iso => Date.parse(iso);
  const nativeCandle = (start, end, prices = {}) => ({ symbol: 'TSLA', brokerId: 'alpaca', timeframe: '1m',
    t: stamp(start), etime: stamp(end), o: 101, h: 103, l: 100, c: 102, ...prices });
  async function submit(iso, side = 'buy', limit = 95, mark = 102) {
    assert.equal(stateManager.getBrokerOrders().length, 0, 'case starts with no unresolved order');
    const context = makeContext(side, limit, mark, stamp(iso));
    await executor._submitSimulatedLimit(context, context.entryPlan);
    const order = stateManager.getBrokerOrders()[0];
    assert.ok(order, 'expected a resting order');
    return order;
  }
  async function cancel() {
    await executor.reconcileBrokerOrders({ symbol: 'TSLA', cancelEntry: true });
    assert.equal(stateManager.getBrokerOrders().length, 0);
  }

  // Venue contract: use the real adapter request construction, stopping only at
  // its external request boundary. No HTTP client or broker is contacted.
  const alpacaWire = [];
  const wireAlpaca = Object.assign({ baseUrl: 'https://fixture.invalid', toBrokerSymbol: symbol => symbol,
    _authHeaders: () => ({}), _orderEvidence: data => data,
    _recordAuthFailureIfRelevant: () => assert.fail('unexpected adapter error'),
  }, exactMethods('brokers/AlpacaAdapter.js', ['placeBuyOrder', 'placeSellOrder', '_placeOrder'], {
    ConfigLoader, axios: { post: async (_url, data) => { alpacaWire.push(structuredClone(data)); return { data: { orderId: 'fixture-alpaca-wire' } }; } },
  }));
  await wireAlpaca.placeBuyOrder('TSLA', 10, '99.12', { clientOrderId: 'wire-day', timeInForce: 'day' });
  await wireAlpaca.placeSellOrder('TSLA', 10, '100.01', { clientOrderId: 'wire-short', timeInForce: 'day' });
  assert.deepEqual(alpacaWire.map(row => [row.type, row.limit_price, row.time_in_force, row.extended_hours]),
    [['limit', '99.12', 'day', undefined], ['limit', '100.01', 'day', undefined]]);
  const krakenWire = [];
  const transport = Object.assign({
    assetPairs: new Map([['XXBTZUSD', { lot_decimals: 8, ordermin: '0.00005' }]]),
    capabilities: { orderTypes: ['market', 'limit'] },
    normalizeKrakenWsPair: registry.normalizeAssetSymbol,
    isCanonicalDashboardSymbol: symbol => symbol === 'BTC-USD',
    convertToKrakenSymbol: () => 'XXBTZUSD',
    makePrivateRequest: async (endpoint, data) => { krakenWire.push({ endpoint, ...structuredClone(data) }); return { error: [], result: { txid: ['fixture-kraken-wire'] } }; },
  }, exactMethods('kraken_adapter_simple.js', ['validateOrder', 'placeOrder'], {
    recordKrakenAuthFailureIfRelevant: () => assert.fail('unexpected adapter error'),
  }));
  const wireKraken = Object.assign({ kraken: transport },
    exactMethods('brokers/KrakenIBrokerAdapter.js', ['placeBuyOrder', 'placeSellOrder']));
  await wireKraken.placeBuyOrder('BTC-USD', 0.01, '96340.5', { clientOrderId: 'wire-gtc', timeInForce: 'GTC' });
  assert.equal(krakenWire[0].ordertype, 'limit');
  assert.equal(krakenWire[0].price, '96340.5');
  assert.equal(krakenWire[0].timeinforce, undefined);
  cases.push({ case: 'venue_wire_contract', alpacaWire, krakenWire });

  let order = await submit('2026-12-18T22:00:00Z'); // Friday after the regular close.
  assert.equal(order.lifetime.sessionDate, '2026-12-21');
  const weekendLifetime = structuredClone(order.lifetime);
  let before = applied.length;
  await executor.reconcileBrokerOrders({ symbol: 'TSLA', candle: nativeCandle('2026-12-21T14:00:00Z', '2026-12-21T14:01:00Z', { o: 94, l: 93 }) });
  assert.equal(applied.length, before);
  stateManager.state = JSON.parse(JSON.stringify(stateManager.state));
  executor.brokerOrderWork = new Map();
  await executor.reconcileBrokerOrders({ symbol: 'TSLA', candle: nativeCandle('2026-12-21T14:30:00Z', '2026-12-21T14:31:00Z', { o: 94, l: 93 }) });
  assert.equal(applied.length, before + 1);
  assert.equal(applied.at(-1).price, 94);
  cases.push({ case: 'after_close_weekend_restart_premarket_then_open', lifetime: weekendLifetime, fill: applied.at(-1) });

  order = await submit('2026-11-25T22:00:00Z'); // Thanksgiving eve after close.
  assert.equal(order.lifetime.sessionDate, '2026-11-27');
  assert.equal(order.lifetime.regularCloseMinute, 780);
  const halfDayLifetime = structuredClone(order.lifetime);
  before = applied.length;
  const realNow = Date.now;
  try {
    Date.now = () => stamp('2026-11-27T18:10:00Z');
    await executor.reconcileBrokerOrders(); // Wall-clock poll must await closing-bar evidence.
    assert.equal(stateManager.getBrokerOrders().length, 1);
    await executor.reconcileBrokerOrders({ symbol: 'TSLA', candle: nativeCandle('2026-11-27T17:59:00Z', '2026-11-27T18:00:00Z', { o: 96, l: 94 }) });
  } finally { Date.now = realNow; }
  assert.equal(applied.length, before + 1);
  assert.equal(applied.at(-1).price, 95);
  cases.push({ case: 'holiday_half_day_delayed_final_bar', lifetime: halfDayLifetime, fill: applied.at(-1) });

  order = await submit('2026-11-27T17:00:00Z');
  before = applied.length;
  await executor.reconcileBrokerOrders({ symbol: 'TSLA', candle: nativeCandle('2026-11-27T17:59:00Z', '2026-11-27T18:00:00Z') });
  assert.equal(applied.length, before);
  assert.equal(stateManager.getBrokerOrders().length, 0);
  cases.push({ case: 'half_day_unfilled_expires', additionalFills: applied.length - before });

  order = await submit('2026-12-16T15:00:00Z');
  const storedLifetime = structuredClone(order.lifetime);
  delete stateManager.state.brokerOrders[order.clientOrderId].lifetime;
  const unavailable = await executor.reconcileBrokerOrders({ symbol: 'TSLA', candle: nativeCandle('2026-12-16T15:01:00Z', '2026-12-16T15:02:00Z', { o: 94, l: 93 }) });
  assert.equal(unavailable[0].reason, 'simulated_limit_lifetime_unavailable');
  assert.equal(stateManager.getBrokerOrders().length, 1);
  stateManager.state.brokerOrders[order.clientOrderId].lifetime = storedLifetime;
  await cancel();
  cases.push({ case: 'saved_missing_lifetime_refused', reason: unavailable[0].reason });

  // Saved terminal fill is retried without inventing a new fill from later bars.
  order = await submit('2026-12-16T15:10:00Z');
  const terminalBar = nativeCandle('2026-12-16T15:11:00Z', '2026-12-16T15:12:00Z', { o: 94, l: 93 });
  const terminalEvidence = executor._simulatedLimitEvidence(order, terminalBar, null);
  assert.equal(terminalEvidence.status, 'filled');
  await stateManager.updateBrokerOrder(order.clientOrderId, { evidence: terminalEvidence, status: 'filled' });
  stateManager.state = JSON.parse(JSON.stringify(stateManager.state));
  executor.brokerOrderWork = new Map();
  before = applied.length;
  await executor.reconcileBrokerOrders({ symbol: 'TSLA', cancelEntry: true });
  assert.equal(applied.length, before + 1);
  assert.equal(applied.at(-1).price, 94);
  assert.equal(applied.at(-1).eventTimeMs, terminalBar.etime);
  assert.equal(stateManager.getBrokerOrders().length, 0);
  cases.push({ case: 'saved_terminal_fill_survives_restart_cancel', fill: applied.at(-1) });

  kraken.kraken.assetPairs.set('XXBTZUSD', { tick_size: '0.1', pair_decimals: 1 });
  const gtc = makeContext('buy', 95, 102, fixedTime);
  gtc.symbol = 'BTC-USD';
  gtc.executionScope.brokerId = 'kraken';
  gtc.executionScope.assetClass = 'crypto';
  gtc.entryPlan.symbol = 'BTC-USD';
  gtc.entryPlan.quantityUnit = 'base';
  gtc.entryPlan.limitPriceResolution = router.resolveLimitPrice({ symbol: 'BTC-USD', brokerId: 'kraken', side: 'buy', requestedLimitPrice: 95 });
  await executor._submitSimulatedLimit(gtc, gtc.entryPlan);
  assert.equal(stateManager.getBrokerOrders()[0].lifetime.timeInForce, 'GTC');
  before = applied.length;
  await executor.reconcileBrokerOrders({ symbol: 'BTC-USD', candle: {
    ...nativeCandle('2026-12-19T02:00:00Z', '2026-12-19T02:01:00Z', { o: 94, l: 93 }), symbol: 'BTC-USD', brokerId: 'kraken',
  } });
  assert.equal(applied.length, before + 1);
  assert.equal(applied.at(-1).price, 94);
  cases.push({ case: 'kraken_gtc_retains_next_day_weekend_eligibility', fill: applied.at(-1) });

  // Completed native candle arrives before a session wind-down cancellation,
  // while an existing reconciliation worker still owns this order.
  order = await submit('2026-12-16T20:54:00Z');
  before = applied.length;
  let release;
  executor.brokerOrderWork.set(order.clientOrderId, new Promise(resolve => { release = resolve; }));
  const priorCompletedCandle = nativeCandle('2026-12-16T20:54:00Z', '2026-12-16T20:55:00Z', { o: 96, l: 94 });
  const queuedCandle = executor.reconcileBrokerOrders({ symbol: 'TSLA', candle: priorCompletedCandle });
  const laterCancellation = executor.reconcileBrokerOrders({ cancelEntry: true });
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(stateManager.getBrokerOrders()[0].cancelRequested, true);
  release({ success: false, pending: true });
  await Promise.all([queuedCandle, laterCancellation]);
  cases.push({ case: 'earlier_completed_touch_then_later_cancel_while_busy',
    candle: priorCompletedCandle, additionalFills: applied.length - before,
    finalPendingOrders: stateManager.getBrokerOrders().length,
    recentReconciliation: traces.filter(item => item.event === 'BROKER_EXECUTION_RECONCILED').slice(-2),
  });
  assert.equal(stateManager.getBrokerOrders().length, 0);
  console.log('EXTRA_CASES ' + JSON.stringify(cases, null, 2));
}

main().catch(error => { console.error(error.stack); process.exitCode = 1; });
