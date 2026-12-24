'use strict';

// Independent isolated review. Loads exact current production callbacks/methods;
// no author fixture or result is used. Transport is real ws on sandbox loopback.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert/strict');
const crypto = require('crypto');
const acorn = require('acorn');
const { once } = require('events');
const WS = require('ws');
require(process.cwd() + '/test/helpers/require-isolation.cjs')();

const files = {
  server: 'ogzprime-ssl-server.js',
  header: 'public/js/panels/header-strip.js',
  socket: 'public/js/websocket.js',
  state: 'core/StateManager.js',
  botSocket: 'core/WebSocketManager.js'
};
const source = Object.fromEntries(Object.entries(files).map(([k, p]) => [k, fs.readFileSync(p, 'utf8')]));
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
assert.equal(sha(source.server), '5bbd322462532925e4d38b5006f672692083c6845aecd4eb666094e1ed217ad2');
assert.equal(sha(source.header), '5a4596a78a3d3cfd5259d04088e1cf10a8ba8530ad79e55a3e9319abb47d6a57');
const ast = Object.fromEntries(Object.entries(source).map(([k, s]) => [k, acorn.parse(s, { ecmaVersion: 'latest', locations: true })]));
const extraction = [];
function select(key, predicate, description) {
  const matches = ast[key].body.filter(predicate);
  assert.equal(matches.length, 1, description);
  const n = matches[0];
  extraction.push({ file: files[key], description, start: n.loc.start.line, end: n.loc.end.line, sha256: sha(source[key].slice(n.start, n.end)) });
  return source[key].slice(n.start, n.end);
}
function methods(key, className, names) {
  const cls = ast[key].body.find(n => n.type === 'ClassDeclaration' && n.id.name === className);
  assert.ok(cls, className);
  return names.map(name => {
    const n = cls.body.body.find(n => n.key.name === name);
    assert.ok(n, name);
    extraction.push({ file: files[key], description: className + '.' + name, start: n.loc.start.line, end: n.loc.end.line, sha256: sha(source[key].slice(n.start, n.end)) });
    return source[key].slice(n.start, n.end);
  }).join(',\n');
}
const cacheCode = select('server', n => n.type === 'VariableDeclaration' && n.declarations.some(d => d.id.name === 'dashboardSnapshotCache'), 'cache declaration');
const connectionCode = select('server', n => n.type === 'ExpressionStatement' && n.expression.type === 'CallExpression' && n.expression.callee.type === 'MemberExpression' && n.expression.callee.object.name === 'wss' && n.expression.callee.property.name === 'on' && n.expression.arguments[0]?.value === 'connection', 'complete connection listener');
const cryptoFanoutCode = select('server', n => n.type === 'FunctionDeclaration' && n.id.name === 'broadcastCryptoFrame', 'market-only fanout');
const stateMethods = methods('state', 'StateManager', [
  'setDashboardWs', '_dashboardStateHeartbeatMs', '_startDashboardStateHeartbeat',
  '_clearDashboardStateHeartbeat', '_dashboardSocketCloseMethod',
  '_assertDashboardSocketCanSend', '_assertDashboardSocketOpen', '_bindDashboardSocketClose',
  'broadcastToDashboard'
]);
const botMethod = methods('botSocket', 'WebSocketManager', ['initializeDashboardWebSocket']);

const receipts = [];
const logs = [];
const log = who => Object.fromEntries(['log', 'warn', 'error'].map(level => [level, (...args) => logs.push({ who, level, text: args.map(String).join(' ') })]));
const clone = o => JSON.parse(JSON.stringify(o));
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(predicate, message) {
  const start = Date.now();
  while (!predicate()) {
    if (Date.now() - start > 3000) throw new Error('Timed out: ' + message);
    await pause(5);
  }
}
function timerBank() {
  let serial = 0;
  const timers = new Map();
  return {
    timers,
    setTimeout(fn, ms) { const id = ++serial; timers.set(id, { fn, ms, interval: false }); return id; },
    setInterval(fn, ms) { const id = ++serial; timers.set(id, { fn, ms, interval: true }); return id; },
    clearTimeout(id) { timers.delete(id); },
    clearInterval(id) { timers.delete(id); },
    fire(ms, interval = false) {
      const selected = [...timers].filter(([, t]) => t.ms === ms && t.interval === interval);
      assert.ok(selected.length, 'timer exists: ' + ms);
      for (const [id, t] of selected) { if (!t.interval) timers.delete(id); t.fn(); }
    }
  };
}

// Minimal DOM seam; exact header render/update code runs against these nodes.
// This observes text and class output, not browser layout, HTTP assets or CSS.
function dom() {
  class Element {
    constructor(id = '') {
      this.id = id; this.textContent = ''; this.className = ''; this.style = {};
      this.dataset = {}; this.value = ''; this.children = new Map();
      this.classList = {
        add: (...names) => { const c = new Set(this.className.split(' ').filter(Boolean)); names.forEach(n => c.add(n)); this.className = [...c].join(' '); },
        remove: (...names) => { this.className = this.className.split(' ').filter(n => !names.includes(n)).join(' '); },
        toggle: (name, on) => { const c = this.className.split(' ').includes(name); if (on === undefined ? !c : on) this.classList.add(name); else this.classList.remove(name); }
      };
    }
    set innerHTML(value) {
      this.html = value; this.children.clear();
      for (const match of value.matchAll(/\bid="([^"]+)"/g)) this.children.set('#' + match[1], new Element(match[1]));
      if (this.children.has('#hsHeroSessionMeta')) {
        const meta = this.children.get('#hsHeroSessionMeta');
        ['trades', 'win', 'unr'].forEach(k => meta.children.set('[data-k="' + k + '"]', new Element()));
      }
    }
    get innerHTML() { return this.html; }
    querySelector(selector) { return this.children.get(selector) || null; }
    addEventListener() {}
    removeEventListener() {}
    remove() { nodes.delete(this.id); }
  }
  const root = new Element('dashHeader');
  const nodes = new Map([['dashHeader', root]]);
  return {
    root,
    document: {
      body: { dataset: {} },
      title: 'Independent fixture',
      getElementById: id => nodes.get(id) || null,
      createElement: () => new Element(),
      head: { appendChild: el => nodes.set(el.id, el) }
    }
  };
}

async function main() {
  const wss = new WS.WebSocketServer({ host: '127.0.0.1', port: 0, path: '/ws' });
  await once(wss, 'listening');
  const host = '127.0.0.1:' + wss.address().port;
  const allClients = [];
  const browsers = [];
  const fixturesToken = 'independent-fixture-only';
  const relayContext = vm.createContext({
    wss, WebSocket: WS, console: log('relay'), setTimeout, clearTimeout,
    dashboardRuntimeConfig: { dashboard: { websocketAuthTimeoutMs: 5000 } },
    dashboardAuthToken: fixturesToken,
    isSameOriginDashboardRequest: () => false,
    dashboardSessionAuth: { tokenMatches: (a, b) => a === b },
    startDashboardStockPriceStream() {},
    broadcastDashboardStockPrices: async () => {},
    broadcastDashboardCryptoPrices: async () => {},
    pendingTradeStopRequests: new Map(),
    DASHBOARD_STOCK_DATA_CONFIG: {},
    require: name => { assert.equal(name, './server/stock-data-adapter'); return { isStock: () => false }; }
  });
  vm.runInContext(cacheCode + '\n' + connectionCode + '\n' + cryptoFanoutCode + '\n globalThis.cache = dashboardSnapshotCache; globalThis.market = broadcastCryptoFrame;', relayContext, { filename: files.server });

  async function browser() {
    const d = dom();
    const timers = timerBank();
    const registered = new Map();
    const sockets = [];
    class BrowserSocket extends WS { constructor(url) { super(url); sockets.push(this); allClients.push(this); } }
    const ogz = { state: { tier: 'fixture' }, register: (k, v) => registered.set(k, v), get: k => registered.get(k) };
    const context = vm.createContext({
      window: {
        OGZ: ogz,
        location: { protocol: 'http:', host, pathname: '/', search: '', hash: '' },
        localStorage: { getItem: () => fixturesToken, removeItem() {} },
        history: { replaceState() {} }
      },
      document: d.document, WebSocket: BrowserSocket, console: log('browser'),
      setTimeout: timers.setTimeout, clearTimeout: timers.clearTimeout,
      setInterval: timers.setInterval, clearInterval: timers.clearInterval,
      URLSearchParams
    });
    vm.runInContext(source.socket, context, { filename: files.socket });
    vm.runInContext(source.header, context, { filename: files.header });
    const panel = ogz.get('HeaderStrip');
    const socket = ogz.get('Socket');
    const incoming = [];
    ['state_update', 'bot_disconnected', 'socket_disconnected'].forEach(type => socket.registerHandler(type, data => incoming.push(clone({ type, ...data }))));
    panel.init();
    socket.connect();
    await until(() => socket.isConnected(), 'browser authenticated');
    await until(() => [...wss.clients].some(c => c.clientType === 'dashboard' && c._socket.remotePort === sockets.at(-1)._socket.localPort), 'dashboard identified');
    function snapshot() {
      const root = d.root;
      const meta = root.querySelector('#hsHeroSessionMeta');
      const text = id => root.querySelector('#' + id).textContent;
      return {
        state: clone(panel._compute()), equity: clone(panel.getEquity()),
        dom: { amount: text('hsHeroPriceMain'), pnl: text('hsHeroPriceDelta'),
          trades: meta.querySelector('[data-k="trades"]').textContent,
          win: meta.querySelector('[data-k="win"]').textContent,
          unrealized: meta.querySelector('[data-k="unr"]').textContent,
          risk: text('hsRiskPercent'), level: text('hsRiskLevel'),
          bot: text('hsBotStateBanner') },
        connected: socket.isConnected()
      };
    }
    const b = { panel, socket, timers, sockets, incoming, snapshot };
    browsers.push(b); return b;
  }
  function statePublisher(account) {
    const timers = timerBank();
    const context = vm.createContext({
      console: log('state'),
      setTimeout: timers.setTimeout, clearTimeout: timers.clearTimeout,
      setInterval: timers.setInterval, clearInterval: timers.clearInterval,
      ConfigLoader: { get: key => { assert.equal(key, 'dashboard.stateUpdateHeartbeatMs'); return 30000; } }
    });
    const publisher = vm.runInContext('({' + stateMethods + '})', context, { filename: files.state });
    Object.assign(publisher, {
      getState: () => account,
      getEquity: () => account.equity,
      _buildScopedDashboardPositions: () => [],
      _getDashboardPricingStatus: () => ({ pnlStatus: account.equity === null ? 'unpriced_open_position' : 'priced', pnlMissingPriceSymbols: [] }),
      getDashboardRuntimeScope: () => null,
      getClosedTradeStatistics: () => ({ closedTradeCount: account.closedTradeCount, winningTrades: account.winningTrades, losingTrades: account.losingTrades })
    });
    return { publisher, timers };
  }
  function bot(account) {
    const state = statePublisher(account);
    const timers = timerBank();
    class BotSocket extends WS { constructor(url) { super(url); allClients.push(this); } }
    const context = vm.createContext({
      console: log('bot'), WebSocket: BotSocket, stateManager: state.publisher,
      getNarrator: () => ({ setWebSocketClient() {} }),
      ConfigLoader: { getInternalsFileValue: key => { assert.equal(key, 'transport.dashboardClient.reconnectDelayMs'); return 2000; } },
      setTimeout: timers.setTimeout, clearTimeout: timers.clearTimeout,
      setInterval: timers.setInterval, clearInterval: timers.clearInterval
    });
    const manager = vm.runInContext('({' + botMethod + '})', context, { filename: files.botSocket });
    Object.assign(manager, {
      ctx: { isRunning: true, fetchAndSendHistoricalCandles() {} }, wsUrl: 'ws://' + host + '/ws', authToken: fixturesToken,
      startHeartbeatPing() {}, startBotStateBroadcast() {}, handleSettings() {}
    });
    manager.initializeDashboardWebSocket();
    return { manager, timers, publisher: state.publisher, stateTimers: state.timers };
  }
  async function connectRaw(sourceType, authenticated = true) {
    const client = new WS('ws://' + host + '/ws'); allClients.push(client);
    const incoming = []; client.on('message', m => incoming.push(JSON.parse(m)));
    await once(client, 'open');
    if (authenticated) {
      client.send(JSON.stringify({ type: 'auth', token: fixturesToken }));
      await until(() => incoming.some(m => m.type === 'auth_success'), 'raw auth');
      if (sourceType) client.send(JSON.stringify({ type: 'identify', source: sourceType }));
      if (sourceType === 'trading_bot') await until(() => incoming.some(m => m.type === 'identification_confirmed'), 'raw bot identity');
      if (sourceType === 'dashboard') await until(() => [...wss.clients].some(c => c.clientType === 'dashboard' && c._socket.remotePort === client._socket.localPort), 'raw dashboard identity');
    }
    return { client, incoming, ownerId: incoming.find(m => m.type === 'auth_success')?.connectionId };
  }
  function absent(view) {
    for (const field of ['equity', 'unrealizedPnL', 'totalPnL', 'initialBalance', 'ownerId', 'trades', 'wins', 'losses']) assert.equal(view.equity[field], null, field);
    assert.equal(view.dom.amount, '$--.--');
    assert.match(view.dom.pnl, /unavailable; awaiting snapshot/);
    assert.deepEqual([view.dom.trades, view.dom.win, view.dom.unrealized, view.dom.risk, view.dom.level], ['--', '--', '--', '--', 'WAIT']);
  }
  try {
    const first = await browser();
    absent(first.snapshot());
    receipts.push({ case: 'cold browser without bot snapshot', outcome: 'PASS', evidence: first.snapshot() });

    const account = { equity: 12600, initialBalance: 10000, realizedPnL: 2000, balance: 12600, totalBalance: 12600, tradeCount: 8, closedTradeCount: 8, winningTrades: 6, losingTrades: 2 };
    const a = bot(account);
    await until(() => first.panel.getEquity().equity === 12600, 'initial actual StateManager publication');
    const ownerA = first.panel.getEquity().ownerId;
    assert.equal(ownerA, a.manager.ctx.dashboardConnectionId);
    assert.equal(first.snapshot().dom.pnl, '+$2600.00 (+26.00%) since start');
    assert.equal(first.snapshot().dom.win, '75%');
    receipts.push({ case: 'auth -> identify -> actual setDashboardWs/broadcast -> relay -> actual Socket/Header', outcome: 'PASS', evidence: first.snapshot() });

    const second = await browser();
    assert.equal(second.panel.getEquity().ownerId, ownerA);
    assert.equal(second.panel.getEquity().equity, 12600);
    receipts.push({ case: 'new browser receives current cached owner snapshot', outcome: 'PASS', evidence: second.snapshot() });

    const unauth = await connectRaw(null, false);
    const untyped = await connectRaw(null, true);
    const otherBot = await connectRaw('trading_bot');
    const beforeOtherClose = clone(first.snapshot());
    otherBot.client.close();
    await until(() => first.incoming.some(m => m.type === 'bot_disconnected' && m.ownerId === otherBot.ownerId), 'unrelated bot-close notification');
    assert.deepEqual(first.snapshot().equity, beforeOtherClose.equity);
    assert.equal(relayContext.cache.state_update.ownerId, ownerA);
    receipts.push({ case: 'other bot with no account snapshot closes; active owner remains', outcome: 'PASS', evidence: first.snapshot() });

    a.manager.ctx.dashboardWs.close();
    await until(() => first.panel.getEquity().equity === null && second.panel.getEquity().equity === null, 'both current browsers invalidated');
    absent(first.snapshot()); absent(second.snapshot());
    assert.equal(first.socket.isConnected(), true);
    assert.equal(second.socket.isConnected(), true);
    assert.equal(relayContext.cache.state_update, null);
    assert.equal(relayContext.cache.bot_thinking, null);
    assert.equal(unauth.incoming.some(m => m.type === 'bot_disconnected'), false);
    assert.equal(untyped.incoming.some(m => m.type === 'bot_disconnected'), false);
    receipts.push({ case: 'owner closes while browser sockets stay open; account displays and cache clear', outcome: 'PASS', evidence: [first.snapshot(), second.snapshot()], excludedRecipients: { unauthenticated: unauth.incoming, authenticatedUnidentified: untyped.incoming } });

    relayContext.market({ type: 'price', data: { price: 101.25 } });
    await until(() => first.panel._compute().statusLights.data.active, 'continuing independent price reaches browser');
    absent(first.snapshot());
    const offlineNew = await browser(); absent(offlineNew.snapshot());
    receipts.push({ case: 'continuing independent market data cannot restore account numbers; new offline browser remains unavailable', outcome: 'PASS', evidence: [first.snapshot(), offlineNew.snapshot()] });

    account.equity = 9300; account.realizedPnL = -500; account.tradeCount = 9; account.closedTradeCount = 9; account.winningTrades = 6; account.losingTrades = 3;
    await until(() => [...a.timers.timers.values()].some(t => t.ms === 2000), 'bot reconnect timer armed after socket close');
    a.timers.fire(2000);
    await until(() => first.panel.getEquity().equity === 9300 && offlineNew.panel.getEquity().equity === 9300, 'actual reconnect timer drives fresh publication');
    const ownerB = first.panel.getEquity().ownerId;
    assert.notEqual(ownerB, ownerA);
    assert.equal(first.snapshot().dom.pnl, '$-700.00 (-7.00%) since start');
    assert.equal(first.snapshot().dom.risk, '7%');
    assert.equal(first.snapshot().dom.trades, '9');
    receipts.push({ case: 'actual bot reconnect callback authenticates new owner and publishes changed account fields', outcome: 'PASS', evidence: [first.snapshot(), offlineNew.snapshot()] });

    // A replacement publishes before the previous connection finishes closing.
    const newer = bot({ ...account, equity: 10450, realizedPnL: 450 });
    await until(() => first.panel.getEquity().equity === 10450, 'replacement snapshot');
    const ownerC = first.panel.getEquity().ownerId;
    a.manager.ctx.isRunning = false;
    a.manager.ctx.dashboardWs.close();
    await until(() => first.incoming.some(m => m.type === 'bot_disconnected' && m.ownerId === ownerB), 'late prior owner close');
    assert.equal(first.panel.getEquity().ownerId, ownerC);
    assert.equal(first.panel.getEquity().equity, 10450);
    assert.equal(relayContext.cache.state_update.ownerId, ownerC);
    const afterLateClose = await browser();
    assert.equal(afterLateClose.panel.getEquity().ownerId, ownerC);
    receipts.push({ case: 'older owner close after replacement snapshot does not erase replacement in open or new browser', outcome: 'PASS', evidence: [first.snapshot(), afterLateClose.snapshot()] });

    // Browser-side connection loss and its actual reconnect timer remain coherent.
    const beforeBrowserClose = first.incoming.filter(m => m.type === 'bot_disconnected').length;
    first.sockets.at(-1).close();
    await until(() => first.panel.getEquity().ownerId === null, 'browser socket clear');
    absent(first.snapshot());
    assert.equal(first.incoming.filter(m => m.type === 'bot_disconnected').length, beforeBrowserClose);
    assert.equal(relayContext.cache.state_update.ownerId, ownerC);
    first.timers.fire(1000);
    await until(() => first.panel.getEquity().ownerId === ownerC && first.socket.isConnected(), 'browser reconnect cached snapshot');
    receipts.push({ case: 'dashboard socket close clears its own fields without invalidating bot cache; reconnect hydrates', outcome: 'PASS', evidence: first.snapshot() });

    // Exercise the new callback error branch against one recipient without
    // making another recipient lose its disconnect notification.
    const serverFirst = [...wss.clients].find(c => c.clientType === 'dashboard' && c._socket.remotePort === first.sockets.at(-1)._socket.localPort);
    assert.ok(serverFirst);
    const sendOriginal = serverFirst.send;
    let failuresInjected = 0;
    serverFirst.send = function(data, cb) {
      if (JSON.parse(data).type === 'bot_disconnected') {
        failuresInjected++;
        process.nextTick(() => cb(new Error('fixture write failure')));
        return;
      }
      return sendOriginal.apply(this, arguments);
    };
    newer.manager.ctx.isRunning = false;
    newer.manager.ctx.dashboardWs.close();
    await until(() => !first.socket.isConnected() && second.panel.getEquity().ownerId === null, 'write callback failure terminates only broken recipient');
    absent(first.snapshot()); absent(second.snapshot());
    assert.equal(failuresInjected, 1);
    assert.equal(second.socket.isConnected(), true);
    receipts.push({ case: 'notification send callback error terminates affected dashboard; socket close clears it, other recipient still notified', outcome: 'PASS', evidence: [first.snapshot(), second.snapshot()], failuresInjected });

    // Unavailable fresh producer data stays unavailable after a new connection.
    const unavailable = bot({ ...account, equity: null, tradeCount: 11, closedTradeCount: 11 });
    await until(() => second.panel.getEquity().trades === 11, 'fresh owner with unavailable equity');
    assert.equal(second.panel.getEquity().equity, null);
    assert.equal(second.panel.getEquity().totalPnL, null);
    assert.equal(second.snapshot().dom.risk, '--');
    assert.equal(second.snapshot().dom.level, 'WAIT');
    receipts.push({ case: 'reconnected producer with unavailable equity is not reconstructed from stale figures', outcome: 'PASS', evidence: second.snapshot() });
    unavailable.manager.ctx.isRunning = false;

    assert.equal(logs.filter(l => /Parse error|message parse error|Error parsing message|initialization failed|Module error/.test(l.text)).length, 0, 'no hidden handler errors');
    return {
      outcome: 'PASS', question: 'How can account-header availability across a bot disconnect and reconnection fail or mislead a customer in production?',
      sourceIdentity: Object.fromEntries(Object.entries(files).map(([k, file]) => [file, { sha256: sha(source[k]), lines: source[k].split('\n').length - 1 }])),
      extraction, caseCount: receipts.length, receipts,
      transport: 'Real ws client/server over loopback inside mandatory isolated network namespace; no external service contacted.',
      seams: [
        'Synthetic authentication token and equality-only token verifier; not an authentication/security review.',
        'Full browser websocket.js and header-strip.js run in VM with minimal DOM shim; not actual browser layout or HTTP asset proof.',
        'Complete exact relay connection listener, cache declaration and broadcastCryptoFrame extracted by AST; unrelated server startup/network adapters not run.',
        'Exact production WebSocketManager.initializeDashboardWebSocket and StateManager connection/broadcast methods executed; state getters use controlled synthetic account records, no accounting correctness claim.',
        'Bot heartbeat/posture, settings and history callbacks are no-ops; stock-history classification seam returns false to avoid external history fetch. Fake timers explicitly fire real reconnect callbacks; normal browser data-watchdog registration executes.',
        'One send callback failure injected at transport boundary; real ws handles successful sends and termination.',
        'No half-open network or silently hung bot diagnosis, production PM2 activation, browser HTTP cache, actual account or trading behavior proof.'
      ],
      loggedExpectedWriteFailure: logs.filter(l => /fixture write failure/.test(l.text)),
      handlerErrors: logs.filter(l => /Parse error|message parse error|Error parsing message|initialization failed|Module error/.test(l.text))
    };
  } finally {
    for (const c of allClients) if (c.readyState !== WS.CLOSED) c.terminate();
    for (const c of wss.clients) c.terminate();
    await new Promise(resolve => wss.close(resolve));
  }
}

main().then(result => process.stdout.write(JSON.stringify(result, null, 2) + '\n')).catch(error => {
  process.stdout.write(JSON.stringify({ outcome: 'HELPER_OR_BEHAVIOR_FAILURE', error: error.stack, completed: receipts, logs }, null, 2) + '\n');
  process.exitCode = 1;
});
