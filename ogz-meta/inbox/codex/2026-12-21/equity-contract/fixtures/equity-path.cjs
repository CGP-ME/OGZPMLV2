'use strict';

// Real accounting/execution methods; all account data and transport are synthetic.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
require(root + '/test/fixtures/canonical-config-snapshot')();
const Config = require(root + '/foundation/ConfigLoader');
const State = require(root + '/core/StateManager');
const state = State.getInstance();
const Executor = require(root + '/core/OrderExecutor');
const Policy = require(root + '/core/PolicyBuilder');
const exits = require(root + '/core/ExitContractManager').getInstance();
const { TradeJournalBridge } = require(root + '/core/TradeJournalBridge');
const { subscribeTrace } = require(root + '/core/TraceSpine');
const before = process.argv.includes('before');
let now = Date.UTC(2026, 11, 18, 15);
Date.now = () => now;
const traces = [], frames = [], observations = [];
subscribeTrace(event => traces.push(event));
const scope = { brokerId: 'kraken', accountId: 'synthetic-equity-contract',
  accountIdSource: 'fixture', assetClass: 'crypto', executionMode: 'paper', timeframe: '5m' };
const bridge = new TradeJournalBridge({ readState: () => state.getState(),
  readReplayHistory: () => ({ ok: true, priceHistory: [] }), readRuntimeScope: () => scope,
  send: () => {}, emitTrace: () => {}, readDashboardSocket: () => null }, {
  ...Config.get('internals.journal'), journalRoot: root + '/data/equity-contract-journal', startingBalance: 1000,
});
const ctx = { config: { ...scope, tradingMode: 'PAPER' }, paperTrading: true,
  backtestMode: false, backtestFast: true, runner: { journalBridge: bridge, isSessionRoutingActive: () => false },
  orderRouter: { normalizeSymbol: symbol => symbol,
    sendOrder: async () => assert.fail('No real broker order may be sent'),
    getExecutionOrder: async () => assert.fail('No real broker query may be sent'),
    cancelExecutionOrder: async () => assert.fail('No real broker cancellation may be sent') },
  logTrade: () => {}, notifyTrade: async () => {}, notifyTradeClose: async () => {},
  discordNotifier: { notifyTrade: () => {} }, performanceAnalyzer: { processTrade: () => {} },
  safetyNet: { updateTradeResult: () => {} },
};
const executor = new Executor(ctx);
const candlePrice = require('./candle-price.cjs')(scope);
state.dashboardWs = { readyState: 1, send: text => frames.push(JSON.parse(text)) };
function contract() {
  return exits.createExitContract('BreakRetest', { confidence: 0.8 }, { timeframe: '5m', volatility: 0.5 });
}
function valuation(callerPrice) {
  const equity = state.getEquity(callerPrice);
  const available = state.getAvailableCapital(callerPrice);
  state.broadcastToDashboard({}, { source: 'synthetic-equity-contract' });
  const packet = frames.at(-1);
  return { callerPrice, equity, available, integrity: structuredClone(state.get('equityIntegrity')),
    packet: { equity: packet.equity, totalPnL: packet.totalPnL, unrealizedPnL: packet.unrealizedPnL,
      pnlStatus: packet.pnlStatus, pnlMissingPriceSymbols: packet.pnlMissingPriceSymbols,
      equityIntegrity: packet.equityIntegrity, positions: packet.positions } };
}
async function open(symbol, direction, size = 100, price = 100) {
  const exitContract = contract();
  const frozenExitPolicy = Policy.buildForTrade({ strategyName: 'BreakRetest', configuration: Config.getReceipt(),
    exitContract, nowMs: now, volatility: 0.5, confidence: 0.8, marketCondition: 'trending', entryDirection: direction });
  const id = `synthetic-${direction}-${symbol}-${now++}`;
  const result = await state.openPosition(size, price, { ...scope, symbol, orderId: id,
    action: direction === 'long' ? 'BUY' : 'SELL_SHORT', direction, confidence: 80,
    traceId: id, signalId: id, decisionId: id, entryStrategy: 'BreakRetest',
    executionRoute: 'simulated', executionVenue: 'kraken', entryOrderQuantity: size / price,
    remainingOrderQuantity: size / price, entryOrderQuantityUnit: 'base', remainingOrderQuantityUnit: 'base',
    exitContract, frozenExitPolicy });
  assert.equal(result.success, true, JSON.stringify(result));
  assert.equal(bridge.recordEntry(state.get('activeTrades').get(id)).journalRecorded, true);
  return id;
}
async function request(action, symbol, price, id, extra = {}) {
  now += 1000;
  // The runner supplies the execution symbol's native mark before execution.
  state.updateLastPrice(symbol, price, now);
  const history = Array.from({ length: 80 }, (_, i) => ({ ...scope, symbol,
    t: now - (80 - i) * 300000, etime: now - (79 - i) * 300000,
    o: price, h: price * 1.001, l: price * .999, c: price, v: 100, historyComplete: true }));
  const start = traces.length;
  const result = await executor.executeTrade({ action, confidence: 80, traceId: id, signalId: id,
    decisionId: id, ledgerData: { candleTimestamp: now, strategySignals: [],
      orchestratorDecision: { winnerStrategy: 'BreakRetest', finalConfidence: .8, reason: 'synthetic equity contract' },
      exitContract: { ...contract(), strategyName: 'BreakRetest' } }, ...extra }, { totalConfidence: 80 }, price,
    { rsi: 50, trend: action === 'SELL_SHORT' ? 'down' : 'up', volatility: .01 }, [], null,
    { winnerStrategy: 'BreakRetest', sizingMultiplier: 1, exitContract: contract(), marketCondition: 'trending' },
    symbol, '5m', { priceHistory: history,
      executionPriceEvidence: { symbol, price, eventTimeMs: now, source: 'synthetic-native-mark' } });
  return { result, orderPlan: traces.slice(start).find(e => e.event === 'ORDER_PLAN') ?? null,
    blocked: traces.slice(start).filter(e => e.event === 'ORDER_BLOCKED'),
    positions: structuredClone([...state.get('activeTrades').values()]),
    paused: state.isPaused(), halts: structuredClone(state.get('symbolEntryHalts')) };
}

(async () => {
  for (const direction of ['long', 'short']) {
    assert.equal(state.initializeFreshState(1000, { source: 'synthetic-equity-contract' }).success, true);
    state.state.lastPriceTimes.clear();
    const id = await open('AAA', direction);
    const base = state.get('initialBalance') + state.get('realizedPnL');
    const missing = [1, 100, 500, 50000].map(valuation);
    if (!before) for (const item of missing) {
      assert.equal(item.equity, null); assert.equal(item.available, null);
      assert.equal(item.integrity.status, 'untrusted');
      assert.deepEqual(item.integrity.missingPriceSymbols, ['AAA']);
      assert.equal(item.packet.equity, null); assert.equal(item.packet.totalPnL, null);
      assert.equal(item.packet.equityIntegrity.status, 'untrusted');
      assert.equal(item.packet.positions[0].currentPrice, null);
      assert.equal(item.packet.positions[0].unrealizedPnL, null);
    }
    const missingPricePacket = candlePrice();
    if (!before) { assert.equal(missingPricePacket.equity, null); assert.equal(missingPricePacket.data.totalPnL, null); assert.equal(missingPricePacket.equityIntegrity.status, 'untrusted'); }
    state.updateLastPrice('BTC-USD', 50000, now);
    const entryAttempt = await request(direction === 'long' ? 'BUY' : 'SELL_SHORT', 'BTC-USD', 50000, `entry-missing-${direction}`);
    if (!before) {
      assert.equal(entryAttempt.result.reason, 'equity_unavailable');
      assert.equal(entryAttempt.result.orderAccepted, false);
      assert.equal(entryAttempt.orderPlan, null);
      assert.equal(entryAttempt.positions.length, 1);
      assert.deepEqual(entryAttempt.halts, {}); assert.equal(entryAttempt.paused, false);
    }
    // A separate account reset keeps the before/after entry consequence from altering the reload control.
    assert.equal(state.initializeFreshState(1000, { source: 'synthetic-reload-control' }).success, true);
    const heldId = await open('AAA', direction);
    const reloadBase = state.get('initialBalance') + state.get('realizedPnL');
    assert.equal(state.save().success, true);
    state.load();
    const missingReload = valuation(50000);
    if (!before) assert.equal(missingReload.equity, null);
    state.updateLastPrice('AAA', 101, now);
    const recovered = valuation(50000);
    assert.equal(recovered.equity, reloadBase + (direction === 'long' ? 1 : -1));
    assert.equal(recovered.integrity.status, 'trusted');
    const recoveredPricePacket = candlePrice();
    assert.equal(recoveredPricePacket.equity, recovered.equity);
    const panels = require('./dashboard-consumers.cjs')(recovered.packet, missing[3].packet, !before && !process.argv.includes('ui-scan'));
    const recoveredEntry = await request(direction === 'long' ? 'BUY' : 'SELL_SHORT', 'BTC-USD', 50000, `entry-recovered-${direction}`);
    assert.equal(recoveredEntry.result.success, true, JSON.stringify(recoveredEntry.result));
    assert.equal(recoveredEntry.positions.find(p => p.symbol === 'BTC-USD').ledgerData.positionSizing.accountEquity, recovered.equity);
    assert.ok(recoveredEntry.positions.some(p => p.symbol === 'BTC-USD'));
    // Missing AAA valuation cannot prevent a priced BTC exit from reaching completion.
    state.state.lastPrices.delete('AAA');
    const btc = state.getTradesBySymbol('BTC-USD')[0];
    const exit = await request(direction === 'long' ? 'SELL' : 'COVER', 'BTC-USD', 50000,
      `exit-with-other-unpriced-${direction}`, { targetTradeId: btc.orderId, exitReason: 'synthetic_equity_control' });
    assert.equal(exit.result.success, true, JSON.stringify(exit.result));
    assert.equal(state.getTradesBySymbol('BTC-USD').length, 0);
    assert.ok(state.get('activeTrades').has(heldId));
    assert.deepEqual(state.get('symbolEntryHalts'), {});
    const afterExit = valuation(1);
    if (!before) assert.equal(afterExit.equity, null);
    const invalid = [];
    for (const value of [0, -1, NaN, Infinity, '101']) {
      state.state.lastPrices.set('AAA', value);
      const measured = valuation(50000);
      if (!before) { assert.equal(measured.equity, null); assert.equal(measured.packet.equity, null); }
      invalid.push({ value: String(value), equity: measured.equity, integrity: measured.integrity });
    }
    state.state.lastPrices.delete('AAA');
    state.updateLastPrice('AAA', 101, now + 1);
    const finalRecovery = valuation(50000);
    assert.equal(finalRecovery.integrity.status, 'trusted');
    observations.push({ direction, base, missing, missingPricePacket, recoveredPricePacket, panels, entryAttempt, missingReload, recovered,
      recoveredEntry, exit, afterExit, invalid, finalRecovery });
  }
  const source = {};
  for (const filename of Object.keys(require.cache).filter(f => f.startsWith(root + '/') && !f.includes('/node_modules/'))) {
    source[filename.slice(root.length + 1)] = crypto.createHash('sha256').update(fs.readFileSync(filename)).digest('hex');
  }
  fs.writeSync(1, '\nEQUITY_CONTRACT_RESULT ' + JSON.stringify({ before, source, observations,
    limits: ['Synthetic data and clock; real valuation, executor, persistence and journal.',
      'No natural broker fill, production activation, full runner or rendered browser proof.',
      'Future/stale timestamp eligibility is a separate retained defect, not repaired by this change.'] }) + '\n');
  process.exit(0);
})().catch(error => { console.error(error.stack); process.exit(1); });
