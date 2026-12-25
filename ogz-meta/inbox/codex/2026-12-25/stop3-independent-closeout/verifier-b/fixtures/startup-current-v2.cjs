// Verifier B: historical fixture adapted only with current broker ticker transport seam.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { EventEmitter } = require('node:events');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
require(path.join(root, 'test/fixtures/canonical-config-snapshot'))();
const { StateManager } = require(path.join(root, 'core/StateManager'));
const SessionRouter = require(path.join(root, 'core/SessionRouter'));
const TransitionStore = require(path.join(root, 'core/session-router/TransitionStore'));
const baseline = process.argv.includes('--baseline');
const sourceHashes = Object.fromEntries(['core/SessionRouter.js', 'core/StateManager.js', 'core/OrderExecutor.js', 'run-empire-v2.js'].map(name => [name,
  crypto.createHash('sha256').update(fs.readFileSync(path.join(root, name))).digest('hex')]));
const observations = [];

function ownerScope(session) {
  const brokerId = session === 'stocks' ? 'alpaca' : 'kraken';
  return { brokerId, accountId: `fixture-${brokerId}`, accountIdSource: 'broker:fixture',
    assetClass: session, executionMode: 'paper', symbol: session === 'stocks' ? 'NVDA' : 'BTC-USD', timeframe: '15m' };
}

async function runCase({ name, owner, clockSession, positions = true, recovery = false,
  pendingOrder = false, deferOrderSettlement = false, accountMismatch = false, operatorPause = false,
  explicitRecovery = false, pendingExit = false, stalePrice = false }) {
  // Separate cases share only the disposable fixture state path. Advance whole
  // weeks so each preserves its weekday/session and cannot inherit a future
  // mark timestamp from an earlier case.
  const now = Date.parse(clockSession === 'stocks' ? '2026-12-16T16:00:00Z' : '2026-12-16T03:00:00Z')
    + observations.length * 7 * 24 * 60 * 60 * 1000;
  Date.now = () => now; // Explicit event/observation clock seam for the current freshness owner.
  const state = new StateManager();
  state.initializeFreshState(10000, { source: 'isolated_startup_ownership_fixture' });
  const scope = ownerScope(owner);
  if (positions) {
    const result = await state.openPosition(200, 100, { ...scope, orderId: `${name}-saved-trade`,
      action: 'SELL_SHORT', direction: 'short', entryStrategy: 'fixture-signal', executionRoute: 'simulated',
      entryOrderQuantity: 2, remainingOrderQuantity: 2, entryOrderQuantityUnit: 'base', remainingOrderQuantityUnit: 'base',
      exitContract: { useStructuralExits: false, stopLossPercent: -1, takeProfitPercent: 1 } });
    assert.equal(result.success, true, JSON.stringify(result));
  }
  if (positions) state.updateLastPrice(scope.symbol, 99, stalePrice ? now - 7200000 : now);
  if (pendingExit) state.state.activeTrades.get(`${name}-saved-trade`).pendingExitIntent = { intentId: 'fixture-unresolved-exit' };
  if (pendingOrder) {
    const result = await state.saveBrokerOrder({ clientOrderId: `${name}-saved-order`, orderId: null, simulated: true,
      brokerId: scope.brokerId, accountId: scope.accountId, symbol: scope.symbol, side: 'buy',
      requestedQuantity: 2, appliedQuantity: 0, appliedNotional: 0, appliedFee: 0, settled: false, receipts: [],
      context: { executionRoute: 'simulated', executionScope: scope, entryPlan: { sizeUsd: 200 }, decision: { action: 'BUY' } } });
    assert.equal(result.success, true, JSON.stringify(result));
  }
  if (operatorPause) await state.pauseTrading('fixture operator pause', { source: 'operator' });
  const saved = state.save();
  assert.equal(saved.success, true);
  const reloaded = new StateManager();
  const beforeTrades = JSON.stringify([...reloaded.state.activeTrades]);
  const beforeBalance = reloaded.state.balance;
  const store = new TransitionStore({ dir: fs.mkdtempSync(path.join(os.tmpdir(), 'startup-owner-')),
    staleLockMs: 60000, clock: () => now });
  store.recordTransitionEvent('SESSION_TARGET_ACTIVATED', { transitionId: `${name}-prior`, epoch: 1,
    from: 'startup', to: owner, activeSession: owner, runtimeScope: scope });
  if (recovery) store.markRecoveryRequired('fixture existing recovery must remain explicit');
  if (explicitRecovery) {
    store.markRecoveryRequired('fixture diagnosed startup ownership failure');
    store.recordTransitionEvent('SESSION_BROKER_RECONCILED', { transitionId: `${name}-operator-recovery`, epoch: 3,
      from: 'operator_recovery', to: 'startup', activeSession: null,
      reason: 'Synthetic operator recovery receipt; normal startup must still reconcile the saved owner' });
  }
  const eventsBefore = store.readEvents();
  const calls = [];
  function adapter(session) {
    const identity = ownerScope(session);
    const result = new EventEmitter();
    return Object.assign(result, {
      config: { mode: 'paper' },
      getBrokerName: () => identity.brokerId,
      getAccountIdentity: () => ({ ...identity, ...(accountMismatch && session === owner ? { accountId: 'fixture-wrong-account' } : {}) }),
      getPositions: async () => { calls.push(`positions:${session}`); return []; },
      getOpenOrders: async () => { calls.push(`orders:${session}`); return []; },
      getBalance: async () => { calls.push(`balance:${session}`); return { USD: 10000, total: 10000, currencies: { USD: 10000 } }; },
      subscribeToCandles: async symbol => { calls.push(`subscribe:${session}:${symbol}`); },
      subscribeToTicker: async symbol => { calls.push(`ticker:${session}:${symbol}`); },
      unsubscribeAll: async () => { calls.push(`unsubscribe:${session}`); },
    });
  }
  const router = new SessionRouter({ mode: 'scheduled', clock: () => now,
    checkIntervalMs: 1000000, stockSymbols: ['NVDA', 'RIOT'], cryptoSymbols: ['BTC-USD'],
    forceCloseOnSessionEnd: true, transitionStore: store });
  router.stateManager = reloaded;
  const ctx = {
    config: { executionMode: 'paper', dataFeed: require(root + '/foundation/ConfigLoader').get('dataFeed') }, candleTimeframe: '15m',
    evaluationTimeframes: ['15m'], observationTimeframes: ['15m'],
    _runtimeOperations: new Map(), tradingLoop: { waitForPendingOperations: async () => {} },
    riskManager: { reportExternalLedgerDelta: snapshot => ({ source: snapshot.source, fixture: true }) },
    promoteBrokerAccountIdentity: broker => { calls.push(`promote:${broker.getBrokerName()}`); },
    hydrateActiveTimeframeFromRest: async () => { calls.push(`hydrate:${router.activeSession}`); return { fixture: true }; },
    patternChecker: { memory: { switchSessionScope: input => {
      calls.push(`pattern:${input.assetClass}`);
      return { switched: true, storagePath: `/fixture/unified-patterns.paper.${input.assetClass}.json`,
        mode: 'paper', assetBucket: input.assetClass };
    } } },
  };
  let allowOrderSettlement = !deferOrderSettlement;
  ctx.orderExecutor = { reconcileBrokerOrders: async options => {
    calls.push(`reconcile:${router.activeSession}:cancel=${options.cancelEntry === true}`);
    assert.equal(router.activeSession, owner, 'saved order reconciled under wrong source');
    assert.equal(options.cancelEntry, true);
    if (allowOrderSettlement) {
      for (const order of reloaded.getBrokerOrders()) await reloaded.updateBrokerOrder(order.clientOrderId, { settled: true });
    }
  } };
  router.wire(adapter('crypto'), adapter('stocks'), {
    registerBroker: async broker => { calls.push(`route:${broker.getBrokerName()}`); },
  }, () => {}, ctx);
  router.executeTrade = async decision => {
    calls.push(`close:${router.activeSession}:${decision.action}`);
    return reloaded.closePosition(99, false, null, { tradeId: decision.tradeId, exitReason: decision.exitReason });
  };
  try {
    const result = await router.start();
    assert.equal(JSON.stringify([...reloaded.state.activeTrades]), beforeTrades, 'startup changed saved position');
    assert.equal(reloaded.state.balance, beforeBalance, 'startup changed saved cash');
    assert.deepEqual(store.readEvents().slice(0, eventsBefore.length), eventsBefore, 'prior transition history changed');
    if (recovery) {
      assert.equal(result.started, false);
      assert.equal(store.readStatus().recoveryRequired, true);
      assert.equal(calls.length, 0, 'existing recovery performed broker actions');
    } else if (accountMismatch || pendingExit) {
      assert.equal(result.started, false);
      assert.match(result.reason, accountMismatch ? /prior_session_scope_mismatch/ : /persisted_trade_scope_or_exit_mismatch/);
      assert.equal(store.readStatus().recoveryRequired, true);
    } else if (baseline && positions && owner !== clockSession) {
      assert.equal(result.started, false);
      assert.match(result.reason, /prior_session_scope_mismatch/);
      assert(calls.includes(`positions:${clockSession}`));
      assert(!calls.includes(`positions:${owner}`));
    } else {
      assert.equal(result.started, true, JSON.stringify(result));
      assert.equal(router.activeSession, positions || pendingOrder ? owner : clockSession);
    }
    const restoredTradeCount = reloaded.state.activeTrades.size;
    const restoredOrderCount = reloaded.getBrokerOrders().length;
    if (!baseline && result.started) {
      const callsBeforeReady = [...calls];
      assert.equal(router.getEntryBlockStatus().blocked, true, 'entries enabled before source startup readiness');
      await router._checkTransition();
      assert.deepEqual(calls, callsBeforeReady, 'scheduled transfer ran before source connection/hydration');
      ctx.kraken = router.activeBroker;
      calls.push(`runner-ready:${router.activeSession}`);
      await router.completeStartup();
      if (stalePrice) {
        assert.equal(router.activeSession, owner, 'stale saved mark allowed a session handoff');
        assert.equal(reloaded.state.activeTrades.size, 1, 'stale saved mark closed position');
        assert(!calls.some(call => call.startsWith('close:')), 'stale saved mark dispatched an exit');
        assert.equal(store.readStatus().recoveryRequired, false, 'recoverable missing price created durable recovery');
        assert.equal(router.windDownFlattenFailures[0].reason, 'current_exit_price_unavailable');
        reloaded.updateLastPrice(scope.symbol, 99, now);
        await router._checkTransition();
      }
      if (deferOrderSettlement) {
        assert.equal(router.activeSession, owner, 'unresolved saved order lost source owner');
        assert.equal(router.getEntryBlockStatus().blocked, true);
        assert.equal(store.readStatus().recoveryRequired, false, 'ordinary pending order became durable recovery failure');
        assert(!calls.includes(`positions:${clockSession}`), 'target was queried before source orders settled');
        allowOrderSettlement = true;
        await router._checkTransition();
      }
      assert.equal(router.activeSession, clockSession, router.failedSafeReason);
      if ((positions || pendingOrder) && owner !== clockSession) {
        assert.equal(reloaded.state.activeTrades.size, 0);
        assert.equal(reloaded.getBrokerOrders().filter(order => !order.settled).length, 0);
        const targetCheck = calls.indexOf(`positions:${clockSession}`);
        assert(targetCheck > calls.indexOf(`runner-ready:${owner}`));
        if (positions) assert(targetCheck > calls.indexOf(`close:${owner}:COVER`), 'target snapshot preceded source close');
        if (pendingOrder) assert(targetCheck > calls.indexOf(`reconcile:${owner}:cancel=true`), 'target snapshot preceded order settlement');
        assert.equal(new StateManager().state.activeTrades.size, 0, 'completed managed close did not persist');
      }
      if (operatorPause) {
        assert.equal(reloaded.isPaused(), true);
        assert.equal(reloaded.state.pauseSource, 'operator');
        assert.equal(reloaded.state.pauseReason, 'fixture operator pause');
      }
      assert.equal(router.getEntryBlockStatus().blocked, false);
    }
    observations.push({ name, result, calls, restoredTradeCount, restoredOrderCount,
      finalTradeCount: reloaded.state.activeTrades.size, finalOrderCount: reloaded.getBrokerOrders().length,
      finalSession: router.activeSession,
      savedPositionsUnchanged: true, savedCashUnchanged: true, priorEventsPreserved: true,
      transitionStatus: store.readStatus().state });
  } finally {
    await router.stop();
  }
}

(async () => {
  await runCase({ name: 'stocks-to-crypto-clock', owner: 'stocks', clockSession: 'crypto' });
  await runCase({ name: 'crypto-to-stocks-clock', owner: 'crypto', clockSession: 'stocks' });
  await runCase({ name: 'stale-source-price-recovers', owner: 'stocks', clockSession: 'crypto', stalePrice: true });
  await runCase({ name: 'same-session-stocks', owner: 'stocks', clockSession: 'stocks' });
  await runCase({ name: 'flat-follows-clock', owner: 'stocks', clockSession: 'crypto', positions: false });
  await runCase({ name: 'existing-recovery-remains-explicit', owner: 'stocks', clockSession: 'crypto', recovery: true });
  if (!baseline) {
    await runCase({ name: 'pending-order-only-source-restore', owner: 'stocks', clockSession: 'crypto', positions: false, pendingOrder: true });
    await runCase({ name: 'pending-order-retains-owner-until-settled', owner: 'crypto', clockSession: 'stocks', pendingOrder: true, deferOrderSettlement: true });
    await runCase({ name: 'fresh-account-mismatch-remains-held', owner: 'stocks', clockSession: 'crypto', accountMismatch: true });
    await runCase({ name: 'operator-pause-survives-handoff', owner: 'stocks', clockSession: 'crypto', operatorPause: true });
    await runCase({ name: 'explicit-recovery-uses-source-restore', owner: 'stocks', clockSession: 'crypto', explicitRecovery: true });
    await runCase({ name: 'unresolved-exit-remains-explicit', owner: 'stocks', clockSession: 'crypto', pendingExit: true });
  }
  console.log('STARTUP_OWNERSHIP_RESULT ' + JSON.stringify({ baseline, sourceHashes, observations,
    seams: ['Synthetic broker snapshots and account identities', 'Pattern-memory and dashboard/ledger telemetry boundaries',
      'Injected executeTrade callback uses actual StateManager close; this fixture does not qualify OrderExecutor fill semantics',
      'Injected order reconciler models pending then settled delivery through actual StateManager; simulated limit matching is qualified by its owner lane'],
    actualOwners: ['SessionRouter startup and scheduled lifecycle', 'TransitionStore journal/state/locks', 'StateManager save/load and position accounting'] }));
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
