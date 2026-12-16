'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { EventEmitter } = require('node:events');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const pin = require('./source-pin.json');
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
for (const [name, expected] of Object.entries(pin.files)) {
  assert.equal(hash(fs.readFileSync(path.join(root, name))), expected.sha256, `source changed: ${name}`);
}
require(path.join(root, 'test/fixtures/canonical-config-snapshot'))();
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
const { StateManager } = require(path.join(root, 'core/StateManager'));
const SessionRouter = require(path.join(root, 'core/SessionRouter'));
const TransitionStore = require(path.join(root, 'core/session-router/TransitionStore'));
const observations = [];
const clone = value => JSON.parse(JSON.stringify(value));
const stockSymbols = ['TSLA', 'NVDA', 'COIN', 'MARA', 'RIOT'];
let activeCase = null;

function scope(session, symbol, timeframe = '15m') {
  const brokerId = session === 'stocks' ? 'alpaca' : 'kraken';
  return { symbol, timeframe, brokerId, accountId: `synthetic-${brokerId}-account`,
    accountIdSource: 'broker:synthetic-fixture', assetClass: session, executionMode: 'paper' };
}

function protectedState(state) {
  return clone({ activeTrades: [...state.get('activeTrades')], brokerOrders: state.getBrokerOrders(),
    symbolEntryHalts: state.get('symbolEntryHalts'), closedTrades: state.get('closedTrades'),
    balance: state.get('balance'), totalBalance: state.get('totalBalance'), position: state.get('position') });
}

function readOrEmpty(filename) {
  return fs.existsSync(filename) ? fs.readFileSync(filename) : Buffer.alloc(0);
}

async function runCase({ name, recovery = true, pendingOrder = false,
  mismatchAccount = false, unresolvedIntent = false, wrongPriorOwner = false }) {
  activeCase = name;
  // Deliberately outside RTH: successful startup must recover stocks despite
  // the clock choosing crypto. No current market mark is supplied.
  const now = Date.parse('2026-12-16T03:00:00Z');
  const state = new StateManager();
  assert.equal(state.initializeFreshState(10000, { source: 'synthetic_nonflat_recovery' }).success, true);
  for (const item of [
    { symbol: 'NVDA', direction: 'short', action: 'SELL_SHORT', price: 100, quantity: 2, timeframe: '15m' },
    { symbol: 'RIOT', direction: 'long', action: 'BUY', price: 10, quantity: 12, timeframe: '5m' },
  ]) {
    const saved = await state.openPosition(item.price * item.quantity, item.price, {
      ...scope('stocks', item.symbol, item.timeframe), orderId: `${name}-${item.symbol}`,
      action: item.action, direction: item.direction, entryStrategy: 'synthetic-preserved-owner',
      executionRoute: 'simulated', entryOrderQuantity: item.quantity, remainingOrderQuantity: item.quantity,
      entryOrderQuantityUnit: 'shares', remainingOrderQuantityUnit: 'shares',
      transitionId: `${name}-prior-stock-activation`, epoch: 10,
      exitContract: { useStructuralExits: false, stopLossPercent: -1, takeProfitPercent: 1 },
    });
    assert.equal(saved.success, true, JSON.stringify(saved));
  }
  if (pendingOrder) {
    const saved = await state.saveBrokerOrder({ clientOrderId: `${name}-resting-order`, orderId: null,
      simulated: true, brokerId: 'alpaca', accountId: 'synthetic-alpaca-account', symbol: 'TSLA',
      side: 'buy', requestedQuantity: 1, appliedQuantity: 0, appliedNotional: 0, appliedFee: 0,
      settled: false, receipts: [], context: { executionRoute: 'simulated',
        executionScope: scope('stocks', 'TSLA'), entryPlan: { sizeUsd: 100 }, decision: { action: 'BUY' } } });
    assert.equal(saved.success, true, JSON.stringify(saved));
  }
  for (const symbol of ['COIN', 'MARA']) {
    const halted = await state.haltSymbol(symbol, 'Synthetic preserved native feed hold', {
      code: 'native_feed_unavailable', source: 'native_feed_watchdog', timeframe: '1m',
      brokerId: 'alpaca', accountId: 'synthetic-alpaca-account', executionMode: 'paper' });
    assert.equal(halted.success, true, JSON.stringify(halted));
  }
  assert.equal((await state.pauseTrading('SessionRouter wind-down: synthetic saved hold', {
    source: 'session_router_wind_down', recoverable: true, scope: scope('stocks', 'TSLA'),
  })).success, true);
  const saved = state.save();
  assert.equal(saved.success, true);
  const restored = new StateManager();
  const before = protectedState(restored);
  assert.equal(before.activeTrades.length, 2);
  assert.equal(before.brokerOrders.length, pendingOrder ? 1 : 0);
  assert.deepEqual(Object.keys(before.symbolEntryHalts).sort(), ['COIN', 'MARA']);

  const store = new TransitionStore({ dir: fs.mkdtempSync(path.join(os.tmpdir(), 'nonflat-recovery-')),
    clock: () => now, staleLockMs: ConfigLoader.get('internals.sessionRouter.transitionStoreStaleLockMs') });
  const priorOwner = wrongPriorOwner ? 'crypto' : 'stocks';
  store.recordTransitionEvent('SESSION_TARGET_ACTIVATED', { epoch: 10,
    transitionId: `${name}-prior-activation`, from: 'startup', to: priorOwner, activeSession: priorOwner,
    runtimeScope: scope(priorOwner, priorOwner === 'stocks' ? 'TSLA' : 'BTC-USD') });
  const recorded = store.recordBrokerIntent({ transitionId: `${name}-prior-activation`, epoch: 10,
    from: 'startup', to: 'stocks', brokerId: 'alpaca', accountId: 'synthetic-alpaca-account',
    executionMode: 'paper', action: 'subscribe_candles', symbol: 'NVDA', timeframe: '15m' });
  if (!unresolvedIntent) store.commitBrokerIntent(recorded.intentId, { syntheticEvidence: 'subscription completed' });
  store.recordTransitionEvent('SESSION_FAILED_SAFE', { epoch: 11, transitionId: `${name}-failed-start`,
    from: 'startup', to: 'crypto', activeSession: null,
    reason: 'Synthetic diagnosed prior_session_scope_mismatch with preserved stock positions' });
  const oldEvents = readOrEmpty(store.eventsPath);
  const oldIntents = readOrEmpty(store.brokerIntentsPath);
  const beforePaperHash = hash(fs.readFileSync(saved.stateFile));
  const statusBefore = store.readStatus();
  assert.equal(statusBefore.recoveryRequired, true);
  let recoveryStatus = null;
  if (recovery) {
    // This API records the operator's assertion; it does not validate it.
    // Negative cases deliberately make an invalid assertion to verify the
    // subsequent real startup consumer still refuses it. They are not recipes.
    store.recordTransitionEvent('SESSION_BROKER_RECONCILED', {
      transitionId: `${name}-operator-recovery`, from: 'operator_recovery', to: 'startup', activeSession: null,
      reason: 'Synthetic recovery receipt; saved holdings retained; startup must reconcile their prior owner',
      recoveryEvidence: { synthetic: true, originalFailureEpoch: statusBefore.epoch,
        priorActivationSequence: 1, savedTradeIds: before.activeTrades.map(([id]) => id),
        savedOrderIds: before.brokerOrders.map(order => order.clientOrderId),
        normalStartupReconciliationStillRequired: true },
    });
    recoveryStatus = store.readStatus();
    assert.equal(recoveryStatus.state, 'BROKER_RECONCILED');
    assert.equal(recoveryStatus.recoveryRequired, false);
    assert.equal(recoveryStatus.freezeNewEntries, true);
    assert.equal(recoveryStatus.activeSession, null);
    assert.equal(recoveryStatus.epoch, statusBefore.epoch + 1);
    assert.equal(hash(fs.readFileSync(saved.stateFile)), beforePaperHash, 'recovery receipt changed paper state');
    assert.deepEqual(readOrEmpty(store.brokerIntentsPath), oldIntents, 'recovery changed intent history');
  }

  const calls = [];
  function adapter(session) {
    const identity = scope(session, session === 'stocks' ? 'TSLA' : 'BTC-USD');
    return Object.assign(new EventEmitter(), {
      config: { mode: 'paper' }, getBrokerName: () => identity.brokerId,
      getAccountIdentity: () => ({ ...identity,
        ...(mismatchAccount && session === 'stocks' ? { accountId: 'synthetic-other-account' } : {}) }),
      getPositions: async () => { calls.push(`positions:${session}`); return []; },
      getOpenOrders: async () => { calls.push(`orders:${session}`); return []; },
      getBalance: async () => { calls.push(`balance:${session}`); return { USD: 10000, total: 10000, currencies: { USD: 10000 } }; },
      subscribeToCandles: async (symbol, timeframe) => { calls.push(`subscribe:${session}:${symbol}:${timeframe}`); },
    });
  }
  const router = new SessionRouter({ mode: 'scheduled', clock: () => now, checkIntervalMs: 1000000,
    forceCloseOnSessionEnd: true, stockSymbols, cryptoSymbols: ['BTC-USD'], transitionStore: store });
  router.stateManager = restored;
  const ctx = { config: { executionMode: 'paper', dataFeed: ConfigLoader.get('dataFeed') },
    candleTimeframe: '15m', evaluationTimeframes: ['15m', '5m'], observationTimeframes: ['15m'],
    riskManager: { reportExternalLedgerDelta: snapshot => { calls.push(`ledger:${snapshot.source}`); return { syntheticBoundary: true }; } },
    patternChecker: { memory: { switchSessionScope: target => {
      calls.push(`pattern:${target.assetClass}`);
      return { switched: true, mode: 'paper', assetBucket: target.assetClass,
        storagePath: `/synthetic/unified-patterns.paper.${target.assetClass}.json` };
    } } },
  };
  router.wire(adapter('crypto'), adapter('stocks'), {
    registerBroker: async broker => { calls.push(`route:${broker.getBrokerName()}`); },
  }, () => {}, ctx);
  router.executeTrade = async () => assert.fail('Recovery/startup must not execute a trade');
  try {
    const start = await router.start();
    const observed = { name, start, calls, priorOwner,
      operatorReceipt: recoveryStatus && { state: recoveryStatus.state, epoch: recoveryStatus.epoch,
        entriesFrozen: recoveryStatus.freezeNewEntries, activeSession: recoveryStatus.activeSession },
      finalStatus: store.readStatus().state, entryBlock: router.getEntryBlockStatus(),
      protectedStatePreserved: JSON.stringify(protectedState(restored)) === JSON.stringify(before),
      savedTradeCount: restored.get('activeTrades').size, savedOrderCount: restored.getBrokerOrders().length,
      preservedHaltSymbols: Object.keys(restored.get('symbolEntryHalts')).sort(),
      pauseSourceAfterStart: restored.get('pauseSource'),
      oldEventsPrefixPreserved: readOrEmpty(store.eventsPath).subarray(0, oldEvents.length).equals(oldEvents),
      oldIntentsPrefixPreserved: readOrEmpty(store.brokerIntentsPath).subarray(0, oldIntents.length).equals(oldIntents),
      lockPresentAfterStart: fs.existsSync(store.lockPath) };
    observations.push(observed);
    assert.equal(observed.protectedStatePreserved, true, 'startup modified protected saved data');
    assert.equal(observed.oldEventsPrefixPreserved, true);
    assert.equal(observed.oldIntentsPrefixPreserved, true);
    assert.equal(observed.lockPresentAfterStart, false);
    assert.deepEqual(protectedState(new StateManager()), before, 'persisted data changed after startup');
    assert.equal(observed.entryBlock.blocked, true);
    if (!recovery) {
      assert.equal(start.started, false);
      assert.match(start.reason, /transition store requires recovery before start/);
      assert.equal(calls.length, 0);
    } else if (mismatchAccount || unresolvedIntent || wrongPriorOwner) {
      assert.equal(start.started, false);
      assert.equal(store.readStatus().recoveryRequired, true);
      assert.match(start.reason, mismatchAccount ? /prior_session_scope_mismatch/
        : unresolvedIntent ? /broker_intent_reconciliation_required/ : /persisted_trade_scope_or_exit_mismatch/);
      assert.equal(calls.some(call => call.startsWith('route:') || call.startsWith('subscribe:') || call.startsWith('pattern:')), false);
      assert.deepEqual(readOrEmpty(store.brokerIntentsPath), oldIntents, 'failed startup changed old intents');
    } else {
      assert.equal(start.started, true, JSON.stringify(start));
      assert.equal(router.activeSession, 'stocks');
      assert.equal(store.readStatus().state, 'TARGET_ACTIVATED');
      assert.equal(store.readStatus().runtimeScope.accountId, 'synthetic-alpaca-account');
      assert.equal(router.startupReady, false);
      assert.equal(calls.includes('positions:stocks'), true);
      assert.equal(calls.includes('positions:crypto'), false, 'clock destination used to establish saved-stock ownership');
      assert.equal(restored.get('pauseSource'), null, 'existing owner did not resume its scoped wind-down pause');
      const beforeCheck = [...calls];
      await router._checkTransition();
      assert.deepEqual(calls, beforeCheck, 'scheduled action ran before runner readiness');
      assert.deepEqual(protectedState(restored), before);
    }
  } finally { await router.stop(); }
  activeCase = null;
}

async function main() {
  await runCase({ name: 'unchanged-hold-refuses-start', recovery: false });
  await runCase({ name: 'valid-nonflat-recovery-restores-stock-owner' });
  await runCase({ name: 'valid-recovery-also-retains-simulated-order', pendingOrder: true });
  await runCase({ name: 'fresh-account-mismatch-refused', mismatchAccount: true });
  await runCase({ name: 'unresolved-prior-intent-refused', unresolvedIntent: true });
  await runCase({ name: 'wrong-prior-owner-refused', wrongPriorOwner: true });
}

main().then(() => {
  console.log('RECOVERY_REHEARSAL_RESULT ' + JSON.stringify({ completed: true, source: pin,
    actualOwners: ['TransitionStore event/state/lock/intent APIs', 'SessionRouter.start and startup ownership checks',
      'StateManager save/load, saved positions, simulated orders, symbol halts and owned-pause lifecycle'],
    boundaries: ['All account/REST responses are synthetic; no network or real broker call',
      'Pattern bank and risk-ledger callbacks are explicit recorders',
      'Stops before runner connection/hydration/completeStartup; no market price or trade execution',
      'Operator event is an assertion, not an evidence-validating recovery API',
      'No claim of real runtime acceptance or successful live recovery'], observations }));
}).catch(error => {
  console.error(error.stack);
  console.log('RECOVERY_REHEARSAL_RESULT ' + JSON.stringify({ completed: false, activeCase,
    error: { name: error.name, message: error.message, stack: error.stack }, source: pin, observations }));
  process.exitCode = 1;
});
