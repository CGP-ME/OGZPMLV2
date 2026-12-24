'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
const before = process.argv.includes('before');
if (process.argv.includes('candidate')) require('./apply-sizing-candidate.cjs');
require(root + '/test/fixtures/canonical-config-snapshot')();
const Config = require(root + '/foundation/ConfigLoader');
const state = require(root + '/core/StateManager').getInstance();
const Executor = require(root + '/core/OrderExecutor');
const exits = require(root + '/core/ExitContractManager').getInstance();
const { TradeJournalBridge } = require(root + '/core/TradeJournalBridge');
let now = Date.UTC(2026, 11, 24, 12);
Date.now = () => now;
const scope = { brokerId: 'kraken', accountId: 'synthetic-sizing-display', accountIdSource: 'fixture',
  assetClass: 'crypto', executionMode: 'paper', timeframe: '5m' };
const bridge = new TradeJournalBridge({ readState: () => state.getState(), readReplayHistory: () => ({ ok: true, priceHistory: [] }),
  readRuntimeScope: () => scope, send() {}, emitTrace() {}, readDashboardSocket: () => null },
  { ...Config.get('internals.journal'), journalRoot: root + '/data/sizing-display-journal', startingBalance: 1000 });
const executor = new Executor({ config: { ...scope, tradingMode: 'PAPER' }, paperTrading: true, backtestMode: false, backtestFast: true,
  runner: { journalBridge: bridge, isSessionRoutingActive: () => false },
  orderRouter: { normalizeSymbol: x => x, sendOrder: async () => assert.fail('No broker calls'),
    getExecutionOrder: async () => assert.fail('No broker queries'), cancelExecutionOrder: async () => assert.fail('No broker cancellations') },
  logTrade() {}, notifyTrade: async () => {}, notifyTradeClose: async () => {}, discordNotifier: { notifyTrade() {} },
  performanceAnalyzer: { processTrade() {} }, safetyNet: { updateTradeResult() {} } });
const frames = [];
state.dashboardWs = { readyState: 1, send: s => frames.push(JSON.parse(s)) };

class Node {
  constructor(tag) { this.tag = tag; this.children = []; this.dataset = {}; this.style = {}; this._text = ''; this._html = ''; }
  set textContent(v) { this._text = String(v); this.children = []; }
  get textContent() { return this._text + this.children.map(x => typeof x === 'string' ? x : x.textContent).join('\n'); }
  set innerHTML(v) { this._html = v; this.children = []; }
  get innerHTML() { return this._html; }
  append(...nodes) { this.children.push(...nodes); }
  appendChild(n) { this.children.push(n); return n; }
  replaceChildren(...nodes) { this._text = ''; this._html = ''; this.children = nodes; }
}
const panel = new Node('div'), modules = new Map(), handlers = new Map();
const document = { getElementById: id => id === 'sizePreview' ? panel : null, createElement: tag => new Node(tag), head: new Node('head'), addEventListener() {} };
const socket = { registerHandler: (kind, fn) => handlers.set(kind, fn) };
const OGZ = { get: name => name === 'Socket' ? socket : modules.get(name), register: (name, api) => modules.set(name, api) };
vm.runInNewContext(fs.readFileSync('public/js/panels/size-preview.js', 'utf8'), { window: { OGZ }, document, console, Date });
modules.get('SizePreview').init();
const emit = (kind, message) => handlers.get(kind)?.(message);
const text = () => panel.textContent + panel.innerHTML;
const observations = [];
function snapshot() { state.broadcastToDashboard({}, { source: 'synthetic-sizing-display' }); return { ...frames.at(-1), ownerId: 'synthetic-bot-A' }; }

async function entry(direction, symbol, price) {
  now += 1000;
  state.updateLastPrice(symbol, price, now);
  const contract = exits.createExitContract('BreakRetest', { confidence: .8 }, { timeframe: '5m', volatility: .5 });
  const id = 'synthetic-' + direction;
  const history = Array.from({ length: 80 }, (_, i) => ({ ...scope, symbol, t: now - (80 - i) * 300000, etime: now - (79 - i) * 300000,
    o: price, h: price * 1.001, l: price * .999, c: price, v: 100, historyComplete: true }));
  const result = await executor.executeTrade({ action: direction === 'long' ? 'BUY' : 'SELL_SHORT', confidence: 80,
    traceId: id, signalId: id, decisionId: id, ledgerData: { candleTimestamp: now, strategySignals: [],
      orchestratorDecision: { winnerStrategy: 'BreakRetest', finalConfidence: .8, reason: 'synthetic sizing display' }, exitContract: contract } },
    { totalConfidence: 80 }, price, { rsi: 50, trend: direction === 'long' ? 'up' : 'down', volatility: .01 }, [], null,
    { winnerStrategy: 'BreakRetest', sizingMultiplier: 1.2, sizingContributors: {}, exitContract: contract, marketCondition: 'trending' },
    symbol, '5m', { priceHistory: history, executionPriceEvidence: { symbol, price, eventTimeMs: now, source: 'synthetic-native-mark' } });
  assert.equal(result.success, true, JSON.stringify(result));
  return state.getTradesBySymbol(symbol)[0];
}

(async () => {
  assert.equal(state.initializeFreshState(1000, { source: 'synthetic-sizing-display' }).success, true);
  emit('price', { data: { equity: 1000, price: 100, indicators: { atr: 1 } } });
  emit('signal_analysis', { signal: { direction: 'hold', confidence: 0 } });
  emit('state_update', snapshot());
  observations.push({ case: 'flat_hold', text: text(), compute: modules.get('SizePreview')._compute?.() });
  if (before) {
    assert.equal(modules.get('SizePreview')._compute().ready, true);
    assert.match(text(), /cap 50% equity/);
  } else {
    assert.match(text(), /No open positions/);
    assert.doesNotMatch(text(), /cap 50% equity|Max Loss|\$[0-9]/);
  }
  for (const [direction, symbol, price] of [['long', 'BTC-USD', 50000], ['short', 'ETH-USD', 2000]]) {
    const trade = await entry(direction, symbol, price);
    const journal = bridge._getJournalBundleForOrderId(trade.orderId).journal.openTrades.get(trade.orderId);
    assert.deepEqual(journal.positionSizing, JSON.parse(JSON.stringify(trade.decisionLedger.positionSizing)));
    const s = snapshot();
    const projected = s.state.positions.find(p => p.tradeId === trade.id);
    emit('state_update', s);
    observations.push({ case: direction, source: trade.decisionLedger.positionSizing, projected: projected.entrySizing ?? null, text: text() });
    if (before) assert.equal(projected.entrySizing, undefined);
    else {
      assert.deepEqual(projected.entrySizing, JSON.parse(JSON.stringify(trade.decisionLedger.positionSizing)));
      assert.notEqual(projected.entrySizing, trade.decisionLedger.positionSizing);
      assert.match(text(), new RegExp(symbol));
      assert.ok(text().includes('$' + trade.decisionLedger.positionSizing.finalSizeUsd.toFixed(2)));
      assert.ok(text().includes('$' + trade.decisionLedger.positionSizing.accountEquity.toFixed(2)));
      assert.match(text(), /Executed entry/); assert.doesNotMatch(text(), /cap 50% equity|Max Loss/);
    }
  }
  if (!before) {
    const s = snapshot();
    const original = text();
    emit('price', { data: { equity: 999999, price: 1, indicators: { atr: 999 } } });
    emit('signal_analysis', { signal: { direction: 'buy', confidence: .99 } });
    emit('bot_thinking', { confidence: .01 });
    assert.equal(text(), original, 'Live tick/confidence changes must not recalculate historical sizing');
    state.save(); state.load();
    emit('state_update', snapshot());
    assert.equal(text(), original, 'Saved/reloaded positions retain entry sizing');
    const missing = structuredClone(s); missing.state.positions[0].entrySizing = null;
    emit('state_update', missing); assert.match(text(), /Sizing receipt unavailable for this position/);
    assert.match(text(), /ETH-USD/, 'Other position remains visible');
    const nonfinite = structuredClone(s); nonfinite.state.positions[0].entrySizing.finalSizeUsd = null;
    emit('state_update', nonfinite); assert.match(text(), /Executed entry\nUnavailable/);
    emit('socket_disconnected', {}); assert.match(text(), /Disconnected/); assert.doesNotMatch(text(), /\$[0-9]/);
    emit('state_update', s); assert.equal(text(), original);
    emit('state_update', { ownerId: 'synthetic-bot-B', timestamp: now, state: { positions: [] } });
    assert.match(text(), /synthetic-bot-B/); assert.doesNotMatch(text(), /synthetic-bot-A|BTC-USD|ETH-USD/);
    emit('state_update', { ownerId: s.ownerId, state: { positions: [] } });
    assert.match(text(), /No open positions/); assert.doesNotMatch(text(), /BTC-USD|ETH-USD/);
    emit('state_update', { state: { positions: s.state.positions } });
    assert.match(text(), /owner unavailable/); assert.doesNotMatch(text(), /\$[0-9]/);
    observations.push({ case: 'contrasts', result: 'tick/hold independence, reload, missing receipt, absent value, disconnect/reconnect, flat, missing owner' });
  }
  const source = Object.fromEntries(['core/StateManager.js', 'public/js/panels/size-preview.js'].map(p => [p, crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')]));
  console.log('SIZING_BROWSER_RESULT ' + JSON.stringify({ before, source, observations, limits: 'Synthetic actual executor/state/journal/persistence and production renderer with recording DOM/socket. Live Chromium observation is separate.' }));
  process.exit(0);
})().catch(error => { console.error(error.stack); process.exit(1); });
