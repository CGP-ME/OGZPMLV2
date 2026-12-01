'use strict';
// Run only with scripts/test-isolated.py. Every trade, receipt and transport is synthetic.
// Actual source methods execute unchanged. ConfigLoader, narrator and trace side effects are stubbed.
// StateManager construction, locks and filesystem persistence are replaced by an explicit memory sink.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Module = require('module');
const assert = require('assert/strict');
const root = process.cwd();
const settings = JSON.parse(fs.readFileSync(path.join(root, 'config/settings.json'), 'utf8'));
const internals = JSON.parse(fs.readFileSync(path.join(root, 'config/internals.json'), 'utf8'));
const readPath = (object, key) => key.split('.').reduce((value, part) => value?.[part], object);
const config = {
  get(key, fallback) {
    const value = key.startsWith('internals.') ? readPath(internals, key.slice(10)) : readPath(settings, key);
    if (value === undefined && arguments.length > 1) return fallback;
    if (value === undefined) throw new Error(`Synthetic ConfigLoader missing ${key}`);
    return value;
  },
  getInternalsFileValue(key) {
    const value = readPath(internals, key);
    if (value === undefined) throw new Error(`Synthetic internals missing ${key}`);
    return value;
  },
  getSource: () => 'synthetic-fixture', hasLoadedSnapshot: () => true,
};
const trace = [];
const originalLoad = Module._load;
const loaded = new Map();
Module._load = function(request, parent, isMain) {
  const resolved = Module._resolveFilename(request, parent, isMain);
  if (resolved === path.join(root, 'foundation/ConfigLoader.js')) return config;
  if (resolved === path.join(root, 'core/TradeNarrator.js')) return { getNarrator: () => ({ enabled: false }) };
  if (resolved === path.join(root, 'core/TraceSpine.js')) return { emitTrace: (...args) => trace.push(args), createTraceId: () => 'fixture-trace' };
  if (typeof resolved === 'string' && resolved.startsWith(root + '/') && !resolved.includes('/node_modules/') && fs.existsSync(resolved)) {
    loaded.set(path.relative(root, resolved), crypto.createHash('sha256').update(fs.readFileSync(resolved)).digest('hex'));
  }
  return originalLoad.call(this, request, parent, isMain);
};
const { StateManager } = require(path.join(root, 'core/StateManager'));
const ProfitExitPlanner = require(path.join(root, 'core/ProfitExitPlanner'));
const PolicyBuilder = require(path.join(root, 'core/PolicyBuilder'));
const { ExitContractManager } = require(path.join(root, 'core/ExitContractManager'));
const TakeProfitChecker = require(path.join(root, 'core/exit/TakeProfitChecker'));
const TtpCutoffEnforcer = require(path.join(root, 'core/TtpCutoffEnforcer'));
const results = [];
const report = (name, evidence) => { results.push({ name, evidence }); console.log(JSON.stringify({ name, evidence })); };
function trade(overrides = {}) {
  const contract = { stopLossPercent: -1, takeProfitPercent: null, tpMode: 'off',
    partialExit: { enabled: true, triggerR: 1, fraction: 0.5, remainderTrail: 'atr' } };
  return { id: 'synthetic-trade', orderId: 'synthetic-trade', symbol: 'TEST', brokerId: 'synthetic-broker',
    accountId: 'synthetic-account', accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'live', timeframe: '1m',
    direction: 'long', action: 'BUY', entryPrice: 100, price: 100, entryTime: 1000,
    entryOrderQuantity: 10, entryOrderQuantityUnit: 'shares', remainingOrderQuantity: 10,
    remainingOrderQuantityUnit: 'shares', sizeUsd: 1000, size: 1000, entryFee: 0,
    tradeRevision: 0, pendingExitIntent: null, processedFillIds: [], tierStates: [],
    beScaleOutState: { status: 'idle', intentId: null, targetQuantity: null, filledQuantity: 0, brokerOrderIds: [] },
    frozenExitPolicy: { contract, profitManagement: { beScaleOut: { enabled: false }, tieredExit: { enabled: false } }, policyHash: 'synthetic-policy' },
    ...overrides };
}
function stateFor(initialTrade = trade()) {
  const owner = Object.create(StateManager.prototype);
  owner.state = { activeTrades: new Map([[initialTrade.id, initialTrade]]), brokerOrders: {},
    realizedPnL: 0, totalPnL: 0, entryPrice: 100, entryTime: 1000, closedTrades: [],
    balance: 10000, totalBalance: 10000, initialBalance: 10000, position: 1000, inPosition: 1000 };
  owner.acquireLock = async () => {};
  owner.releaseLock = () => {};
  owner._applyStateUpdatesLocked = function(updates, context) {
    this.state = { ...this.state, ...updates };
    return { success: true, fixtureMemoryOnly: true, context };
  };
  return owner;
}
const current = sm => sm.state.activeTrades.get('synthetic-trade');
async function reserve(sm, id, fraction, stateKey = null) {
  const result = await sm.reserveExitSlot('synthetic-trade', id,
    { submittedAtMs: 2000, exitFraction: fraction, stateKey, sourceEventId: id + ':source' });
  assert.equal(result.reserved, true, JSON.stringify(result));
}
async function fill(sm, { id, qty, price = 110, terminal = false, fee = 0, simulated = false }) {
  const before = current(sm);
  const pending = before.pendingExitIntent;
  const dto = { fillId: id, brokerOrderId: 'synthetic-order-' + id, tradeId: before.id,
    intentId: pending.intentId, sourceEventId: pending.sourceEventId,
    lifecycleState: terminal ? 'full_fill' : 'partial_fill', filledQuantity: qty,
    filledQuantityUnit: 'shares', filledSizeUsd: qty * price, fillPrice: price, fee,
    expectedQuantity: before.beScaleOutState.targetQuantity || qty,
    remainingQuantity: before.remainingOrderQuantity - qty, submittedAtMs: 2000,
    confirmedAtMs: 3000, eventTimeMs: 3000, expectedTradeRevision: pending.tradeRevision,
    executionMode: before.executionMode, simulated, exitReason: 'fixture-confirmed-fill' };
  const outcome = await sm.applyFill(dto);
  assert.equal(outcome.applied, true, JSON.stringify(outcome));
  return { dto, outcome };
}
function nextPlan(sm) { return ProfitExitPlanner.plan({ ...current(sm), intentId: 'next-synthetic-intent' }, { currentPrice: 110 }); }
async function main() {
  const sequential = stateFor();
  await reserve(sequential, 'partial-then-cancel', 0.5, 'beScaleOutState');
  await fill(sequential, { id: 'observed-partial', qty: 2 });
  const released = await sequential.releaseExitSlot('synthetic-trade', 'partial-then-cancel', { reason: 'broker-terminal-canceled' });
  const retry = nextPlan(sequential);
  const retryQuantity = retry.exitFraction * current(sequential).remainingOrderQuantity;
  assert.equal(retryQuantity, 4);
  report('partial_observed_before_cancel', { released, remaining: current(sequential).remainingOrderQuantity,
    featureState: current(sequential).beScaleOutState, nextPlan: retry,
    originalTargetQuantity: 5, alreadyFilled: 2, retryQuantity, totalIfRetryFills: 2 + retryQuantity });

  const terminalFirst = stateFor();
  await reserve(terminalFirst, 'terminal-first', 0.5, 'beScaleOutState');
  await fill(terminalFirst, { id: 'terminal-partial', qty: 2, terminal: true });
  const terminalRelease = await terminalFirst.releaseExitSlot('synthetic-trade', 'terminal-first', { reason: 'broker-terminal-canceled' });
  const terminalPlan = nextPlan(terminalFirst);
  assert.equal(terminalPlan.action, 'none');
  report('terminal_partial_first_observation', { released: terminalRelease, remaining: current(terminalFirst).remainingOrderQuantity,
    featureState: current(terminalFirst).beScaleOutState, nextPlan: terminalPlan, originalTargetQuantity: 5, alreadyFilled: 2 });

  const accounting = stateFor();
  await reserve(accounting, 'profitable-first-leg', 0.5);
  await fill(accounting, { id: 'profit-leg', qty: 5, price: 110, terminal: true });
  await reserve(accounting, 'losing-last-leg', 1);
  await fill(accounting, { id: 'loss-leg', qty: 5, price: 99, terminal: true });
  assert.equal(accounting.state.realizedPnL, 45);
  assert.equal(accounting.state.closedTrades[0].pnl, -5);
  report('whole_trade_outcome_versus_final_fill', { realizedPnL: accounting.state.realizedPnL,
    closedTrade: accounting.state.closedTrades[0], dashboardWinningTrades: accounting.state.closedTrades.filter(t => Number(t.pnl) > 0).length,
    dashboardLosingTrades: accounting.state.closedTrades.filter(t => Number(t.pnl) < 0).length });

  const fees = stateFor();
  await reserve(fees, 'fee-sensitive', 1);
  await fill(fees, { id: 'fee-fill', qty: 10, price: 100.01, fee: 1, terminal: true });
  assert(fees.state.realizedPnL < 0 && fees.state.closedTrades[0].pnl > 0);
  report('closed_trade_gross_versus_net', { realizedPnL: fees.state.realizedPnL, closedTradePnl: fees.state.closedTrades[0].pnl });

  const mixedMode = stateFor();
  await reserve(mixedMode, 'simulated-exit-of-live-trade', 1);
  const mixedFill = await fill(mixedMode, { id: 'sim-live', qty: 10, terminal: true, simulated: true });
  report('live_trade_accepts_simulated_fill_DTO', { ...mixedFill, activeTradeCount: mixedMode.state.activeTrades.size,
    closedTrade: mixedMode.state.closedTrades[0], limitation: 'DTO boundary probe; runtime dispatch reachability is separate source evidence' });

  const ecm = Object.create(ExitContractManager.prototype);
  const regimeTrade = trade({ regimeAtEntry: 'bull', entryIndicators: { ema9: 101, ema20: 100 } });
  const realShape = ecm.checkInvalidationConditions(['regime_change'], regimeTrade,
    { ema9: 99, ema20: 100 }, { regime: { currentRegime: 'bear' } });
  const explicitShape = ecm.checkInvalidationConditions(['regime_change'],
    { ...regimeTrade, entryIndicators: { ...regimeTrade.entryIndicators, regime: 'bull' } }, { regime: 'bear' });
  assert.equal(realShape.triggered, false);
  assert.equal(explicitShape.triggered, true);
  report('regime_change_input_contract', { activeProducerShape: realShape, explicitlySuppliedFields: explicitShape });

  const atrContract = PolicyBuilder.normalizeContract('FixtureStrategy', { stopLossPercent: -1, takeProfitPercent: 2,
    trailingStopPercent: 1, trailingActivation: 1, maxHoldTimeMinutes: 60, useStructuralExits: false,
    invalidationConditions: [], tpMode: 'atrMultiple', tpAtrMultiple: 2 });
  const tp = new TakeProfitChecker().check({ exitContract: atrContract }, 10);
  assert.equal(atrContract.takeProfitPercent, null);
  report('atr_multiple_target_contract', { contract: atrContract, checkerAtTenPercentProfit: tp,
    limitation: 'Accepted normalization path; no current active strategy shown producing atrMultiple' });

  const sent = [];
  const cancels = [];
  const syntheticState = { activeTrades: new Map() };
  const enforcer = new TtpCutoffEnforcer({
    evalRuleEngine: { getTtpMarketTimeState: () => ({ enabled: true, liquidationEnabled: true,
      currentDateET: '2026-11-30', cutoffMinute: 950, currentMinuteET: 950, phase: 'regular',
      blocksNewEntries: true, inLiquidationWindow: true }) },
    stateManager: { get: key => syntheticState[key], updateState: async patch => { Object.assign(syntheticState, patch); return { success: true }; }, haltSymbol: async () => ({ success: true }) },
    orderRouter: {
      getAllPositions: async () => ({ complete: true, positions: [{ broker: 'alpaca', symbol: 'TEST', side: 'long', size: 10, assetClass: 'stocks' }] }),
      cancelAllOpenOrders: async () => { cancels.push({ acceptedCancellation: true, terminalCancellationConfirmed: false }); return { success: true, cancelled: sent.length, results: [] }; },
      sendOrder: async order => { sent.push(order); return { orderId: 'synthetic-pending-' + sent.length, status: 'accepted', filledAmount: 0 }; },
    },
    executeTrade: async () => { throw new Error('Fixture contains only orphan broker exposure'); },
    getExitPrice: () => 100, assetClass: 'stocks', symbols: ['TEST'], brokerNames: ['alpaca'],
    brokerPositionReadEnabled: true, brokerOrderManagementEnabled: true,
    now: () => 1796071800000, logger: { log() {}, warn() {}, error() {} },
  });
  const first = await enforcer.enforce();
  const second = await enforcer.enforce();
  assert.equal(sent.length, 2, JSON.stringify({ first, second, sent }));
  report('cutoff_orphan_retries_without_terminal_order_receipt', { sent, cancels,
    firstVerifiedFlat: first.brokerFlatVerified, secondVerifiedFlat: second.brokerFlatVerified,
    totalSellQuantityAccepted: sent.reduce((sum, order) => sum + order.amount, 0), initialPosition: 10,
    consequenceIfPriorCancelLosesFillRace: 'Two accepted 10-share sells can close 10 and open a 10-share short; fixture does not assert a real broker did this.' });
  console.log(JSON.stringify({ fixture: 'exit-probe-v1.cjs', completedCases: results.length, loadedSourceHashes: Object.fromEntries(loaded), traceCount: trace.length,
    boundaries: { realState: false, credentials: 'none', transport: 'synthetic functions only', memoryPersistenceOnly: true, productionBytesChanged: false } }));
}
main().catch(error => { console.error(error.stack); process.exitCode = 1; });
