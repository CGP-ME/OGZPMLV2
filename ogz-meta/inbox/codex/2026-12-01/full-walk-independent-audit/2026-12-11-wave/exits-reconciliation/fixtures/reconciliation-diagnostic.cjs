'use strict';

const path = require('path');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const assert = require('assert/strict');
for (const key of ['WEBSOCKET_AUTH_TOKEN', 'ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET']) {
  process.env[key] = 'synthetic-isolated-diagnostic-only';
}
const Config = require(path.join(root, 'foundation/ConfigLoader'));
Config.load({ loadDotenv: false, silent: true });
const SessionRouter = require(path.join(root, 'core/SessionRouter'));
const OrderRouter = require(path.join(root, 'core/OrderRouter'));
const TtpCutoffEnforcer = require(path.join(root, 'core/TtpCutoffEnforcer'));
const TradeJournal = require(path.join(root, 'core/TradeJournal'));
const RiskManager = require(path.join(root, 'core/RiskManager'));
const { ExitContractManager } = require(path.join(root, 'core/ExitContractManager'));
const results = [];

async function sessionCase(mode, positions, orders, localTrades = []) {
  const router = Object.create(SessionRouter.prototype);
  const events = [];
  const adapter = { getBrokerName: () => 'alpaca', config: { mode: 'live' },
    getPositions: async () => positions, getOpenOrders: async () => orders,
    getBalance: async () => ({ USD: 10000 }),
    getAccountIdentity: () => ({ brokerId: 'alpaca', accountId: 'fixture-account', accountIdSource: 'broker:account' }) };
  router.ctx = { config: { executionMode: mode }, riskManager: new RiskManager({ enabled: false }), evaluationTimeframes: ['15m'] };
  router.activeSession = null;
  router.stockSymbols = ['TSLA'];
  router._activeTradeEntries = () => localTrades;
  router._recordTransitionEvent = (event, context, details) => events.push({ event, details });
  router.emit = () => {};
  router._getTransitionStoreStatus = () => ({ state: 'TARGET_ACTIVATED', recoveryRequired: false });
  router.transitionStore = { readEvents: () => [{ event: 'SESSION_TARGET_ACTIVATED', activeSession: 'stocks',
    runtimeScope: { brokerId: 'alpaca', accountId: 'fixture-account', executionMode: 'paper', assetClass: 'stocks' } }],
    readBrokerIntents: () => [] };
  let failure = null, snapshot = null;
  try {
    snapshot = await router._reconcileBrokerRestBeforeActivation(null, adapter,
      { from: 'startup', to: 'stocks', transitionId: 'fixture-start', epoch: 1, timeframe: '15m' }, { targetBrokerId: 'alpaca' });
  } catch (error) { failure = error.message; }
  return { mode, failure, snapshot, events: events.map(x => x.event) };
}

async function main() {
  results.push({ case: 'live_restart_existing_owned_exposure', ...(await sessionCase('live',
    [{ symbol: 'TSLA', size: 10, side: 'long' }], [], [['owned', { symbol: 'TSLA' }]])) });
  results.push({ case: 'live_restart_pending_order', ...(await sessionCase('live', [],
    [{ orderId: 'fixture-order', symbol: 'TSLA', side: 'sell', amount: 10, filledAmount: 0, status: 'accepted' }])) });
  results.push({ case: 'flat_live_activation', ...(await sessionCase('live', [], [])) });
  results.push({ case: 'same_session_simulated_paper_restore', ...(await sessionCase('paper', [], [], [['owned', {
    symbol: 'TSLA', executionMode: 'paper', executionRoute: 'simulated', brokerId: 'alpaca', accountId: 'fixture-account',
    assetClass: 'stocks', timeframe: '15m', pendingExitIntent: null,
  }]])) });

  // The adapter models a cancel acknowledgment whose final execution is pending.
  // No broker request leaves the process. Real OrderRouter and enforcer execute.
  const submitted = [], canceled = [], activeOrders = [];
  const adapter = { getBrokerName: () => 'alpaca',
    getOpenOrders: async () => activeOrders.map(x => ({ orderId: x.orderId, symbol: 'TSLA', side: 'sell', amount: 10 })),
    cancelOrder: async orderId => { canceled.push(orderId); return { cancelled: true, status: 'cancelled', orderId }; },
    getPositions: async () => [{ symbol: 'TSLA', side: 'long', size: 10 }],
    placeSellOrder: async (symbol, amount, price, options) => {
      const orderId = `mock-close-${submitted.length + 1}`;
      submitted.push({ orderId, symbol, amount, options }); activeOrders.push({ orderId });
      return { orderId, status: 'accepted' };
    } };
  const orderRouter = new OrderRouter(); orderRouter.registerBroker(adapter, ['TSLA']);
  const state = { activeTrades: new Map() };
  const stateManager = { get: key => state[key], updateState: async update => { Object.assign(state, update); return { success: true }; },
    haltSymbol: async () => ({ success: true }) };
  const enforcer = new TtpCutoffEnforcer({ orderRouter, stateManager,
    evalRuleEngine: { getTtpMarketTimeState: () => ({ enabled: true, liquidationEnabled: true,
      currentDateET: '2026-12-11', cutoffMinute: 950, currentMinuteET: 951,
      blocksNewEntries: true, inLiquidationWindow: true, phase: 'rth' }) },
    assetClass: 'stocks', symbols: ['TSLA'], brokerNames: ['alpaca'], brokerRequestDeadlineMs: 1000,
    brokerPositionReadEnabled: true, brokerOrderManagementEnabled: true,
    now: () => Date.parse('2026-12-11T20:51:00Z'), logger: { log() {}, warn() {}, error() {} } });
  const first = await enforcer.enforce(); const second = await enforcer.enforce();
  assert.equal(submitted.length, 2); assert.equal(canceled.length, 1);
  results.push({ case: 'cutoff_orphan_cancel_ack_before_final_execution', submitted, canceled,
    firstFlatVerified: first.brokerFlatVerified, secondFlatVerified: second.brokerFlatVerified,
    firstFailures: first.failures, secondFailures: second.failures,
    note: 'Both submitted orders remain fillable in this mock until separate final execution evidence. No venue behavior is asserted.' });

  const scope = { symbol: 'TSLA', brokerId: 'alpaca', accountId: 'fixture-account', accountIdSource: 'broker:account',
    assetClass: 'stocks', executionMode: 'live', timeframe: '15m' };
  const journalConfig = { dataDir: path.join('/tmp', 'synthetic-exits-journal'), scope,
    startingBalance: 10000, maxInMemoryTrades: 100, maxEquityPoints: 100 };
  const journal = new TradeJournal(journalConfig);
  const t = Date.parse('2026-12-11T15:00:00Z');
  assert.ok(journal.recordEntry({ orderId: 'journal-probe', direction: 'BUY', entryPrice: 100, size: 1000,
    usdValue: 1000, confidence: 80, fees: 2, timestamp: t }));
  const a = journal.recordExit({ orderId: 'journal-probe', fillId: 'leg-1', exitPrice: 110, reason: 'partial', pnl: 30,
    size: 300, fees: 1, exitTimestamp: t + 1000 });
  const b = journal.recordExit({ orderId: 'journal-probe', fillId: 'leg-2', exitPrice: 90, reason: 'stop', pnl: -70,
    size: 700, fees: 1, exitTimestamp: t + 2000 });
  const duplicate = journal.recordExit({ orderId: 'journal-probe', fillId: 'leg-2' });
  const reloaded = new TradeJournal(journalConfig);
  assert.equal(a.partialExit, true); assert.equal(b.partialExit, false);
  assert.ok(Math.abs(a.netPnl + b.netPnl + 44) < 1e-10);
  assert.equal(reloaded.openTrades.size, 0); assert.equal(reloaded.readClosedTrades().length, 2);
  results.push({ case: 'journal_multileg_fee_allocation_restart_and_dedup',
    rows: [a, b].map(x => ({ fillId: x.fillId, netPnl: x.netPnl, entryFeesAllocated: x.entryFeesAllocated,
      exitFees: x.exitFees, partialExit: x.partialExit, remainingSize: x.remainingSize, scopeKey: x.scopeKey })),
    duplicateReturnedOriginal: duplicate.fillId === b.fillId,
    reloadedClosedFillCount: reloaded.readClosedTrades().length, reloadedOpenCount: reloaded.openTrades.size,
    stats: reloaded.getStats() });
  const ecm = new ExitContractManager();
  results.push({ case: 'regime_invalidation_requires_missing_transport_field',
    productionShaped: ecm.checkInvalidationConditions(['regime_change'], { entryIndicators: { trend: 'bullish' } }, { trend: 'bearish' }),
    explicitlyWired: ecm.checkInvalidationConditions(['regime_change'], { entryIndicators: { regime: 'bull' } }, { regime: 'bear' }) });
  process.stdout.write('RECONCILIATION_DIAGNOSTIC_RESULT '+JSON.stringify({ schema: 1, cases: results })+'\n');
}
main().catch(error => { console.error('RECONCILIATION_DIAGNOSTIC_FAILURE', error.stack); process.exitCode = 1; });
