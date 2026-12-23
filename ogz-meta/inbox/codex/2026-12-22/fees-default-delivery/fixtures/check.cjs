'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
require(root + '/test/fixtures/canonical-config-snapshot')();
const Config = require(root + '/foundation/ConfigLoader');
const state = require(root + '/core/StateManager').getInstance();
const Executor = require(root + '/core/OrderExecutor');
const exits = require(root + '/core/ExitContractManager').getInstance();
const { TradeJournalBridge } = require(root + '/core/TradeJournalBridge');
const variant = process.argv[2];
const scope = { brokerId: 'alpaca', accountId: 'synthetic-fee-proof', accountIdSource: 'fixture',
  assetClass: 'stocks', executionMode: 'paper', timeframe: '5m' };
let clock = Date.UTC(2026, 11, 21, 16);
Date.now = () => clock;
const bridge = new TradeJournalBridge({ readState: () => state.getState(),
  readReplayHistory: () => ({ ok: true, priceHistory: [] }), readRuntimeScope: () => scope,
  send: () => {}, emitTrace: () => {}, readDashboardSocket: () => null }, {
  ...Config.get('internals.journal'), journalRoot: root + '/data/fee-proof-journal', startingBalance: 1000,
});
const executor = new Executor({ config: { ...scope, tradingMode: 'PAPER' }, paperTrading: true,
  backtestMode: false, backtestFast: true,
  runner: { journalBridge: bridge, isSessionRoutingActive: () => false },
  orderRouter: { normalizeSymbol: value => value,
    sendOrder: async () => assert.fail('External broker order prohibited'),
    getExecutionOrder: async () => assert.fail('External broker query prohibited'),
    cancelExecutionOrder: async () => assert.fail('External broker cancellation prohibited') },
  logTrade: () => {}, notifyTrade: async () => {}, notifyTradeClose: async () => {},
  discordNotifier: { notifyTrade: () => {} }, performanceAnalyzer: { processTrade: () => {} },
  safetyNet: { updateTradeResult: () => {} },
});

async function roundTrip(label, action, expectedFee) {
  assert.equal(state.initializeFreshState(1000, { source: label }).success, true);
  clock += 300000;
  const symbol = 'FEEPROOF';
  const history = Array.from({ length: 80 }, (_, i) => ({ ...scope, symbol,
    t: clock - (80 - i) * 300000, etime: clock - (79 - i) * 300000,
    o: 5, h: 5.01, l: 4.99, c: 5, v: 100, historyComplete: true }));
  state.updateLastPrice(symbol, 5, clock, clock);
  const contract = exits.createExitContract('BreakRetest', { confidence: .8 }, { timeframe: '5m', volatility: .5 });
  const id = label + '-' + action;
  const decision = { action, confidence: 80, traceId: id, signalId: id, decisionId: id,
    ledgerData: { candleTimestamp: clock, strategySignals: [],
      orchestratorDecision: { winnerStrategy: 'BreakRetest', finalConfidence: .8, reason: 'synthetic fee proof' },
      exitContract: { ...contract, strategyName: 'BreakRetest' } } };
  const opened = await executor.executeTrade(decision, { totalConfidence: 80 }, 5,
    { rsi: 50, trend: action === 'BUY' ? 'up' : 'down', volatility: .01 }, [], null,
    { winnerStrategy: 'BreakRetest', sizingMultiplier: 1, exitContract: contract, marketCondition: 'trending' },
    symbol, '5m', { priceHistory: history,
      executionPriceEvidence: { symbol, price: 5, eventTimeMs: clock, source: 'synthetic-native-mark' } });
  assert.equal(opened.success, true, JSON.stringify(opened));
  const trade = structuredClone(state.getTradesBySymbol(symbol)[0]);
  assert.equal(trade.entryFee, expectedFee);
  const journalRoot = root + '/data/fee-proof-journal';
  const records = fs.readdirSync(journalRoot, { recursive: true }).filter(f => f.endsWith('.jsonl'))
    .flatMap(f => fs.readFileSync(journalRoot + '/' + f, 'utf8').split('\n').filter(Boolean).map(JSON.parse));
  const entry = records.find(r => r.event === 'ENTRY' && r.orderId === trade.orderId);
  assert.ok(entry);
  assert.equal(entry.fees, expectedFee);
  clock += 300000;
  state.updateLastPrice(symbol, trade.entryPrice, clock, clock);
  const closed = await state.closePosition(trade.entryPrice, false, null, { tradeId: trade.orderId, orderQuantity: trade.entryOrderQuantity });
  assert.equal(closed.success, true, JSON.stringify(closed));
  const equity = state.getEquity();
  assert.equal(equity, 1000 - 2 * expectedFee);
  assert.equal(state.getTradesBySymbol(symbol).length, 0);
  assert.equal(state.save().success, true);
  state.load();
  assert.equal(state.getEquity(), equity);
  return { label, action, configuredFees: Config.get('fees'), entryFee: trade.entryFee,
    journalEntryFee: entry.fees, entryPrice: trade.entryPrice, quantity: trade.entryOrderQuantity,
    closeResult: closed, finalEquity: equity, reloadEquity: state.getEquity() };
}

(async () => {
  const results = [];
  for (const action of ['BUY', 'SELL_SHORT']) results.push(await roundTrip('configured-default', action, variant === 'base' ? .75 : 0));
  fs.writeSync(1, '\nFEE_DEFAULT_RESULT ' + JSON.stringify({ variant, results,
    limits: ['Synthetic inputs; real ConfigLoader load, executor entry, entry journal, StateManager close and reload.',
      'Backtest fee-profile selection is exercised by the separate replay probe.',
      'No broker request, production configuration change or production trade.'] }) + '\n');
  process.exit(0);
})().catch(error => { console.error(error.stack); process.exit(1); });
