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
    sendOrder: async () => assert.fail('External broker order prohibited'),
    getExecutionOrder: async () => assert.fail('External broker query prohibited'),
    cancelExecutionOrder: async () => assert.fail('External broker cancellation prohibited') },
  logTrade: () => {}, notifyTrade: async () => {}, notifyTradeClose: async () => {},
  discordNotifier: { notifyTrade: () => {} }, performanceAnalyzer: { processTrade: () => {} },
  safetyNet: { updateTradeResult: () => {} },
});

async function entryAndProjection(label, action) {
  assert.equal(state.initializeFreshState(1000, { source: label }).success, true);
  clock += 300000;
  const symbol = 'OWNERPROOF';
  const history = Array.from({ length: 80 }, (_, i) => ({ ...scope, symbol,
    t: clock - (80 - i) * 300000, etime: clock - (79 - i) * 300000,
    o: 5, h: 5.01, l: 4.99, c: 5, v: 100, historyComplete: true }));
  state.updateLastPrice(symbol, 5, clock, clock);
  const contract = exits.createExitContract('BreakRetest', { confidence: .8 }, { timeframe: '5m', volatility: .5 });
  const id = label + '-' + action;
  const decision = { action, confidence: 80, traceId: id, signalId: id, decisionId: id,
    ledgerData: { candleTimestamp: clock, strategySignals: [],
      orchestratorDecision: { winnerStrategy: 'BreakRetest', finalConfidence: .8, reason: 'synthetic owner proof' },
      exitContract: { ...contract, strategyName: 'BreakRetest' } } };
  const opened = await executor.executeTrade(decision, { totalConfidence: 80 }, 5,
    { rsi: 50, trend: action === 'BUY' ? 'up' : 'down', volatility: .01 }, [], null,
    { winnerStrategy: 'BreakRetest', sizingMultiplier: 1, exitContract: contract, marketCondition: 'trending' },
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
  const socket = new EventEmitter();
  socket.readyState = 1;
  const messages = [];
  socket.send = data => messages.push(JSON.parse(data));
  state.setDashboardWs(socket);
  socket.emit('close');
  const frame = messages.find(m => m.type === 'state_update');
  assert.ok(frame);
  assert.equal(frame.positions.length, 1);
  assert.deepEqual(frame.positions, frame.state.positions);
  const expected = variant === 'base' ? null : 'BreakRetest';
  assert.equal(frame.positions[0].strategy, expected);
  const browserResult = receiveInPanel(frame);
  assert.equal(browserResult.length, 1);
  assert.equal(browserResult[0].strategy, expected);
  return { action, storedOwner: savedTrade.entryStrategy, journalOwner: entry.strategy,
    broadcastOwner: frame.positions[0].strategy, panelOwner: browserResult[0].strategy,
    tradeId: savedTrade.orderId, scopeComplete: frame.positions[0].scopeComplete,
    reloadPreservedSerializedTrade: true, equity: state.getEquity() };

}

// A minimal DOM transport boundary executes the unmodified panel registration and
// state_update handler. This is consumer execution, not browser visual proof.
function receiveInPanel(frame) {
  const handlers = new Map(); let panel;
  const element = () => ({ dataset: {}, children: [], innerHTML: '', textContent: '',
    classList: { add() {}, remove() {}, toggle() {} }, appendChild(child) { this.children.push(child); },
    querySelector() { return element(); }, addEventListener() {}, remove() {} });
  const rootElement = element();
  const document = { getElementById: id => id === 'openPositions' ? rootElement : null,
    createElement: element, head: element() };
  const OGZ = { register: (name, api) => { assert.equal(name, 'OpenPositions'); panel = api; },
    get: name => name === 'Socket' ? { registerHandler: (event, handler) => handlers.set(event, handler) } : null,
    bus: { on() {} } };
  const context = vm.createContext({ window: { OGZ }, document, console,
    setInterval: () => 1, clearInterval() {}, setTimeout: fn => { fn(); return 1; }, Date });
  vm.runInContext(fs.readFileSync(root + '/public/js/panels/open-positions.js', 'utf8'), context,
    { filename: 'public/js/panels/open-positions.js' });
  panel.init();
  assert.equal(panel._compute().mounted, true);
  handlers.get('state_update')(frame);
  const positions = JSON.parse(JSON.stringify(panel.getPositions()));
  panel.teardown();
  return positions;
}

(async () => {
  const results = [];
  for (const action of ['BUY', 'SELL_SHORT']) results.push(await entryAndProjection('canonical-owner', action));
  const examples = [
    { label: 'canonical-conflicting-legacy', fields: { entryStrategy: 'BreakRetest', strategy: 'LegacyOther', source: 'OtherSource' }, base: 'LegacyOther', candidate: 'BreakRetest' },
    { label: 'legacy-strategy', fields: { strategy: 'LegacyStrategy', source: 'OtherSource' }, base: 'LegacyStrategy', candidate: 'LegacyStrategy' },
    { label: 'legacy-source', fields: { source: 'LegacySource' }, base: 'LegacySource', candidate: 'LegacySource' },
    { label: 'unknown-owner', fields: {}, base: null, candidate: null },
  ];
  const template = structuredClone(state.getTradesBySymbol('OWNERPROOF')[0]);
  const contrasts = examples.map(example => {
    const trade = { ...template };
    delete trade.entryStrategy; delete trade.strategy; delete trade.source;
    Object.assign(trade, example.fields);
    const row = state._buildScopedDashboardPositions({ activeTrades: new Map([[trade.orderId, trade]]), lastPrices: new Map() })[0];
    assert.ok(row, example.label);
    assert.equal(row.strategy, example[variant === 'base' ? 'base' : 'candidate'], example.label);
    return { label: example.label, inputFields: example.fields, observedOwner: row.strategy };
  });
  fs.writeSync(1, '\nPOSITION_OWNER_RESULT ' + JSON.stringify({ variant, results, contrasts,
    limits: ['Synthetic inputs; real ConfigLoader, executor, entry journal, StateManager save/reload and broadcast.',
      'Unmodified frontend state_update handler and getPositions executed with a minimal DOM boundary.',
      'No broker request, production configuration change, forced production trade or visual browser acceptance.'] }) + '\n');
  process.exit(0);
})().catch(error => { console.error(error.stack); process.exit(1); });
