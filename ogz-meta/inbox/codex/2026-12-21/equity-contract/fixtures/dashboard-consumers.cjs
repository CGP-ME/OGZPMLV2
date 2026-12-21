'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// Executes the production panel event handlers/renderers. DOM and socket are
// recording substitutes, so this establishes DOM assignments, not browser layout.
module.exports = function checkPanels(recovered, missing, enforce) {
  const nodes = [], ids = new Map(), handlers = new Map(), modules = new Map();
  class Element {
    constructor() {
      this.children = []; this.style = {}; this.dataset = {}; this.textContent = '';
      this.innerHTML = ''; this.selectors = new Map(); this.classList = { add() {}, remove() {}, toggle() {}, contains() { return false; } };
      nodes.push(this);
    }
    closest() { return this.parentNode; }
    appendChild(node) { this.children.push(node); node.parentNode = this; return node; }
    querySelector(selector) {
      if (selector.startsWith('#')) {
        const id = selector.slice(1); if (!ids.has(id)) ids.set(id, new Element()); return ids.get(id);
      }
      if (!this.selectors.has(selector)) this.selectors.set(selector, new Element());
      return this.selectors.get(selector);
    }
    querySelectorAll() { return []; }
    addEventListener() {} removeEventListener() {} setAttribute() {} remove() {}
  }
  for (const id of ['dashHeader', 'riskGauge', 'sizePreview', 'openPositions']) ids.set(id, new Element());
  const document = { getElementById: id => ids.get(id) || null, createElement: () => new Element(),
    querySelector: () => null, querySelectorAll: () => [], head: new Element(), body: new Element(),
    addEventListener() {}, readyState: 'complete' };
  for (const root of ids.values()) document.body.appendChild(root);
  const socket = { registerHandler(name, callback) {
    if (!handlers.has(name)) handlers.set(name, []); handlers.get(name).push(callback);
  } };
  const bus = { on() {}, off() {}, emit() {} };
  const OGZ = { bus, register: (name, api) => modules.set(name, api),
    get: name => name === 'Socket' ? socket : modules.get(name) };
  const storage = new Map();
  const window = { OGZ, addEventListener() {}, localStorage: { getItem: k => storage.get(k) ?? null,
    setItem: (k, v) => storage.set(k, String(v)), removeItem: k => storage.delete(k) } };
  const sandbox = vm.createContext({ window, document, OGZ, console, localStorage: window.localStorage,
    setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
    requestAnimationFrame: fn => fn(), Date, Intl, Map, Set });
  for (const path of ['header-strip', 'risk-gauge', 'size-preview', 'open-positions']) {
    vm.runInContext(fs.readFileSync(`public/js/panels/${path}.js`, 'utf8'), sandbox, { filename: path + '.js' });
  }
  for (const api of modules.values()) api.init();
  assert.equal(modules.size, 4);
  assert.equal(handlers.get('state_update').length, 4, 'All real panel handlers must be connected');
  const emit = (kind, packet) => handlers.get(kind).forEach(handler => handler(packet));
  const rows = () => nodes.filter(n => n.className === 'op-row');
  const observe = () => ({ header: modules.get('HeaderStrip').getEquity(),
    heroText: ids.get('hsHeroPriceMain').textContent,
    risk: modules.get('RiskGauge')._compute(), riskText: ids.get('riskGauge').querySelector('.rg-pct-sub').textContent,
    size: modules.get('SizePreview')._compute(), positions: modules.get('OpenPositions').getPositions(),
    positionRow: rows().at(-1)?.innerHTML ?? null, aggregatePnl: ids.get('opAggregatePnl')?.textContent });
  const prime = () => {
    emit('price', { data: { price: 50000, equity: recovered.equity, indicators: { atr: 50 } } });
    emit('state_update', { state: recovered, timestamp: Date.now() });
  };
  prime(); const priced = observe();
  assert.equal(priced.header.equity, recovered.equity);
  assert.equal(priced.risk.ready, true); assert.equal(priced.size.ready, true);
  emit('state_update', { state: missing, timestamp: Date.now() });
  const unavailable = observe();
  if (enforce) {
    assert.equal(unavailable.header.equity, null); assert.equal(unavailable.heroText, '$--.--');
    assert.equal(unavailable.risk.ready, false); assert.equal(unavailable.riskText, 'WAIT');
    assert.equal(unavailable.size.ready, false);
    assert.equal(unavailable.positions[0].current, null);
    assert.match(unavailable.positionRow, /id="opCurrent-[^"]+">--<\/div>/);
    assert.equal(unavailable.aggregatePnl, '--');
  }
  emit('price', { data: { symbol: 'AAA', price: 101 } });
  const priceBeforeAccountSnapshot = observe();
  if (enforce) assert.equal(priceBeforeAccountSnapshot.aggregatePnl, '--');
  const updatePaths = [];
  for (const kind of ['price', 'balance_update']) {
    prime(); emit(kind, kind === 'price' ? { data: { price: 50000, equity: null } } : { equity: null });
    const value = observe();
    if (enforce) { assert.equal(value.risk.ready, false); assert.equal(value.size.ready, false); }
    if (enforce && kind === 'balance_update') assert.equal(value.header.equity, null);
    updatePaths.push({ kind, value });
  }
  prime(); const restored = observe();
  assert.equal(restored.header.equity, recovered.equity);
  assert.equal(restored.risk.ready, true); assert.equal(restored.size.ready, true);
  emit('state_update', { state: { ...recovered, equity: 0 } });
  const zero = observe();
  if (enforce) { assert.equal(zero.risk.equity, 0); assert.equal(zero.risk.ready, true); }
  return { priced, unavailable, priceBeforeAccountSnapshot, updatePaths, restored, zero,
    limits: 'Actual production handlers and renderers; recording DOM/socket, not a real browser.' };
};
