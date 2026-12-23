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
const Router = require(root + '/core/OrderRouter');
const Alpaca = require(root + '/brokers/AlpacaAdapter');
const ruleOwner = { _normalizeBrokerName: Router.prototype._normalizeBrokerName,
 getBrokerForSymbol: () => ({ getBrokerName: () => 'alpaca', getLimitPriceRules: (symbol, price) =>
 Alpaca.prototype.getLimitPriceRules.call({toBrokerSymbol: asset => asset}, symbol, price) }) };
const { TradeJournalBridge } = require(root + '/core/TradeJournalBridge');
const variant = process.argv[2];
const { EventEmitter } = require('node:events');
const vm = require('node:vm');
const scope = { brokerId: 'alpaca', accountId: 'synthetic-owner-proof', accountIdSource: 'fixture',
  assetClass: 'stocks', executionMode: 'paper', timeframe: '5m' };
let clock = Date.UTC(2026, 11, 21, 16);
Date.now = () => clock;
const bridge = new TradeJournalBridge({ readState: () => state.getState(),
  readReplayHistory: () => ({ ok: true, priceHistory: [] }), readRuntimeScope: () => scope,
  send: () => {}, emitTrace: () => {}, readDashboardSocket: () => null }, {
  ...Config.get('internals.journal'), journalRoot: root + '/data/owner-proof-journal', startingBalance: 1000,
});
const executor = new Executor({ config: { ...scope, tradingMode: 'PAPER' }, paperTrading: true,
  backtestMode: false, backtestFast: true,
  runner: { journalBridge: bridge, isSessionRoutingActive: () => false },
  orderRouter: { normalizeSymbol: value => value,
    resolveLimitPrice: input => Router.prototype.resolveLimitPrice.call(ruleOwner, input),
    sendOrder: async () => assert.fail('External broker order prohibited'),
    getExecutionOrder: async () => assert.fail('External broker query prohibited'),
    cancelExecutionOrder: async () => assert.fail('External broker cancellation prohibited') },
  logTrade: () => {}, notifyTrade: async () => {}, notifyTradeClose: async () => {},
  discordNotifier: { notifyTrade: () => {} }, performanceAnalyzer: { processTrade: () => {} },
  safetyNet: { updateTradeResult: () => {} },
});

async function entryAndProjection(label, action, orderTypeHint) {
  assert.equal(state.initializeFreshState(1000, { source: label }).success, true);
  clock += 300000;
  const symbol = 'OWNERPROOF';
  const history = Array.from({ length: 80 }, (_, i) => ({ ...scope, symbol,
    t: clock - (80 - i) * 300000, etime: clock - (79 - i) * 300000,
    o: 5, h: 5.01, l: 4.99, c: 5, v: 100, historyComplete: true }));
  state.updateLastPrice(symbol, 5, clock, clock);
  const contract = exits.createExitContract('BreakRetest', { confidence: .8 }, { timeframe: '5m', volatility: .5 });
  const id = label + '-' + action + '-' + orderTypeHint;
  const decision = { action, confidence: 80, traceId: id, signalId: id, decisionId: id,
    ledgerData: { candleTimestamp: clock, strategySignals: [],
      orchestratorDecision: { winnerStrategy: 'BreakRetest', finalConfidence: .8, reason: 'synthetic owner proof' },
      exitContract: { ...contract, strategyName: 'BreakRetest' } } };
  const opened = await executor.executeTrade(decision, { totalConfidence: 80 }, 5,
    { rsi: 50, trend: action === 'BUY' ? 'up' : 'down', volatility: .01 }, [], null,
    { winnerStrategy: 'BreakRetest', sizingMultiplier: 1, exitContract: contract, marketCondition: 'trending',
      ...(orderTypeHint === 'LIMIT' ? {orderTypeHint, limitPrice: action === 'BUY' ? 5.012 : 4.988} : {}) },
    symbol, '5m', { priceHistory: history,
      executionPriceEvidence: { symbol, price: 5, eventTimeMs: clock, source: 'synthetic-native-mark' } });
  assert.equal(opened.success, true, JSON.stringify(opened));
  const trade = structuredClone(state.getTradesBySymbol(symbol)[0]);
  assert.equal(trade.entryStrategy, 'BreakRetest');
  assert.equal(trade.strategy, undefined);
  const journalRoot = root + '/data/owner-proof-journal';
  const records = fs.readdirSync(journalRoot, { recursive: true }).filter(f => f.endsWith('.jsonl'))
    .flatMap(f => fs.readFileSync(journalRoot + '/' + f, 'utf8').split('\n').filter(Boolean).map(JSON.parse));
  const entry = records.find(r => r.event === 'ENTRY' && r.orderId === trade.orderId);
  assert.ok(entry);
  assert.equal(entry.strategy, 'BreakRetest');
  const savedTrade = JSON.parse(JSON.stringify(trade));
  assert.equal(state.save().success, true);
  state.load();
  assert.deepEqual(state.getTradesBySymbol(symbol)[0], savedTrade);
  const entryFile = fs.readdirSync(journalRoot, {recursive: true})
    .find(name => name.endsWith('/' + trade.orderId + '.entry.json'));
  assert.ok(entryFile, 'actual bridge persisted replay entry');
  const capture = JSON.parse(fs.readFileSync(journalRoot + '/' + entryFile, 'utf8'));
  const expected = ['before','base'].includes(variant) ? undefined : trade.entryInstructions;
  assert.deepEqual(entry.entryInstructions, trade.entryInstructions);
  assert.deepEqual(capture.entry.entryInstructions, expected);
  const Replay = require(root + '/core/TradeReplayCapture');
  const replayDir = require('node:path').dirname(journalRoot + '/' + entryFile);
  const reloaded = new Replay({ replayDir, candlesBefore: 80, candlesAfter: 0 });
  const finished = reloaded.captureExitResult(trade.orderId, {
    price: 5, reason: 'synthetic-storage-contrast', pnl: 0, holdTime: 300000,
    exitTimestamp: clock + 300000, accountingBasis: 'synthetic_storage_only', exitFills: []
  }, history, { ...scope, symbol });
  assert.equal(finished.status, 'saved');
  const completed = reloaded.loadReplay(trade.orderId);
  assert.equal(completed.status, 'available');
  assert.deepEqual(completed.data.entry.entryInstructions, expected);
  assert.deepEqual(completed.data.entry, capture.entry);
  return { action, orderTypeHint, owner: trade.entryStrategy, storedInstructions: trade.entryInstructions,
    journalInstructions: entry.entryInstructions, replayInstructions: capture.entry.entryInstructions ?? null,
    completedReplayPreservesEntryAfterReload: true };
}

(async () => {
 const result = [];
 for (const action of ['BUY','SELL_SHORT']) for (const orderType of ['MARKET','LIMIT']) result.push(await entryAndProjection('replay-instructions', action, orderType));
 console.log('REPLAY_INSTRUCTIONS_RESULT '+JSON.stringify({variant,result,
  limits: ['Actual executor entry and journal bridge, persisted entry and replay reload/finalization.',
   'Replay exit is synthetic storage evidence, not an executed trade close or live runtime.']}));
 process.exit(0);
})().catch(e => {console.error(e.stack);process.exit(1);});
