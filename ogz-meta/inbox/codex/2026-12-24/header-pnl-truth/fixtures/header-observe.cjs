'use strict';
// Actual StateManager projection and production header; synthetic accounts only.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
require(process.cwd() + '/test/fixtures/canonical-config-snapshot')();
const manager = require(process.cwd() + '/core/StateManager').getInstance();
const candidate = process.argv.includes('candidate');
const delivered = process.argv.includes('delivered');
const sourcePath = candidate ? path.join(__dirname, 'header-strip.candidate.js') : 'public/js/panels/header-strip.js';
const source = fs.readFileSync(sourcePath, 'utf8');
const frames = [];
manager.dashboardWs = { readyState: 1, send: text => frames.push(JSON.parse(text)) };
function snapshot(owner, initialBalance, pnl) {
  assert.equal(manager.initializeFreshState(initialBalance, { source: 'synthetic-header-proof' }).success, true);
  manager.set('realizedPnL', pnl);
  assert.equal(manager.broadcastToDashboard({}, { source: 'synthetic-header-proof' }), true);
  return { ...frames.at(-1), ownerId: owner };
}
function header() {
  const nodes = new Map(), handlers = new Map(), modules = new Map();
  const node = key => {
    if (!nodes.has(key)) nodes.set(key, {
      textContent: '', innerHTML: '', className: '', style: {}, value: '', dataset: {},
      querySelector: selector => node(selector), appendChild() {}, remove() {},
      addEventListener() {}, removeEventListener() {},
      setAttribute(name, value) { this[name] = String(value); },
      classList: { toggle() {}, add() {}, remove() {} }
    });
    return nodes.get(key);
  };
  const socket = { registerHandler: (event, callback) => {
    if (!handlers.has(event)) handlers.set(event, []);
    handlers.get(event).push(callback);
  } };
  const OGZ = { bus: { on() {}, off() {}, emit() {} }, get: name => name === 'Socket' ? socket : modules.get(name),
    register: (name, value) => modules.set(name, value) };
  const document = { getElementById: id => id === 'ogz-header-strip-styles' ? null : node(id),
    createElement: tag => node('element:' + tag), head: node('head') };
  vm.runInNewContext(source, { window: { OGZ }, document, console, Date, Intl, setTimeout: () => 1, clearTimeout() {} });
  const api = modules.get('HeaderStrip');
  api.init();
  return { emit: (event, value) => (handlers.get(event) || []).forEach(cb => cb(value)),
    read: () => ({ hero: node('#hsHeroPriceMain').textContent, pnl: node('#hsHeroPriceDelta').textContent,
      trades: node('[data-k="trades"]').textContent, win: node('[data-k="win"]').textContent,
      risk: node('#hsRiskPercent').textContent, riskLevel: node('#hsRiskLevel').textContent,
      api: api.getEquity(), compute: api._compute() }) };
}
const observations = [];
const ui = header();
observations.push({ case: 'before_snapshot', observed: ui.read() });
const loss = snapshot('synthetic-A', 1000, -50);
ui.emit('state_update', loss);
observations.push({ case: 'A_loss', authoritative: loss.state, observed: ui.read() });
assert.equal(loss.state.equity, 950);
assert.equal(loss.state.totalPnL, -50);
assert.equal(loss.state.initialBalance, 1000);
if (candidate || delivered) assert.match(ui.read().pnl, /\$-50\.00 \(-5\.00%\).*since start/);
else assert.match(ui.read().pnl, /\$-50\.00 \(-5\.00%\) session/);
const gain = snapshot('synthetic-B', 2000, 100);
ui.emit('state_update', gain);
observations.push({ case: 'B_owner_replacement', authoritative: gain.state, observed: ui.read() });
if (candidate || delivered) assert.match(ui.read().pnl, /\+\$100\.00 \(\+5\.00%\).*since start/);
else assert.match(ui.read().pnl, /\+\$1100\.00 \(\+110\.00%\) session/);
const bLoss = snapshot('synthetic-B', 2000, -100);
ui.emit('state_update', bLoss);
observations.push({ case: 'B_loss_same_owner', authoritative: bLoss.state, observed: ui.read() });
if (candidate || delivered) {
  assert.match(ui.read().pnl, /\$-100\.00 \(-5\.00%\).*since start/);
  assert.equal(ui.read().risk, '5%');
} else {
  assert.match(ui.read().pnl, /\+\$900\.00 \(\+90\.00%\) session/);
  assert.equal(ui.read().risk, '0%');
}
const missing = structuredClone(bLoss);
missing.state.totalPnL = null; missing.state.initialBalance = null;
ui.emit('state_update', missing);
observations.push({ case: 'unavailable_performance', observed: ui.read() });
if (candidate || delivered) {
  assert.doesNotMatch(ui.read().pnl, /\$[0-9]/);
  assert.equal(ui.read().riskLevel, 'WAIT');
} else assert.match(ui.read().pnl, /\+\$900\.00/);
ui.emit('state_update', loss);
ui.emit('socket_disconnected', { reason: 'synthetic transport closed' });
observations.push({ case: 'disconnect', observed: ui.read() });
if (candidate || delivered) {
  assert.equal(ui.read().hero, '$--.--');
  assert.equal(ui.read().riskLevel, 'WAIT');
} else assert.match(ui.read().pnl, /\$-50\.00/);
ui.emit('state_update', gain);
observations.push({ case: 'reconnect_current_owner', observed: ui.read() });
if (candidate || delivered) assert.equal(ui.read().api.totalPnL, 100);
const reopened = header(); reopened.emit('state_update', gain);
observations.push({ case: 'new_browser_same_snapshot', observed: reopened.read() });
if (candidate || delivered) assert.equal(ui.read().pnl, reopened.read().pnl);
else assert.notEqual(ui.read().pnl, reopened.read().pnl);
console.log('HEADER_RESULT ' + JSON.stringify({ source: {
  header: crypto.createHash('sha256').update(source).digest('hex'),
  StateManager: crypto.createHash('sha256').update(fs.readFileSync('core/StateManager.js')).digest('hex') },
  variant: candidate ? 'candidate' : delivered ? 'delivered' : 'before', observations,
  limits: 'Actual production projection/header in isolation. Synthetic StateManager input and DOM/socket recorder; no trading account changes, real broker fill or browser geometry claim.' }));
process.exit(0);
