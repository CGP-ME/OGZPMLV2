'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert/strict');
const crypto = require('crypto');
const { EventEmitter } = require('events');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const version = process.argv[2];
assert(['base', 'candidate'].includes(version));
const pin = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-pin.json'), 'utf8'));
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
function applyEdits(filename, edits) {
  const lines = fs.readFileSync(filename, 'utf8').split(/(?<=\n)/);
  for (const edit of [...edits].reverse()) lines.splice(edit.start, edit.end - edit.start, ...edit.lines);
  fs.writeFileSync(filename, lines.join(''));
}
for (const [relative, change] of Object.entries(pin.changes)) {
  const filename = path.join(root, relative);
  assert.equal(sha(fs.readFileSync(filename)), change.beforeSha256, `working snapshot changed: ${relative}`);
  applyEdits(filename, change.edits);
}
if (version === 'base') applyEdits(path.join(root, 'core/StateManager.js'), pin.baseOwnerEdits);
for (const [relative, identity] of Object.entries(pin.manifest)) {
  assert.equal(sha(fs.readFileSync(path.join(root, relative))),
    version === 'base' && relative === 'core/StateManager.js' ? pin.baseOwnerSha256 : identity.sha256, `source: ${relative}`);
}
// Nonfunctional fixture values only; no broker/client is constructed.
for (const name of ['WEBSOCKET_AUTH_TOKEN', 'ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET']) {
  process.env[name] = `isolated-owner-review-unused-${name}`;
}
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
const loaded = ConfigLoader.load({ silent: true, loadDotenv: false });
assert.deepEqual(loaded.errors, []);
assert.equal(loaded.config.mode.backtest, false, 'real save/load must be enabled within isolated filesystem');
assert.equal(loaded.config.backtest.freshStart, false, 'restoration must not be replaced by a fresh start');
const { StateManager, getInstance } = require(path.join(root, 'core/StateManager'));
const OrderExecutor = require(path.join(root, 'core/OrderExecutor'));
const executor = new OrderExecutor({ paperTrading: true, backtestMode: false });
const panelPath = 'public/js/panels/open-positions.js';

// A small DOM test double captures the real panel's generated row template.
// This exercises its handlers and storage, not a browser or visual rendering.
function createPanel() {
  const ids = new Map();
  class Element {
    constructor(tag = 'div') {
      this.tagName = tag; this.children = []; this.dataset = {}; this.style = {};
      this.textContent = ''; this.value = ''; this.selectors = new Map(); this._html = '';
      const classes = new Set();
      this.classList = { add: name => classes.add(name), remove: name => classes.delete(name),
        toggle: (name, enabled) => enabled ? classes.add(name) : classes.delete(name) };
    }
    set id(value) { this._id = value; ids.set(value, this); }
    get id() { return this._id; }
    set innerHTML(value) { this._html = value; this.children = []; this.selectors.clear(); }
    get innerHTML() { return this._html; }
    appendChild(child) { this.children.push(child); return child; }
    addEventListener() {}
    remove() { if (this._id) ids.delete(this._id); }
    querySelector(selector) {
      if (this.selectors.has(selector)) return this.selectors.get(selector);
      const name = selector.slice(1);
      const exists = selector.startsWith('#') ? this._html.includes(`id="${name}"`) : this._html.includes(name);
      if (!exists) return null;
      const element = new Element(); if (selector.startsWith('#')) element.id = name;
      this.selectors.set(selector, element); return element;
    }
  }
  const container = new Element(); container.id = 'openPositions';
  const document = { head: new Element('head'), createElement: tag => new Element(tag), getElementById: id => ids.get(id) || null };
  const handlers = new Map(); const registry = new Map();
  const socket = { registerHandler: (type, handler) => handlers.set(type, handler) };
  const OGZ = { get: name => name === 'Socket' ? socket : registry.get(name), register: (name, api) => registry.set(name, api) };
  const context = vm.createContext({ window: { OGZ, crypto }, document, console,
    setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {} });
  vm.runInContext(fs.readFileSync(path.join(root, panelPath), 'utf8'), context, { filename: panelPath });
  const api = registry.get('OpenPositions'); assert(api); api.init();
  assert.equal(api._compute().mounted, true); assert(handlers.has('state_update'));
  return { api, receive: frame => handlers.get('state_update')(frame),
    price: event => handlers.get('price')(event), trade: event => handlers.get('trade')(event),
    rows: () => (ids.get('opTable')?.children || []).filter(row => row.className === 'op-row').map(row => row.innerHTML) };
}
class CaptureSocket extends EventEmitter {
  constructor() { super(); this.readyState = 1; this.frames = []; }
  send(raw) { this.frames.push(JSON.parse(raw)); }
  close() { this.readyState = 3; this.emit('close'); }
}
const clean = value => JSON.parse(JSON.stringify(value));
const ownerMap = rows => Object.fromEntries(rows.map(row => [row.tradeId, row.strategy]));
const stages = [];
const sockets = [];
const panels = [];
function attach(manager) { const socket = new CaptureSocket(); sockets.push(socket); manager.setDashboardWs(socket); return socket; }
function panel() { const value = createPanel(); panels.push(value); return value; }
function capture(label, manager, socket, browser, expected) {
  assert.equal(manager.broadcastToDashboard({}, { reason: label }), true);
  const frame = socket.frames.at(-1);
  assert.deepEqual(frame.positions, frame.state.positions);
  assert.deepEqual(ownerMap(frame.positions), expected, `${label}: packet owner`);
  const beforeProjection = JSON.stringify([...manager.get('activeTrades')]);
  manager._buildScopedDashboardPositions(manager.getState());
  assert.equal(JSON.stringify([...manager.get('activeTrades')]), beforeProjection, 'projection must not mutate trade ownership');
  browser.receive(frame);
  const browserPositions = clean(browser.api.getPositions());
  assert.deepEqual(ownerMap(browserPositions), expected, `${label}: browser owner`);
  assert.equal(browser.rows().length, frame.positions.length, `${label}: row generation reached`);
  const ownerNames = Object.values(expected).filter(Boolean);
  assert(!browser.rows().some(html => ownerNames.some(owner => html.includes(owner))), 'current row template has no strategy label');
  stages.push({ label, packetOwners: ownerMap(frame.positions), browserOwners: ownerMap(browserPositions),
    rowsGenerated: browser.rows().length, strategyLabelRendered: false,
    positions: frame.positions.map(({ tradeId, symbol, side, sizeUsd, strategy, scopeKey, currentPrice, unrealizedPnL }) =>
      ({ tradeId, symbol, side, sizeUsd, strategy, scopeKey, currentPrice, unrealizedPnL })) });
  return frame;
}
async function closeQuantity(manager, tradeId, quantity, eventTimeMs) {
  const before = manager.get('activeTrades').get(tradeId);
  const reserved = await manager.reserveExitSlot(tradeId, `${tradeId}-${quantity}`, {
    sourceEventId: `${tradeId}-exit-${quantity}`, submittedAtMs: eventTimeMs,
    exitFraction: quantity / before.remainingOrderQuantity });
  assert.equal(reserved.reserved, true);
  assert.equal((await manager.markExitSlotAccepted(tradeId, reserved.intentId,
    { brokerOrderId: `${tradeId}-order-${quantity}`, acceptedAtMs: eventTimeMs })).accepted, true);
  const intent = manager.get('activeTrades').get(tradeId).pendingExitIntent;
  const exitPlan = { tradeId, action: before.direction === 'short' ? 'COVER' : 'SELL',
    orderQuantity: quantity, remainingOrderQuantity: before.remainingOrderQuantity,
    quantityUnit: 'shares', executionMode: 'paper', exitReason: 'take_profit' };
  const fill = executor._buildExecutionFill({ exitPlan, executedExitPlan: exitPlan,
    tradeResult: { orderId: `${tradeId}-order-${quantity}` }, fillPrice: 101,
    fee: executor._calculateOrderFee({ notionalUsd: quantity * 101, orderQuantity: quantity, side: 'exit' }),
    exitIntent: intent, confirmedAtMs: eventTimeMs, eventTimeMs, simulated: true });
  const result = await manager.applyFill(fill); assert.equal(result.success, true, JSON.stringify(result));
}

async function main() {
  let manager = getInstance(); assert.equal(manager.initializeFreshState(10000).success, true);
  let socket = attach(manager); let browser = panel();
  capture('empty', manager, socket, browser, {});
  const now = Date.now();
  const baseContext = { brokerId: 'alpaca', accountId: 'owner-review-account', assetClass: 'stocks',
    executionMode: 'paper', timeframe: '15m', entryOrderQuantity: 10, remainingOrderQuantity: 10,
    entryOrderQuantityUnit: 'shares', remainingOrderQuantityUnit: 'shares',
    exitContract: { useStructuralExits: false, stopLossPercent: -1 } };
  const entries = [
    { orderId: 'canonical-long', symbol: 'TSLA', action: 'BUY', direction: 'long', entryStrategy: 'EMASMACrossover', entryTime: now - 2000 },
    { orderId: 'conflicting-short', symbol: 'NVDA', action: 'SELL_SHORT', direction: 'short', entryStrategy: 'OpeningRangeBreakout',
      strategy: 'older-alias', source: 'feed-source', entryTime: now - 1000 },
  ];
  for (const entry of entries) assert.equal((await manager.openPosition(1000, 100, { ...baseContext, ...entry })).success, true);
  const expected = version === 'candidate'
    ? { 'canonical-long': 'EMASMACrossover', 'conflicting-short': 'OpeningRangeBreakout' }
    : { 'canonical-long': null, 'conflicting-short': 'older-alias' };
  capture('new_positions_unpriced', manager, socket, browser, expected);
  assert.equal(manager.updateLastPrice('TSLA', 101, now, now), true);
  assert.equal(manager.updateLastPrice('NVDA', 99, now, now), true);
  capture('new_positions_priced', manager, socket, browser, expected);
  browser.price({ symbol: 'TSLA', price: 102 });
  assert.deepEqual(ownerMap(clean(browser.api.getPositions())), expected, 'price event retains ownership');
  browser.trade({ action: 'BUY', symbol: 'TSLA', broker: 'alpaca', price: 100, timestamp: now, strategy: 'event-alias' });
  assert.deepEqual(ownerMap(clean(browser.api.getPositions())), expected, 'entry event retains authoritative ownership');
  const saved = manager.save(); assert.equal(saved.success, true); assert.equal(saved.skipped, undefined);
  const persisted = JSON.parse(fs.readFileSync(saved.stateFile, 'utf8'));
  assert.equal(new Map(persisted.activeTrades).get('canonical-long').entryStrategy, 'EMASMACrossover');
  assert.equal(new Map(persisted.activeTrades).get('conflicting-short').entryStrategy, 'OpeningRangeBreakout');
  socket.close(); manager = new StateManager(); socket = attach(manager); browser = panel();
  capture('save_load_and_new_dashboard', manager, socket, browser, expected);
  await closeQuantity(manager, 'canonical-long', 4, now + 1);
  assert.equal(manager.get('activeTrades').get('canonical-long').remainingOrderQuantity, 6);
  capture('partial_fill_retains_owner', manager, socket, browser, expected);
  await closeQuantity(manager, 'canonical-long', 6, now + 2);
  capture('full_close_removes_owner_row', manager, socket, browser, { 'conflicting-short': expected['conflicting-short'] });
  assert.equal(manager.get('closedTrades').at(-1).strategy, 'EMASMACrossover', 'closed record preserves actual owner on both versions');
  await closeQuantity(manager, 'conflicting-short', 10, now + 3);
  capture('all_closed', manager, socket, browser, {});

  // Restore only synthetic prior-version records, exercising supported legacy
  // ownership aliases and object-form persistence without changing settings.
  const template = new Map(persisted.activeTrades).get('canonical-long');
  const legacyCases = [
    { id: 'legacy-strategy', strategy: 'legacy-strategy-owner', source: 'legacy-source-ignored' },
    { id: 'legacy-source', source: 'legacy-source-owner' },
    { id: 'legacy-unknown' },
    { id: 'legacy-empty', entryStrategy: '', strategy: 'empty-canonical-fallback' },
    { id: 'legacy-conflict', entryStrategy: 'retained-canonical-owner', strategy: 'retained-alias', source: 'retained-source' },
  ];
  const legacyTrades = Object.fromEntries(legacyCases.map((test, index) => {
    const trade = { ...template, orderId: test.id, id: test.id, entryTime: now - (index + 10) * 1000 };
    delete trade.entryStrategy; delete trade.strategy; delete trade.source;
    Object.assign(trade, test); return [test.id, trade];
  }));
  const legacyState = { ...persisted, activeTrades: legacyTrades, position: 5000, inPosition: 5000, positionCount: 5 };
  fs.writeFileSync(saved.stateFile, JSON.stringify(legacyState));
  socket.close(); manager = new StateManager(); socket = attach(manager); browser = panel();
  const legacyExpected = { 'legacy-strategy': 'legacy-strategy-owner', 'legacy-source': 'legacy-source-owner',
    'legacy-unknown': null, 'legacy-empty': 'empty-canonical-fallback',
    'legacy-conflict': version === 'candidate' ? 'retained-canonical-owner' : 'retained-alias' };
  capture('legacy_restore_aliases_and_unknown', manager, socket, browser, legacyExpected);
  const stateSnapshot = manager.getState();
  for (const activeTrades of [Array.from(stateSnapshot.activeTrades), Object.fromEntries(stateSnapshot.activeTrades), [...stateSnapshot.activeTrades.values()]]) {
    assert.deepEqual(ownerMap(manager._buildScopedDashboardPositions({ ...stateSnapshot, activeTrades })), legacyExpected);
  }
  const modules = Object.keys(require.cache).filter(filename => filename.startsWith(root + path.sep)
    && !filename.includes('/node_modules/') && filename !== __filename).map(filename => {
      const relative = path.relative(root, filename); assert(pin.manifest[relative], relative);
      return { file: relative, sha256: sha(fs.readFileSync(filename)) };
    });
  console.log('OWNER_REVIEW_RESULT ' + JSON.stringify({ version, source: version === 'candidate' ? pin.candidate : pin.base,
    verifiedSourceFiles: Object.keys(pin.manifest).length, ownerSourceSha256: sha(fs.readFileSync(path.join(root, 'core/StateManager.js'))),
    panelSourceSha256: sha(fs.readFileSync(path.join(root, panelPath))), loadedSources: modules,
    stages, retentionContrasts: ['price event', 'entry event', 'disk save/load', 'new dashboard without pending-entry cache',
      'partial fill', 'full close', 'legacy object-form saved state', 'array pairs/object/array-values projections'],
    renderedStrategyLabel: false, rowGeneration: 'real panel template with DOM test double; no real browser' }));
}
main().then(() => { for (const socket of sockets) socket.close(); for (const browser of panels) browser.api.teardown(); process.exit(0); },
  error => { console.error(error.stack); process.exit(1); });
