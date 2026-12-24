'use strict';

// Author lifecycle probe reuses the prior reviewed DOM/Socket fixture. Synthetic inputs only.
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

const candidate = process.argv.includes('candidate');
const headerPath = candidate ? path.relative(root, path.join(__dirname, 'header.candidate.js')) : 'public/js/panels/header-strip.js';
const serverPath = candidate ? path.relative(root, path.join(__dirname, 'server.candidate.js')) : 'ogzprime-ssl-server.js';
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const hash = p => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, p))).digest('hex');
const sourcePaths = [headerPath, 'public/js/websocket.js', 'core/StateManager.js', serverPath, 'foundation/ConfigLoader.js', 'core/FeeModel.js', 'scripts/test-isolated.py'];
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
const relaySource = read(serverPath);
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
function disconnectBot(page, ownerId, extras = []) {
  const sent = [];
  const target = { readyState: 1, authenticated: true, clientType: 'dashboard',
    send(raw, callback) { sent.push(JSON.parse(raw)); page.receive(JSON.parse(raw)); if (callback) callback(); },
    terminate() { page.disconnect(); } };
  vm.runInNewContext(relaySource.slice(botCloseStart, botCloseEnd), {
    ws: { clientType: 'bot', connectionId: ownerId }, dashboardSnapshotCache: cache,
    wss: { clients: new Set([target, ...extras]) }, WebSocket: { OPEN: 1 }, Date, console: quietConsole
  });
  return sent;
}

async function main() {
  const { StateManager } = require(path.join(root, 'core/StateManager.js'));
  const manager = new StateManager();
  manager.initializeFreshState(1000, { source: 'synthetic-bot-disconnect' });
  const frames=[];
  manager.dashboardWs={readyState:1, bufferedAmount:0, send:raw=>frames.push(JSON.parse(raw))};
  const frame=()=>{ assert.equal(manager.broadcastToDashboard({}, {source:'synthetic-bot-disconnect'}),true);return frames.at(-1); };
  const page=browser();
  const capture=(name, details={})=>report.cases.push({name, header:page.snapshot(),...details});
  deliver(frame(),page,'owner-a'); capture('initial_account');
  const recipients={anonymous:0,bot:0,closed:0};
  const extra=[
    {readyState:1, authenticated:false, clientType:'dashboard',send(){recipients.anonymous++;}},
    {readyState:1, authenticated:true, clientType:'bot',send(){recipients.bot++;}},
    {readyState:3, authenticated:true, clientType:'dashboard',send(){recipients.closed++;}}
  ];
  const disconnected=disconnectBot(page,'owner-a',extra);
  capture('bot_disconnect_dashboard_stays_connected',{notifications:disconnected,cacheCleared:cache.state_update===null,recipients});
  page.keepMarketOnlyFor(120000); capture('market_only_after_bot_disconnect');
  const fresh=browser();replay(fresh);
  report.cases.push({name:'new_page_during_bot_disconnect',header:fresh.snapshot()});
  manager.set('realizedPnL',75);
  deliver(frame(),page,'owner-b');capture('reconnected_bot_fresh_snapshot');
  // A delayed close from the old connection must not invalidate a replacement's figures or cache.
  const oldClose=disconnectBot(page,'owner-a');capture('late_old_owner_close',{notifications:oldClose,cacheOwner:cache.state_update?.ownerId??null});
  const replacementPage=browser();replay(replacementPage);
  report.cases.push({name:'new_page_after_old_owner_close',header:replacementPage.snapshot()});
  const currentClose=disconnectBot(page,'owner-b');capture('replacement_owner_disconnect',{notifications:currentClose});
  manager.set('realizedPnL',-25);
  deliver(frame(),page,'owner-c');capture('second_reconnection');
  page.disconnect();capture('browser_disconnect_unchanged');
  manager._clearDashboardStateHeartbeat();
  report.runtimeClaims='Actual production projection, relay close/fanout/cache and Socket/HeaderStrip in mandatory isolation; synthetic account/DOM/WebSocket/clock. No live broker or outage claim.';
  report.console=logs;
  console.log('DISCONNECT_RESULT '+JSON.stringify(report));
}
main().catch(error=>{console.error(error.stack);process.exitCode=1;});
