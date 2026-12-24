'use strict';
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = process.cwd();
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const mode = process.argv[2];
assert.ok(['base', 'candidate'].includes(mode));
const pin = JSON.parse(fs.readFileSync(root + '/ogz-meta/inbox/codex/2026-12-24/control-panel-save-review/fixtures/source-pin.json'));
for (const file of ['public/js/panels/configuration-settings.js', 'foundation/ConfigLoader.js', 'core/AtomicWrite.js', 'config/settings.json', 'config/internals.json', 'modules/EMASMACrossoverSignal.js']) assert.equal(sha(fs.readFileSync(file)), pin.files[file].sha256, file);
const applyPath = root + '/ogz-meta/inbox/codex/2026-12-24/stop3-customer-browser/fixtures/apply-timing-candidate.cjs';
assert.equal(sha(fs.readFileSync(applyPath)), '90da05d1a154418f87050e295e3fc7e8fba6f4c4e39d5fc5951e1adcff80102f');
if (mode === 'candidate') require(applyPath);
const snapshot = require(root + '/test/fixtures/canonical-config-snapshot.js')();
const ConfigLoader = require(root + '/foundation/ConfigLoader');
const EMA = require(root + '/modules/EMASMACrossoverSignal');
const result = { mode, sourceHead: pin.head, panelSha256: sha(fs.readFileSync('public/js/panels/configuration-settings.js')), applySha256: sha(fs.readFileSync(applyPath)), cases: [], mismatches: [], checks: [] };
function check(name, condition) { assert.ok(condition, name); result.checks.push(name); }
class Element {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.dataset = {}; this.style = {}; this.attributes = {}; this.listeners = {}; this.value = ''; this.disabled = false; this.hidden = false; this.className = ''; this._text = ''; }
  set textContent(text) { this._text = String(text); this.children = []; }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
  append(...children) { for (const child of children) { child.parentNode = this; this.children.push(child); } }
  appendChild(child) { this.append(child); return child; }
  replaceChildren(...children) { this.children = []; this._text = ''; this.append(...children); }
  removeChild(child) { this.children = this.children.filter(c => c !== child); child.parentNode = null; }
  get firstChild() { return this.children[0]; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name]; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  event(type) { if (this.disabled) throw new Error('Fixture attempted disabled ' + type + ': ' + this.textContent); for (const fn of this.listeners[type] || []) fn({ preventDefault() {}, target: this }); }
  get classList() { const el = this; return { toggle(c, on) { const s = new Set(el.className.split(/\s+/)); if (on) s.add(c); else s.delete(c); el.className = [...s].join(' '); }, add(...c) { for (const item of c) this.toggle(item, true); }, remove(...c) { for (const item of c) this.toggle(item, false); } }; }
}
function descendants(el) { return [el, ...el.children.flatMap(descendants)]; }
const rootEl = new Element('details'); rootEl.id = 'configurationSettings';
const document = { createElement: tag => new Element(tag), getElementById: id => descendants(rootEl).find(e => e.id === id) || null };
const registered = {}, handlers = {}, sent = [], received = [];
const ownerId = 'fictional-review-owner-A';
let nextTimer = 1;
const timers = new Map();
const socket = {
  isConnected: () => true,
  registerHandler(type, handler) { handlers[type] = handler; },
  send(request) {
    sent.push(request);
    const response = request.type === 'get_settings' ? { success: true, ...ConfigLoader.getSettingsView() } : ConfigLoader.saveSettings(request);
    const frame = { type: 'settings_result', requestId: request.requestId, ownerId, ...response };
    received.push(frame); queueMicrotask(() => handlers.settings_result(frame)); return true;
  },
};
const OGZ = { register(name, module) { registered[name] = module; }, get(name) { return name === 'Socket' ? socket : registered[name]; } };
vm.runInNewContext(fs.readFileSync('public/js/panels/configuration-settings.js', 'utf8'), {
  window: { OGZ, crypto }, document, console,
  setTimeout(fn, ms) { const id = nextTimer++; timers.set(id, { fn, ms }); return id; }, clearTimeout(id) { timers.delete(id); },
}, { filename: 'public/js/panels/configuration-settings.js' });
function one(predicate) { const nodes = descendants(rootEl).filter(predicate); assert.equal(nodes.length, 1, 'DOM match count: ' + nodes.length); return nodes[0]; }
const byClass = name => one(e => e.className.split(/\s+/).includes(name));
const button = text => one(e => e.tagName === 'BUTTON' && e.textContent === text);
function search(path) { const input = byClass('settings-search'); input.value = path; input.event('input'); }
function fieldInput(path) { return one(e => e.dataset.path === path && ['INPUT', 'BUTTON', 'SELECT', 'TEXTAREA'].includes(e.tagName)); }
function badgeFor(path) { return descendants(one(e => e.dataset.path === path && e.tagName === 'DIV')).find(e => e.className === 'settings-effect'); }
function flush() { return new Promise(resolve => setImmediate(resolve)); }

async function main() {
  registered.ConfigurationSettings.init(); await flush();
  const select = one(e => e.attributes['aria-label'] === 'Settings bot owner'); select.value = ownerId; select.event('change');
  const view = ConfigLoader.getSettingsView();
  const actualFields = Object.entries(view.fields);
  const newThenNext = actualFields.find(([, f]) => f.type === 'number' && /^new_.*_and_next_/.test(f.effect));
  check('current producer has a new-then-next mixed descriptor', !!newThenNext);
  const lifecycle = actualFields.find(([, f]) => f.type === 'number' && /(?:scheduled|rebuild|initialization|detector|engine|feature_extraction|pattern_memory|performance_analyzer)/i.test(f.effect) && !/new_trade|restart/.test(f.effect));
  const restart = actualFields.find(([, f]) => f.type === 'number' && /restart/i.test(f.effect));
  const cases = [
    { name: 'next then new: actual EMA period', path: 'strategies.EMASMACrossover.fastPeriod', expected: ['next', 'new'] },
    { name: 'new then next: actual entry consistency budget', path: newThenNext[0], expected: ['next', 'new'] },
    { name: 'ordinary next evaluation', path: 'confidence.minTradeConfidence', expected: ['next'] },
    { name: 'ordinary new trades', path: 'exitContracts.EMASMACrossover.maxHoldTimeMinutes', expected: ['new'] },
  ];
  if (lifecycle) cases.push({ name: 'ordinary lifecycle', path: lifecycle[0], expected: ['lifecycle'] });
  if (restart) cases.push({ name: 'ordinary restart', path: restart[0], expected: ['restart'] });
  const filterNames = { next: 'Next evaluation', new: 'New trades', lifecycle: 'Lifecycle / scheduled', restart: 'Restart' };
  for (const test of cases) {
    button('All').event('click'); search(test.path);
    const field = view.fields[test.path], initialBadge = badgeFor(test.path).textContent;
    const input = fieldInput(test.path); input.value = String(Number(field.value) + (Number(field.value) < 0 ? -.01 : .01)); input.event('input');
    if (byClass('settings-review-toggle').textContent === 'Review changes') byClass('settings-review-toggle').event('click');
    const reviewBadge = descendants(byClass('settings-review')).find(e => e.className === 'settings-effect').textContent;
    const actual = [];
    for (const [bucket, name] of Object.entries(filterNames)) {
      button(name).event('click');
      if (descendants(rootEl).some(e => e.dataset.path === test.path && ['INPUT', 'BUTTON', 'SELECT', 'TEXTAREA'].includes(e.tagName))) actual.push(bucket);
    }
    const expectedBadge = test.expected.map(k => k === 'restart' ? 'Restart required' : filterNames[k]).join(' / ');
    const entry = { ...test, descriptor: field.effect, badge: initialBadge, reviewBadge, filters: actual, expectedBadge };
    result.cases.push(entry);
    const truthfulBadges = test.expected.length === 1 && test.expected[0] === 'new' ? ['New trades', 'New trades only'] : [expectedBadge];
    if (JSON.stringify(actual) !== JSON.stringify(test.expected) || !truthfulBadges.includes(initialBadge) || !truthfulBadges.includes(reviewBadge)) result.mismatches.push(test.name);
    button('All').event('click'); button('Discard selected owner edits').event('click');
    if (descendants(rootEl).some(e => e.tagName === 'BUTTON' && e.textContent === 'Hide changes')) button('Hide changes').event('click');
  }
  const provider = () => ({ ...ConfigLoader.get('strategies.EMASMACrossover'), ...ConfigLoader.get('strategyBehavior.emaCrossover') });
  const ema = new EMA(provider(), provider);
  const path = 'strategies.EMASMACrossover.fastPeriod', before = ConfigLoader.getReceipt();
  search(path); const input = fieldInput(path); input.value = '10'; input.event('input');
  button('Save edited settings').event('click'); await flush();
  const request = sent.filter(x => x.type === 'save_settings').at(-1), reply = received.find(x => x.requestId === request.requestId);
  const candles = Array.from({ length: 220 }, (_, i) => ({ o: 100 + i / 10, h: 101 + i / 10, l: 99 + i / 10, c: 100.5 + i / 10, v: 1000, t: 1800000000000 + i * 60000 }));
  ema.observe(candles.at(-1), candles);
  check('Save still carries the selected owner and original revision/hash', request.ownerId === ownerId && request.expectedRevision === before.settings && request.expectedSettingsHash === before.settingsHash);
  check('actual writer and existing next-observation consumer agree at period 10', reply.saved && reply.applied && reply.changed && reply.fields[path].value === 10 && ema.configReceipt.fastPeriod === 10);
  check('panel confirms only the returned value and full identity', fieldInput(path).value === '10' && JSON.stringify(JSON.parse(byClass('settings-identity').textContent)) === JSON.stringify(reply.configuration) && byClass('settings-status').textContent.includes('Bot confirmed'));
  result.save = { changed: reply.changed, beforePeriod: 9, savedPeriod: reply.fields[path].value, nextObservationPeriod: ema.configReceipt.fastPeriod, returnedIdentityMatches: true, badgeAfterSave: badgeFor(path).textContent };
  result.loadedSourceHashes = Object.fromEntries(Object.keys(require.cache).filter(f => f.startsWith(root + '/') && !f.includes('/node_modules/') && !f.includes('/inbox/')).sort().map(f => [f.slice(root.length + 1), sha(fs.readFileSync(f))]));
  result.unrepresentedOrdinaryTypes = { lifecycle: !lifecycle, restart: !restart };
  result.verdict = result.mismatches.length ? 'BLOCKING_DISPLAY_MISMATCH' : 'CLEAN_SCOPED_TIMING_DISPLAY';
  console.log('TIMING_REVIEW_RESULT ' + JSON.stringify(result));
}
main().catch(error => { console.error(error.stack); process.exitCode = 1; });
