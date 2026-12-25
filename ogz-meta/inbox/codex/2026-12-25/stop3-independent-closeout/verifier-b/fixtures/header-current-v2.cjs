'use strict';

// Independent Astra review. Only synthetic state and transport endpoints.
// Run exclusively through scripts/test-isolated.py; this guard verifies it.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert/strict');
const crypto = require('crypto');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
process.env.PROFILE = 'paper';
// Validation receives synthetic credentials only; the network namespace has no
// access to a broker, and this fixture constructs no broker adapter.
process.env.DOTENV_CONFIG_PATH = '/tmp/header-review-synthetic.env';
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH,
  ['WEBSOCKET_AUTH_TOKEN', 'ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET']
    .map(name => `${name}=synthetic-header-review-${name.toLowerCase()}`).join('\n'));

const headerPath = process.argv[2] || 'public/js/panels/header-strip.js';
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const hash = p => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, p))).digest('hex');
const sourcePaths = [headerPath, 'public/js/websocket.js', 'core/StateManager.js', 'ogzprime-ssl-server.js', 'foundation/ConfigLoader.js', 'core/FeeModel.js', 'scripts/test-isolated.py'];
const report = { source: Object.fromEntries(sourcePaths.map(p => [p, hash(p)])), cases: [] };
const logs = [];
const quietConsole = Object.fromEntries(['log', 'warn', 'error', 'info', 'debug'].map(k => [k, (...args) => logs.push({ level: k, message: args.map(String).join(' ') })]));

// A small DOM adapter observes actual renderer writes. It is not a real browser.
function browser() {
  const nodes = new Map();
  class Element {
    constructor(tag = 'div') { this.tagName = tag; this.dataset = {}; this.style = {}; this.textContent = ''; this.className = ''; this.value = ''; this.attributes = {}; this.events = new Map(); this.children = []; }
    get classList() { const el = this; return {
      add(...v) { el.className = [...new Set([...el.className.split(/\s+/).filter(Boolean), ...v])].join(' '); },
      remove(...v) { el.className = el.className.split(/\s+/).filter(x => !v.includes(x)).join(' '); },
      toggle(v, enabled) { if (enabled) this.add(v); else this.remove(v); },
      contains(v) { return el.className.split(/\s+/).includes(v); }
    }; }
    set innerHTML(html) {
      this.html = html;
      for (const match of html.matchAll(/<([a-z]+)\b([^>]*)>([^<]*)/gi)) {
        const [, tag, attrs, text] = match;
        const id = /\bid="([^"]+)"/.exec(attrs)?.[1];
        const key = /\bdata-k="([^"]+)"/.exec(attrs)?.[1];
        if (!id && !key) continue;
        const el = new Element(tag); el.textContent = text;
        el.className = /\bclass="([^"]*)"/.exec(attrs)?.[1] || '';
        if (id) { el.id = id; nodes.set(id, el); }
        if (key) { el.dataset.k = key; nodes.set(`data-k:${key}`, el); }
      }
    }
    get innerHTML() { return this.html || ''; }
    querySelector(selector) { return selector[0] === '#' ? nodes.get(selector.slice(1)) || null : nodes.get(`data-k:${/data-k="([^"]+)"/.exec(selector)?.[1]}`) || null; }
    addEventListener(k, cb) { this.events.set(k, cb); }
    removeEventListener(k) { this.events.delete(k); }
    appendChild(el) { this.children.push(el); el.parentNode = this; if (el.id) nodes.set(el.id, el); }
    remove() { if (this.id) nodes.delete(this.id); }
    setAttribute(k, v) { this.attributes[k] = v; }
    getAttribute(k) { return this.attributes[k] ?? null; }
  }
  const rootEl = new Element('header'); rootEl.id = 'dashHeader'; nodes.set(rootEl.id, rootEl);
  const document = { body: new Element('body'), head: new Element('head'), title: 'Synthetic header review',
    createElement: tag => new Element(tag), getElementById: id => nodes.get(id) || null };
  const modules = new Map(); const sockets = [];
  const OGZ = { state: { tier: 'test' }, register: (k, value) => modules.set(k, value), get: k => modules.get(k) };
  const timers = new Map(); let nextTimer = 1; let now = Date.now();
  class ReviewDate extends Date { constructor(...args) { super(...(args.length ? args : [now])); } static now() { return now; } }
  const schedule = (fn, ms, repeat) => { const id = nextTimer++; timers.set(id, { fn, ms, repeat }); return id; };
  class WebSocket {
    constructor(url) { this.url = url; this.readyState = 0; this.sent = []; sockets.push(this); }
    send(value) { this.sent.push(JSON.parse(value)); }
    open() { this.readyState = 1; this.onopen(); }
    receive(frame) { this.onmessage({ data: JSON.stringify(frame) }); }
    close(code = 1006, reason = 'synthetic transport disconnect') { this.readyState = 3; this.onclose({ code, reason }); }
  }
  const storage = new Map([['ogz.dashboard.wsToken', 'synthetic-review-token']]);
  const localStorage = { getItem: k => storage.get(k) || null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) };
  const window = { OGZ, document, localStorage, location: { protocol: 'https:', host: 'synthetic.invalid', hash: '', pathname: '/review', search: '' }, history: { replaceState() {} } };
  const context = vm.createContext({ window, document, localStorage, WebSocket, console: quietConsole, URLSearchParams, Date: ReviewDate, Intl,
    setTimeout: (fn, ms) => schedule(fn, ms, false), clearTimeout: id => timers.delete(id), setInterval: (fn, ms) => schedule(fn, ms, true), clearInterval: id => timers.delete(id) });
  vm.runInContext(read('public/js/websocket.js'), context, { filename: 'public/js/websocket.js' });
  vm.runInContext(read(headerPath), context, { filename: headerPath });
  const header = OGZ.get('HeaderStrip'); assert(header, 'HeaderStrip registration'); header.init();
  const socket = OGZ.get('Socket');
  const connect = () => { socket.connect(); const transport = sockets.at(-1); transport.open(); transport.receive({ type: 'auth_success' }); return transport; };
  let transport = connect();
  return {
    receive: frame => transport.receive(frame),
    emit: (event, data) => OGZ.bus.emit(event, data),
    keepMarketOnlyFor: milliseconds => {
      const ticks = milliseconds / 15000;
      for (let n = 0; n < ticks; n++) {
        now += 15000;
        transport.receive({ type: 'pong', timestamp: now });
        transport.receive({ type: 'price', source: 'synthetic-server-market-fanout', timestamp: now, data: { price: 151, symbol: 'TSLA' } });
        for (const [id, timer] of [...timers]) {
          if (!timers.has(id)) continue;
          if (timer.repeat) timer.fn();
          else if (timer.ms <= 15000) { timers.delete(id); timer.fn(); }
        }
      }
    },
    disconnect: () => transport.close(),
    reconnect: () => { transport = connect(); },
    snapshot: () => ({
      hero: nodes.get('hsHeroPriceMain')?.textContent,
      performance: nodes.get('hsHeroPriceDelta')?.textContent,
      trades: nodes.get('data-k:trades')?.textContent,
      win: nodes.get('data-k:win')?.textContent,
      unrealized: nodes.get('data-k:unr')?.textContent,
      riskPercent: nodes.get('hsRiskPercent')?.textContent,
      riskLevel: nodes.get('hsRiskLevel')?.textContent,
      riskTitle: /class="hs-risk-budget"[^>]*title="([^"]*)"/.exec(rootEl.innerHTML)?.[1],
      account: nodes.get('hsAccountSelector')?.value,
      connected: socket.isConnected(),
      api: header.getEquity(),
    })
  };
}

// Execute the exact relay branch, without booting its HTTP server or services.
const relaySource = read('ogzprime-ssl-server.js');
const relayStart = relaySource.indexOf("      if (ws.clientType === 'bot' && data.type !== 'identify') {");
const relayEnd = relaySource.indexOf('\n\n    } catch (err)', relayStart);
assert(relayStart > 0 && relayEnd > relayStart, 'Production relay source boundaries');
const relayBranch = relaySource.slice(relayStart, relayEnd);
const cache = { state_update: null, bot_thinking: null };
function deliver(frame, page, ownerId = 'synthetic-owner-a') {
  const client = { readyState: 1, authenticated: true, clientType: 'dashboard', send: raw => page.receive(JSON.parse(raw)) };
  vm.runInNewContext(relayBranch, { data: frame, ws: { clientType: 'bot', connectionId: ownerId }, wss: { clients: new Set([client]) }, WebSocket: { OPEN: 1 }, dashboardSnapshotCache: cache, console: quietConsole });
}
const replayStart = relaySource.indexOf('          let replayed = 0;', relaySource.indexOf('// Handle dashboard identification'));
const replayEnd = relaySource.indexOf('\n        } catch (err)', replayStart);
assert(replayStart > 0 && replayEnd > replayStart, 'Production replay source boundaries');
function replay(page) {
  vm.runInNewContext(relaySource.slice(replayStart, replayEnd), { ws: { send: raw => page.receive(JSON.parse(raw)) }, dashboardSnapshotCache: cache, connectionId: 'synthetic-browser', console: quietConsole });
}
const botCloseStart = relaySource.indexOf("    if (ws.clientType === 'bot') {", relaySource.indexOf("  ws.on('close', () => {"));
const botCloseEnd = relaySource.indexOf('\n  });', botCloseStart);
assert(botCloseStart > 0 && botCloseEnd > botCloseStart, 'Production bot-close source boundaries');
function disconnectBot(page) {
  vm.runInNewContext(relaySource.slice(botCloseStart, botCloseEnd), { ws: { clientType: 'bot', connectionId: 'synthetic-owner-b' }, dashboardSnapshotCache: cache, console: quietConsole, wss: {clients:new Set([{readyState:1,authenticated:true,clientType:'dashboard',send:raw=>page.receive(JSON.parse(raw))}])}, WebSocket:{OPEN:1} });
}

async function main() {
  const { StateManager } = require(path.join(root, 'core/StateManager.js'));
  const manager = new StateManager();
  manager.initializeFreshState(10000, { source: 'independent-header-review-synthetic' });
  manager.setDashboardRuntimeScope({ brokerId: 'alpaca', accountId: 'synthetic-account-a', assetClass: 'stocks', executionMode: 'paper', symbol: 'TSLA', timeframe: '15m' });
  const frames = [];
  manager.dashboardWs = { readyState: 1, bufferedAmount: 0, send: raw => frames.push(JSON.parse(raw)) };
  const frame = () => { assert.equal(manager.broadcastToDashboard({}, { source: 'independent-header-review' }), true); return frames.at(-1); };
  const capture = (name, page, production, details = {}) => report.cases.push({ name, producer: production ? {
    initialBalance: production.state.initialBalance, equity: production.state.equity,
    totalPnL: production.state.totalPnL, unrealizedPnL: production.state.unrealizedPnL,
    tradeCount: production.state.tradeCount, dailyTradeCount: production.state.dailyTradeCount,
    closedTradeCount: production.state.closedTradeCount, winningTrades: production.state.winningTrades,
    pnlStatus: production.state.pnlStatus, equityIntegrity: production.state.equityIntegrity,
  } : null, header: page.snapshot(), ...details });
  const page = browser();
  capture('cold_page_before_account_frame', page, null);
  deliver(frame(), page); capture('fresh_account', page, frames.at(-1));
  const scope = { orderId: 'review-long', action: 'BUY', direction: 'long', entryStrategy: 'SyntheticReview', symbol: 'TSLA', brokerId: 'alpaca', accountId: 'synthetic-account-a', assetClass: 'stocks', executionMode: 'paper', timeframe: '15m',
    exitContract: { useStructuralExits: false, stopLossPercent: -1, takeProfitPercent: 2 },
    entryOrderQuantity: 10, entryOrderQuantityUnit: 'shares', remainingOrderQuantity: 10, remainingOrderQuantityUnit: 'shares' };
  const opened = await manager.openPosition(1000, 100, scope);
  assert.equal(opened.success, true, JSON.stringify(opened));
  deliver(frame(), page); capture('open_position_without_observed_mark', page, frames.at(-1));
  assert.equal(frames.at(-1).state.equity, null);
  manager.updateLastPrice('TSLA', 110);
  deliver(frame(), page); capture('open_position_with_observed_gain', page, frames.at(-1));
  assert.equal(manager.get('tradeCount'), 1);
  const closed = await manager.closePosition(110, false, null, { tradeId: scope.orderId, reason: 'Synthetic closed gain' });
  assert.equal(closed.success, true, JSON.stringify(closed));
  await manager.resetDaily();
  deliver(frame(), page); capture('closed_gain_after_daily_reset', page, frames.at(-1));
  assert.equal(frames.at(-1).state.dailyTradeCount, 0);
  const newPage = browser(); replay(newPage); capture('new_page_replays_prior_account_gain', newPage, frames.at(-1));
  page.disconnect(); capture('socket_disconnected_after_priced_account', page, frames.at(-1));
  page.reconnect();
  manager.initializeFreshState(1000, { source: 'synthetic_new_account_baseline' });
  manager.setDashboardRuntimeScope({ brokerId: 'alpaca', accountId: 'synthetic-account-b', assetClass: 'stocks', executionMode: 'paper', symbol: 'TSLA', timeframe: '15m' });
  deliver(frame(), page, 'synthetic-owner-b'); capture('retained_page_new_account_baseline', page, frames.at(-1));
  const accountPage = browser(); replay(accountPage); capture('new_page_same_new_account', accountPage, frames.at(-1));
  const shortScope = { ...scope, orderId: 'review-short', action: 'SELL_SHORT', direction: 'short', accountId: 'synthetic-account-b', entryOrderQuantity: 1, remainingOrderQuantity: 1 };
  assert.equal((await manager.openPosition(100, 100, shortScope)).success, true);
  manager.updateLastPrice('TSLA', 150);
  deliver(frame(), accountPage, 'synthetic-owner-b'); capture('short_open_loss', accountPage, frames.at(-1));
  assert.equal((await manager.closePosition(150, false, null, { tradeId: shortScope.orderId, reason: 'Synthetic closed loss' })).success, true);
  deliver(frame(), accountPage, 'synthetic-owner-b'); capture('closed_loss', accountPage, frames.at(-1));
  manager.state.closedTrades.push({ tradeId: 'synthetic-legacy-unknown', outcomeStatus: 'unknown' });
  deliver(frame(), accountPage, 'synthetic-owner-b'); capture('legacy_unknown_outcome_clears_win_rate', accountPage, frames.at(-1), { fixtureBoundary: 'Synthetic legacy closed-trade record; actual statistic producer and renderer execute.' });
  assert.equal(frames.at(-1).state.winningTrades, null);
  const lastProduced = frame();
  deliver(lastProduced, accountPage, 'synthetic-owner-b');
  disconnectBot(accountPage);
  assert.equal(cache.state_update, null);
  accountPage.keepMarketOnlyFor(120000);
  capture('bot_disconnect_market_stream_continues_120s', accountPage, lastProduced, { cacheCleared: cache.state_update === null, syntheticElapsedMs: 120000 });
  const afterCrashPage = browser(); replay(afterCrashPage);
  capture('fresh_page_after_bot_disconnect', afterCrashPage, null);

  // Compatibility inputs are explicitly not claimed to be active producers.
  const compatibilityPage = browser(); deliver(lastProduced, compatibilityPage, 'synthetic-owner-b');
  compatibilityPage.receive({ type: 'balance_update', equity: 123456 });
  compatibilityPage.receive({ type: 'price', data: { price: 151, equity: 654321 } });
  compatibilityPage.receive({ type: 'trade', action: 'SELL', pnl: 9999 });
  compatibilityPage.emit('risk:update', { percent: 100, level: 'DANGER' });
  capture('legacy_compatibility_inputs_after_owned_snapshot', compatibilityPage, lastProduced, { fixtureBoundary: 'No active production producer found for balance_update or risk:update; tests ownership exclusion only.' });
  const noOwnerPage = browser(); noOwnerPage.receive(lastProduced);
  capture('unrelayed_state_frame_without_owner', noOwnerPage, lastProduced, { fixtureBoundary: 'Direct naked frame; current customer relay stamps ownerId.' });
  const partialPage = browser(); deliver(lastProduced, partialPage, 'synthetic-owner-b');
  const partialFrame = JSON.parse(JSON.stringify(lastProduced));
  delete partialFrame.state.initialBalance;
  deliver(partialFrame, partialPage, 'synthetic-owner-b');
  capture('partial_frame_missing_baseline', partialPage, partialFrame, { fixtureBoundary: 'Malformed boundary fixture; current StateManager normally emits initialBalance.' });
  delete partialFrame.state.totalPnL;
  delete partialFrame.state.winningTrades;
  delete partialFrame.state.closedTradeCount;
  delete partialFrame.state.tradeCount;
  deliver(partialFrame, partialPage, 'synthetic-owner-b');
  capture('partial_frame_missing_pnl_counts', partialPage, partialFrame, { fixtureBoundary: 'Malformed boundary fixture; current StateManager emits these fields.' });
  manager._clearDashboardStateHeartbeat();
  report.runtimeClaims = 'Isolated production methods and extracted exact relay branch with synthetic DOM/WebSocket endpoints; no running broker, HTTP server, public browser, or deployment proof.';
  report.console = logs;
  report.loadedProductionModules = Object.keys(require.cache).filter(p => p.startsWith(root + path.sep) && !p.includes('/node_modules/') && !p.includes('/ogz-meta/inbox/')).map(p => ({ path: path.relative(root, p), sha256: hash(path.relative(root, p)) }));
  console.log('REVIEW_RESULT ' + JSON.stringify(report));
}

main().catch(error => { console.error(error.stack); process.exitCode = 1; });
