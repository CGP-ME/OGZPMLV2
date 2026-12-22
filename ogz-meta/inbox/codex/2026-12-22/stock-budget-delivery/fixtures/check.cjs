'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
require(root + '/test/fixtures/canonical-config-snapshot')();
const Config = require(root + '/foundation/ConfigLoader');
const state = require(root + '/core/StateManager').getInstance();
const Executor = require(root + '/core/OrderExecutor');
const exits = require(root + '/core/ExitContractManager').getInstance();
const { TradeJournalBridge } = require(root + '/core/TradeJournalBridge');
const { subscribeTrace } = require(root + '/core/TraceSpine');
const variant = process.argv[2];
let clock = Date.UTC(2026, 11, 21, 16);
Date.now = () => clock;
const scope = { brokerId: 'alpaca', accountId: 'synthetic-stock-budget', accountIdSource: 'fixture',
  assetClass: 'stocks', executionMode: 'paper', timeframe: '5m' };
const events = [];
subscribeTrace(event => events.push(event));
const bridge = new TradeJournalBridge({ readState: () => state.getState(),
  readReplayHistory: () => ({ ok: true, priceHistory: [] }), readRuntimeScope: () => scope,
  send: () => {}, emitTrace: () => {}, readDashboardSocket: () => null }, {
  ...Config.get('internals.journal'), journalRoot: root + '/data/stock-budget-journal', startingBalance: 1000,
});
const executor = new Executor({ config: { ...scope, tradingMode: 'PAPER' }, paperTrading: true,
  backtestMode: false, backtestFast: true,
  runner: { journalBridge: bridge, isSessionRoutingActive: () => false },
  orderRouter: { normalizeSymbol: value => value,
    sendOrder: async () => assert.fail('No external broker order permitted'),
    getExecutionOrder: async () => assert.fail('No external broker query permitted'),
    cancelExecutionOrder: async () => assert.fail('No external broker cancellation permitted') },
  logTrade: () => {}, notifyTrade: async () => {}, notifyTradeClose: async () => {},
  discordNotifier: { notifyTrade: () => {} }, performanceAnalyzer: { processTrade: () => {} },
  safetyNet: { updateTradeResult: () => {} },
});

function journalEntries() {
  const directory = root + '/data/stock-budget-journal';
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { recursive: true }).filter(f => f.endsWith('.jsonl'))
    .flatMap(f => fs.readFileSync(directory + '/' + f, 'utf8').split('\n').filter(Boolean).map(JSON.parse))
    .filter(row => row.event === 'ENTRY');
}

function contract() {
  return exits.createExitContract('BreakRetest', { confidence: .8 }, { timeframe: '5m', volatility: .5 });
}

async function exercise(action, price, label) {
  assert.equal(state.initializeFreshState(1000, { source: 'synthetic-stock-budget' }).success, true);
  clock += 300000;
  const symbol = 'BUDGET';
  const history = Array.from({ length: 80 }, (_, i) => ({ ...scope, symbol,
    t: clock - (80 - i) * 300000, etime: clock - (79 - i) * 300000,
    o: price, h: price * 1.001, l: price * .999, c: price, v: 100, historyComplete: true }));
  state.updateLastPrice(symbol, price, clock, clock);
  const id = label + '-' + action;
  const start = events.length;
  const journalStart = journalEntries().length;
  const decision = { action, confidence: 80, traceId: id, signalId: id, decisionId: id,
    ledgerData: { candleTimestamp: clock, strategySignals: [],
      orchestratorDecision: { winnerStrategy: 'BreakRetest', finalConfidence: .8, reason: 'synthetic budget check' },
      exitContract: { ...contract(), strategyName: 'BreakRetest' } } };
  const result = await executor.executeTrade(decision, { totalConfidence: 80 }, price,
    { rsi: 50, trend: action === 'SELL_SHORT' ? 'down' : 'up', volatility: .01 }, [], null,
    { winnerStrategy: 'BreakRetest', sizingMultiplier: 1, exitContract: contract(), marketCondition: 'trending' },
    symbol, '5m', { priceHistory: history,
      executionPriceEvidence: { symbol, price, eventTimeMs: clock, source: 'synthetic-native-mark' } });
  const relevant = events.slice(start);
  const trades = structuredClone(state.getTradesBySymbol(symbol));
  const journal = journalEntries().slice(journalStart);
  const observed = { label, action, price, result,
    plan: relevant.find(e => e.event === 'ORDER_PLAN') ?? null,
    blocked: relevant.filter(e => e.event === 'ORDER_BLOCKED'),
    trades: trades.map(t => ({ orderId: t.orderId, action: t.action, direction: t.direction,
      entryStrategy: t.entryStrategy, entryPrice: t.entryPrice, sizeUsd: t.sizeUsd,
      entryOrderQuantity: t.entryOrderQuantity, entryOrderQuantityUnit: t.entryOrderQuantityUnit })),
    journal: journal.map(row => ({ orderId: row.orderId, direction: row.direction, size: row.size,
      entryPrice: row.entryPrice, fees: row.fees, entryStrategy: row.entryStrategy, positionSizing: row.positionSizing })),
    equity: state.getEquity(), available: state.getAvailableCapital() };
  assert.equal(journal.length, trades.length);
  for (const trade of trades) {
    const record = journal.find(row => row.orderId === trade.orderId);
    assert.equal(record.size, trade.sizeUsd);
    assert.equal(record.entryPrice, trade.entryPrice);
    assert.equal(record.entryStrategy, trade.entryStrategy);
  }
  assert.equal(state.save().success, true);
  state.load();
  assert.deepEqual(state.getTradesBySymbol(symbol).map(t => t.orderId), trades.map(t => t.orderId));
  observed.reloadTradeIds = state.getTradesBySymbol(symbol).map(t => t.orderId);
  const incompatible = label === 'minimum_exceeds_selected_budget'
    || (label === 'minimum_at_budget_before_slippage' && action === 'BUY');
  if (incompatible) {
    if (variant === 'base') {
      assert.equal(result.success, true, JSON.stringify(result));
      assert.equal(trades[0].entryOrderQuantity, 2);
    } else {
      assert.equal(result.success, false, JSON.stringify(result));
      assert.match(result.reason, /^stock_share_range_impossible/);
      assert.equal(trades.length, 0);
      assert.equal(observed.plan, null);
    }
  } else {
    assert.equal(result.success, true, JSON.stringify(result));
    assert.equal(trades.length, 1);
    assert.equal(trades[0].entryStrategy, 'BreakRetest');
    assert.ok(Number.isInteger(trades[0].entryOrderQuantity));
  }
  return observed;
}

(async () => {
  const cases = [];
  for (const action of ['BUY', 'SELL_SHORT']) {
    cases.push(await exercise(action, 10, 'minimum_exceeds_selected_budget'));
    cases.push(await exercise(action, 5, 'affordable_whole_shares'));
    cases.push(await exercise(action, 8.5, 'minimum_at_budget_before_slippage'));
  }
  const slippageDomain = [-.1, 0, .0005, .9, 1, 1.01].map(value => {
    const config = Config.getAll();
    config.fees.slippage = value;
    const errors = Config.validate(config).errors.filter(error => error.startsWith('FEE_SLIPPAGE'));
    const shouldRefuse = value < 0 || (variant !== 'base' && value >= 1);
    assert.equal(errors.length > 0, shouldRefuse);
    return { value, errors };
  });
  const source = {};
  for (const filename of Object.keys(require.cache).filter(f => f.startsWith(root + '/') && !f.includes('/node_modules/'))) {
    source[filename.slice(root.length + 1)] = crypto.createHash('sha256').update(fs.readFileSync(filename)).digest('hex');
  }
  fs.writeSync(1, '\nSTOCK_BUDGET_RESULT ' + JSON.stringify({ variant, slippageDomain,
    configured: { basePercent: Config.get('positionSizing.basePositionSize'),
      shareRange: Config.get('entryLogic.sizing.stockShareRange'), slippage: Config.get('fees.slippage') },
    cases, source, limits: ['Synthetic inputs and isolated transport; production executor, accounting and persistence.',
      'No natural broker fill or production activation is established by this probe.'] }) + '\n');
  process.exit(0);
})().catch(error => { console.error(error.stack); process.exit(1); });
