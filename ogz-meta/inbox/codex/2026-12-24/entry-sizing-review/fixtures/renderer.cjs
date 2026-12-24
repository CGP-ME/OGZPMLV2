'use strict';
const b = require('./bootstrap.cjs');
const {fs, path, root, assert, sha, pin, variant} = b;
const vm = require('vm');
const copy = value => JSON.parse(JSON.stringify(value));

// The DOM and transport are synthetic. The complete frontend modules below
// execute unchanged, as do the pinned relay/cache source blocks. No browser,
// authenticated HTTP server or external socket is started by this fixture.
class Element {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.dataset = {}; this.style = {}; this.className = ''; this.id = ''; this._text = ''; this._html = ''; }
  set textContent(value) { this.children = []; this._html = ''; this._text = String(value); }
  get textContent() { return this._html ? this._html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim() : this._text + this.children.map(node => node.textContent).join(''); }
  set innerHTML(value) { this.children = []; this._text = ''; this._html = String(value); }
  get innerHTML() { return this._html || this.children.map(node => '<' + node.tagName + '>' + node.textContent + '</' + node.tagName + '>').join(''); }
  append(...nodes) { for (const node of nodes) { node.parentNode = this; this.children.push(node); } }
  appendChild(node) { this.append(node); return node; }
  replaceChildren(...nodes) { for (const node of this.children) node.parentNode = null; this.children = []; this._text = ''; this._html = ''; this.append(...nodes); }
  removeChild(node) { this.children = this.children.filter(child => child !== node); node.parentNode = null; }
}
function descendants(node) { return [node, ...node.children.flatMap(descendants)]; }
function hasClass(node, name) { return node.className.split(' ').includes(name); }
const executedScripts = [];
function source(relative) {
  const text = fs.readFileSync(path.join(root, relative), 'utf8');
  const expected = variant === 'candidate' && pin.candidateHashes[relative] || pin.baseHashes[relative];
  assert.equal(sha(text), expected, relative);
  if (!executedScripts.some(entry => entry.path === relative)) executedScripts.push({path: relative, sha256: sha(text)});
  return text;
}
function makePage() {
  const head = new Element('head'), body = new Element('body'), mount = new Element('div');
  mount.id = 'sizePreview'; body.append(mount);
  const asset = new Element('select'); asset.id = 'cp-assetSelector'; asset.value = 'TSLA'; body.append(asset);
  const timeframe = new Element('select'); timeframe.id = 'cp-timeframeSelector'; timeframe.value = '15m'; body.append(timeframe);
  const document = {head, body, title: 'Isolated sizing review', createElement: tag => new Element(tag), getElementById: id => [...descendants(head), ...descendants(body)].find(node => node.id === id) || null, addEventListener() {}};
  const modules = new Map(), timers = new Map(), logs = [], sockets = [];
  let timerId = 0;
  const OGZ = {state: {tier: 'synthetic-review'}, register: (name, value) => modules.set(name, value), get: name => modules.get(name)};
  const storage = new Map([['ogz.dashboard.wsToken', '__PLACEHOLDER_DASHBOARD_TOKEN_ONLY__']]);
  class FakeWebSocket {
    constructor(url) { this.url = url; this.readyState = 0; this.sent = []; sockets.push(this); }
    send(text) { this.sent.push(JSON.parse(text)); }
    open() { this.readyState = 1; this.onopen(); }
    deliver(message) { this.onmessage({data: JSON.stringify(message)}); }
    close(code, reason) { this.readyState = 3; this.onclose({code, reason}); }
  }
  FakeWebSocket.OPEN = 1;
  const window = {OGZ, location: {protocol: 'https:', host: 'synthetic.invalid', pathname: '/dashboard', hash: '', search: ''}, localStorage: {getItem: name => storage.get(name) || null, removeItem: name => storage.delete(name)}};
  const context = vm.createContext({window, document, WebSocket: FakeWebSocket, URLSearchParams, Date,
    console: Object.fromEntries(['log', 'warn', 'error'].map(level => [level, (...args) => logs.push({level, text: args.map(String).join(' ')})])),
    setTimeout: (callback, delay) => { timers.set(++timerId, {callback, delay, type: 'timeout'}); return timerId; },
    clearTimeout: id => timers.delete(id), setInterval: (callback, delay) => { timers.set(++timerId, {callback, delay, type: 'interval'}); return timerId; }, clearInterval: id => timers.delete(id)});
  for (const relative of ['public/js/websocket.js', 'public/js/panels/size-preview.js']) vm.runInContext(source(relative), context, {filename: relative});
  const panel = modules.get('SizePreview'), socket = modules.get('Socket');
  panel.init();
  if (variant === 'candidate') panel.init();
  function capture(name) {
    const rows = descendants(mount).filter(node => hasClass(node, 'sp-position')).map(node => ({tradeId: node.dataset.tradeId, text: node.textContent,
      cells: Object.fromEntries(descendants(node).filter(child => hasClass(child, 'sp-cell')).map(cell => [cell.children[0].textContent, cell.children[1].textContent]))}));
    const errors = logs.filter(entry => entry.level === 'error');
    assert.deepEqual(errors, [], JSON.stringify(errors));
    return {name, text: mount.textContent, rows, baseComputation: panel._compute ? copy(panel._compute()) : null};
  }
  function connect() { socket.connect(); const ws = sockets.at(-1); assert.ok(ws); ws.open(); ws.deliver({type: 'auth_success'}); assert.equal(socket.isConnected(), true); return ws; }
  return {capture, connect, socket, sockets, mount, logs, timers, asset, timeframe, document};
}

function makeRelay(page) {
  const relative = 'ogzprime-ssl-server.js', lines = source(relative).split('\n');
  const ranges = {fanout: [2187, 2220], replay: [1984, 1998], botClose: [2233, 2238]};
  const blocks = Object.fromEntries(Object.entries(ranges).map(([name, [first, last]]) => [name, lines.slice(first - 1, last).join('\n')]));
  assert.ok(blocks.fanout.startsWith("      if (ws.clientType === 'bot'"));
  assert.ok(blocks.replay.startsWith('        try {'));
  assert.ok(blocks.botClose.startsWith("    if (ws.clientType === 'bot')"));
  const receipts = Object.fromEntries(Object.entries(blocks).map(([name, text]) => [name, {lines: ranges[name], sha256: sha(text)}]));
  const cache = {state_update: null}, logs = [], delivered = [];
  const console = Object.fromEntries(['log', 'error'].map(level => [level, (...args) => logs.push({level, text: args.map(String).join(' ')})]));
  const dashboard = {readyState: 1, authenticated: true, clientType: 'dashboard', send: text => { const message = JSON.parse(text); delivered.push(message); page.sockets.at(-1).deliver(message); }};
  function execute(block, ws, extras = {}) { vm.runInNewContext(blocks[block], {ws, wss: {clients: new Set([dashboard])}, WebSocket: {OPEN: 1}, dashboardSnapshotCache: cache, connectionId: 'synthetic-dashboard', console, ...extras}, {filename: relative + ':' + ranges[block][0]}); assert.deepEqual(logs.filter(entry => entry.level === 'error'), []); }
  return {receipts, cache, delivered, send: (message, ownerId = 'synthetic-bot-a') => { execute('fanout', {clientType: 'bot', connectionId: ownerId}, {data: copy(message)}); return delivered.at(-1); },
    replayTo: target => { execute('replay', {send: text => target.sockets.at(-1).deliver(JSON.parse(text))}); },
    botClose: () => execute('botClose', {clientType: 'bot'})};
}

function verifyProjection(snapshot) {
  const trades = new Map(snapshot.trades), positions = snapshot.message.state.positions;
  assert.equal(positions.length, trades.size);
  for (const position of positions) {
    const trade = trades.get(position.tradeId); assert.ok(trade, position.tradeId);
    assert.equal(position.symbol, trade.symbol);
    assert.equal(position.side, trade.direction);
    assert.equal(position.strategy, trade.entryStrategy || trade.strategy || trade.source);
    for (const field of ['brokerId', 'accountId', 'executionMode', 'timeframe', 'scopeKey']) assert.equal(position[field], trade[field], field);
    if (variant === 'candidate') assert.deepEqual(position.entrySizing, trade.decisionLedger?.positionSizing || null);
    else assert.equal(Object.hasOwn(position, 'entrySizing'), false);
  }
}
function verifyRows(view, message, ownerId) {
  if (variant !== 'candidate') return;
  assert.ok(view.text.includes('Latest snapshot from bot ' + ownerId));
  assert.deepEqual(view.rows.map(row => row.tradeId), message.state.positions.map(position => position.tradeId));
  for (const [index, position] of message.state.positions.entries()) {
    const row = view.rows[index], receipt = position.entrySizing;
    assert.ok(row.text.includes([position.symbol, position.side, position.strategy, position.timeframe].join(' · ')));
    assert.ok(row.text.includes('Trade ' + position.tradeId));
    assert.ok(row.text.includes([position.brokerId, position.executionMode].join(' · ')));
    if (!receipt) { assert.ok(row.text.includes('Sizing receipt unavailable for this position.')); assert.deepEqual(row.cells, {}); continue; }
    const dollars = value => '$' + value.toFixed(2);
    assert.equal(row.cells['Executed entry'], dollars(receipt.finalSizeUsd));
    assert.equal(row.cells['Equity at entry'], dollars(receipt.accountEquity));
    assert.equal(row.cells['Entry allocation'], (receipt.finalPercent * 100).toFixed(2) + '%');
    assert.equal(row.cells['Confidence size factor'], receipt.confidenceMultiplier.toFixed(4) + 'x');
    assert.equal(row.cells['Combined size factor'], receipt.confluenceMultiplier.toFixed(4) + 'x');
    assert.equal(row.cells['Configured base'], (receipt.basePercent * 100).toFixed(2) + '%');
    for (const [label, field] of [['Requested', 'requestedSizeUsd'], ['After limits', 'limitedSizeUsd'], ['Rounded plan', 'plannedSizeUsd']]) assert.equal(row.cells[label], dollars(receipt.sizingBudget[field]));
    for (const [label, field] of [['Position maximum', 'configuredPositionMaximumUsd'], ['Absolute position cap', 'absolutePositionCapUsd'], ['Remaining book allowance', 'aggregateRemainingUsd'], ['Available capital at entry', 'availableCapitalUsd']]) assert.equal(row.cells[label], dollars(receipt.sizingBudget.limits[field]));
    assert.ok(row.text.includes(receipt.formula));
  }
}

function run(snapshots, reloadMessage) {
  const page = makePage(), views = [page.capture('before_connection')];
  page.connect(); const relay = makeRelay(page);
  views.push(page.capture('connected_before_snapshot'));
  for (const snapshot of snapshots) {
    verifyProjection(snapshot);
    const message = relay.send(snapshot.message);
    assert.equal(message.ownerId, 'synthetic-bot-a');
    assert.ok(message.state.positions.every(position => position.ownerId === message.ownerId));
    const view = page.capture(snapshot.name); verifyRows(view, message, 'synthetic-bot-a'); views.push(view);
  }
  if (variant === 'candidate') {
    assert.equal(views.find(view => view.name === 'long_entry').rows[0].cells['Executed entry'], '$240.12');
    assert.equal(views.find(view => view.name === 'two_positions').rows[1].cells['Executed entry'], '$149.93');
    assert.equal(views.find(view => view.name === 'partial_long_exit').rows[0].cells['Executed entry'], '$240.12');
    assert.ok(views.at(-1).text.includes('No open positions. No current entry sizing receipt.'));
    assert.equal(views.at(-1).rows.length, 0);
  }
  const retained = snapshots.find(snapshot => snapshot.name === 'legacy_receipt_absent');
  relay.send(retained.message);
  const beforeUnrelated = page.capture('before_unrelated_updates');
  page.asset.value = 'BTC-USD'; page.timeframe.value = '1h';
  relay.send({type: 'price', data: {equity: 50000, price: 500, indicators: {atr: 2}}});
  relay.send({type: 'signal_analysis', signal: {confidence: 0.95}});
  relay.send({type: 'balance_update', equity: 60000});
  const unrelated = page.capture('after_unrelated_equity_price_confidence_chart_updates'); views.push(unrelated);
  if (variant === 'candidate') assert.deepEqual(unrelated.rows, beforeUnrelated.rows);
  else { assert.equal(unrelated.baseComputation.ready, true); assert.equal(unrelated.baseComputation.notional, 30000); }

  const forged = copy(retained.message); forged.ownerId = 'untrusted-source-owner';
  for (const position of forged.state.positions) position.ownerId = 'untrusted-source-owner';
  const actualOwner = relay.send(forged, 'synthetic-bot-b');
  assert.equal(actualOwner.ownerId, 'synthetic-bot-b');
  assert.ok(actualOwner.state.positions.every(position => position.ownerId === 'synthetic-bot-b'));
  views.push(page.capture('relay_replaces_supplied_owner'));
  verifyRows(views.at(-1), actualOwner, 'synthetic-bot-b');
  relay.send(snapshots[0].message, 'synthetic-bot-c');
  views.push(page.capture('different_owner_empty_snapshot_replaces_prior_rows'));
  if (variant === 'candidate') { assert.equal(views.at(-1).rows.length, 0); assert.ok(!views.at(-1).text.includes('synthetic-bot-b')); }

  relay.send(reloadMessage, 'synthetic-bot-after-restart');
  const fresh = makePage();
  views.push(fresh.capture('fresh_page_before_connection'));
  fresh.connect(); relay.replayTo(fresh);
  const restored = fresh.capture('fresh_page_cached_cold_state_reload');
  views.push(restored); verifyRows(restored, relay.cache.state_update, 'synthetic-bot-after-restart');
  if (variant === 'candidate') assert.deepEqual(restored.rows.map(row => row.cells), beforeUnrelated.rows.map(row => row.cells));
  fresh.sockets.at(-1).close(1006, 'synthetic transport disconnected');
  views.push(fresh.capture('actual_socket_onclose'));
  if (variant === 'candidate') { assert.equal(views.at(-1).rows.length, 0); assert.ok(views.at(-1).text.includes('Disconnected. Waiting for a fresh bot position snapshot.')); }
  fresh.connect();
  views.push(fresh.capture('reconnected_before_snapshot'));
  if (variant === 'candidate') assert.equal(views.at(-1).rows.length, 0);
  relay.replayTo(fresh);
  views.push(fresh.capture('reconnected_cached_snapshot'));
  verifyRows(views.at(-1), relay.cache.state_update, 'synthetic-bot-after-restart');

  // Direct invalid-data contrasts are renderer contracts only; native frames
  // above establish the ordinary producer path and are not fabricated receipts.
  page.sockets.at(-1).deliver({...retained.message, ownerId: ''});
  views.push(page.capture('missing_owner'));
  if (variant === 'candidate') { assert.equal(views.at(-1).rows.length, 0); assert.ok(views.at(-1).text.includes('Bot owner unavailable')); }
  page.sockets.at(-1).deliver({type: 'state_update', ownerId: 'synthetic-bot-a', timestamp: Date.now(), state: {}});
  views.push(page.capture('missing_position_array'));
  if (variant === 'candidate') { assert.equal(views.at(-1).rows.length, 0); assert.ok(views.at(-1).text.includes('Position snapshot unavailable')); }
  if (variant === 'candidate') {
    const unavailable = copy(retained.message); unavailable.ownerId = 'synthetic-bot-a';
    unavailable.state.positions = [unavailable.state.positions[0]];
    unavailable.state.positions[0].entrySizing.finalSizeUsd = null;
    unavailable.state.positions[0].entrySizing.confidenceMultiplier = '0.5';
    unavailable.state.positions[0].entrySizing.sizingBudget = null;
    page.sockets.at(-1).deliver(unavailable);
    views.push(page.capture('unavailable_receipt_fields'));
    assert.equal(views.at(-1).rows[0].cells['Executed entry'], 'Unavailable');
    assert.equal(views.at(-1).rows[0].cells['Confidence size factor'], 'Unavailable');
    assert.equal(views.at(-1).rows[0].cells.Requested, 'Unavailable');
  }
  relay.botClose();
  assert.equal(relay.cache.state_update, null);
  const emptyReload = makePage(); emptyReload.connect(); relay.replayTo(emptyReload);
  views.push(emptyReload.capture('fresh_page_after_bot_cache_invalidation'));
  if (variant === 'candidate') { assert.equal(views.at(-1).rows.length, 0); assert.ok(views.at(-1).text.includes('Waiting for the bot position snapshot.')); }
  return {executedScripts, relaySourceBlocks: relay.receipts, views, logs: [...page.logs, ...fresh.logs, ...emptyReload.logs],
    summary: {nativeSnapshots: snapshots.length, capturedViews: views.length, nativeProjectionChecks: true, coldReloadCacheReplay: true, ownerReplacement: true, socketDisconnectAndReconnect: true, botCloseCacheInvalidation: true, browser: false, fullServerAuthentication: false}};
}
module.exports = {run};
