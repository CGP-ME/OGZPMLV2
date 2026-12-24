'use strict';
// Real Socket + complete LiveReport modules; DOM/transport shims reused from
// the header-disconnect fixture. Synthetic frames only; not browser proof.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const panelPath = 'public/js/panels/live-report.js';
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const hash = p => crypto.createHash('sha256').update(read(p)).digest('hex');
const logs = [];
const quietConsole = Object.fromEntries(['log', 'warn', 'error', 'info', 'debug'].map(k => [k, (...args) => logs.push({ level: k, message: args.map(String).join(' ') })]));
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
  const rootEl = new Element('header'); rootEl.id = 'liveReport'; nodes.set(rootEl.id, rootEl);
  const document = { body: new Element('body'), head: new Element('head'), title: 'Synthetic observation trace review',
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
  vm.runInContext(read(panelPath), context, { filename: panelPath });
  const panel = OGZ.get('LiveReport'); assert(panel, 'LiveReport registration'); panel.init(); assert.ok(panel._compute().mounted);
  const socket = OGZ.get('Socket');
  const connect = () => { socket.connect(); const transport = sockets.at(-1); transport.open(); transport.receive({ type: 'auth_success' }); return transport; };
  let transport = connect();
  return { receive(frame) { transport.receive(frame); return {
    summary: nodes.get('data-k:trace').textContent,
    meta: nodes.get('data-k:traceMeta').textContent,
    hasTrace: panel._compute().hasTrace,
  }; }, teardown() { panel.teardown(); } };
}
const page = browser();
const cases = [];
function observe(name, event, fields = {}) {
  const frame = { type: 'trace_event', event, timestamp: Date.now(),
    fields: { symbol: 'BTC-USD', timeframe: '30m', traceId: 'synthetic-' + name, brokerId: 'kraken', executionMode: 'paper', ...fields } };
  const result = page.receive(frame);
  assert.ok(result.hasTrace, name);
  cases.push({ name, frame, result });
  return result;
}
const explanation = 'Candle received for observation; this timeframe does not trigger entries';
for (const timeframe of ['30m', '1d']) {
 const row = observe('observation-' + timeframe, 'CANDLE_OBSERVATION_ONLY', { timeframe, reason: 'configured_for_observation_not_entry' });
 assert.match(row.summary, /configured_for_observation_not_entry/);
 assert.match(row.meta, /BTC-USD/); assert.ok(row.meta.includes(timeframe));
 if (process.argv.includes('--before')) {
  assert.match(row.summary, /UNMAPPED_TRACE_EVENT/); assert.match(row.meta, /action required add trace vocabulary/);
 } else {
  assert.ok(row.summary.includes(explanation));
  assert.doesNotMatch(row.summary + row.meta, /UNMAPPED_TRACE_EVENT|action required/);
 }
}
const unknown = observe('unknown', 'SYNTHETIC_UNKNOWN', { reason: 'retain_unknown_reason' });
assert.match(unknown.summary, /UNMAPPED_TRACE_EVENT/); assert.match(unknown.summary, /retain_unknown_reason/);
assert.match(unknown.meta, /action required add trace vocabulary/);
const missing = observe('missing', undefined, { reason: 'retain_missing_event_reason' });
assert.match(missing.summary, /TRACE_SCHEMA_ERROR/); assert.match(missing.meta, /fix trace payload schema/);
const rejected = observe('rejected', 'CANDLE_SCOPE_REJECTED', { reason: 'synthetic_owner_mismatch' });
assert.match(rejected.summary, /CANDLE_SCOPE_REJECTED/); assert.match(rejected.summary, /synthetic_owner_mismatch/);
assert.ok(!rejected.summary.includes(explanation));
const action = observe('action-required', 'CANDLE_OBSERVATION_ONLY', { reason: 'configured_for_observation_not_entry', operatorActionRequired: true });
assert.match(action.meta, process.argv.includes('--before') ? /action required add trace vocabulary/ : /action required inspect recorded failure/);
const different = observe('different-reason', 'CANDLE_OBSERVATION_ONLY', { reason: 'synthetic_unrecognized_reason' });
assert.match(different.summary, /synthetic_unrecognized_reason/); assert.ok(!different.summary.includes(explanation));
const absent = observe('absent-reason', 'CANDLE_OBSERVATION_ONLY');
assert.ok(!absent.summary.includes(explanation));
page.teardown();
assert.equal(logs.filter(row => row.level === 'error').length, 0, JSON.stringify(logs.filter(row => row.level === 'error')));
console.log(JSON.stringify({ phase: process.argv.includes('--before') ? 'before' : 'after',
 source: Object.fromEntries([panelPath, 'public/js/websocket.js', 'run-empire-v2.js'].map(p => [p, hash(p)])),
 cases, completed: true, limits: 'Synthetic socket transport and DOM; actual browser and native producer evidence retained separately.' }, null, 2));
