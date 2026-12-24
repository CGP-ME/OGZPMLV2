'use strict';
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const WebSocket = require('ws');
const root = process.cwd();
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const clone = value => JSON.parse(JSON.stringify(value));
const pin = JSON.parse(fs.readFileSync(__dirname + '/source-pin.json'));
for (const [file, value] of Object.entries(pin.files)) assert.equal(sha(fs.readFileSync(file)), value.sha256, file);
const result = { source: pin, checks: [], cases: [], limitations: [
  'Actual current HTML inline boot, core registry, Socket, configuration panel, HTTP/WS relay, WebSocketManager and ConfigLoader execute in mandatory isolation.',
  'Minimal DOM and cookie-aware Node fetch/WebSocket adapters replace browser layout, browser cookie handling and TLS. This is not a customer browser receipt.',
  'One actual configuration owner; a second authenticated synthetic bot responds with a fixed initial view solely to challenge routing and draft ownership.',
  'Runner onSettingsApplied side effects are represented by a recording callback; no full runner, broker, trade or live configuration is used.',
] };
function check(name, condition, details) {
  assert.ok(condition, name + (details === undefined ? '' : ': ' + JSON.stringify(details)));
  result.checks.push(name);
}
async function until(fn, label, ms = 6000) {
  const end = Date.now() + ms;
  while (!fn()) {
    if (Date.now() > end) throw new Error('Timed out: ' + label);
    await new Promise(resolve => setTimeout(resolve, 10));
  }
}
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
const baseUrl = 'http://127.0.0.1:3010';
const wsUrl = 'ws://127.0.0.1:3010/ws';
const token = 'placeholder-dashboard-token';
process.env.PROFILE = 'paper';
fs.writeFileSync('.env', ['WEBSOCKET_AUTH_TOKEN=' + token, 'ALPACA_API_KEY=test-alpaca-key', 'ALPACA_API_SECRET=test-alpaca-secret', 'KRAKEN_API_KEY=test-kraken-key', 'KRAKEN_API_SECRET=test-kraken-secret', ''].join('\n'));
const settingsBefore = fs.readFileSync('config/settings.json', 'utf8');
const initial = require(root + '/test/fixtures/canonical-config-snapshot.js')();
const ConfigLoader = require(root + '/foundation/ConfigLoader');
const WebSocketManager = require(root + '/core/WebSocketManager');
const EMA = require(root + '/modules/EMASMACrossoverSignal');
const initialView = clone(ConfigLoader.getSettingsView());
const applied = [];
const ctx = { isRunning: false, config: initial.config, onSettingsApplied(snapshot, receipt) { applied.push({ revision: snapshot.revisions.settings, requestId: receipt.requestId }); } };
const manager = new WebSocketManager(ctx, { wsUrl, authToken: token });
let server, other, browser, serverLog = '', otherId, otherSaves = 0, otherReads = 0;
let hold = false, held = [];

function makeBrowser() {
  const html = fs.readFileSync('public/control-panel.html', 'utf8');
  const body = new Element('body'); body.dataset.socketStream = 'settings';
  for (const match of html.matchAll(/<([a-z]+)\b[^>]*\bid="([^"]+)"[^>]*>/g)) { const el = new Element(match[1]); el.id = match[2]; body.append(el); }
  const document = { body, readyState: 'complete', title: 'isolated review', createElement: tag => new Element(tag), getElementById: id => descendants(body).find(e => e.id === id) || null, querySelector: () => null };
  let cookie = '', nextTimer = 1;
  const timers = new Map(), sockets = [], requests = [], incoming = [], logs = [];
  const browserFetch = async (url, options = {}) => {
    const headers = { ...options.headers, Origin: baseUrl, ...(cookie ? { Cookie: cookie } : {}) };
    const response = await fetch(new URL(url, baseUrl), { ...options, headers });
    const setCookie = response.headers.get('set-cookie'); if (setCookie) cookie = setCookie.split(';')[0];
    return response;
  };
  class BrowserSocket extends WebSocket {
    constructor(url) { super(url, { headers: { Cookie: cookie, Origin: baseUrl } }); sockets.push(this); this.on('message', raw => incoming.push(JSON.parse(raw))); }
    send(raw) { requests.push(JSON.parse(raw)); return super.send(raw); }
  }
  const window = { location: { protocol: 'http:', host: '127.0.0.1:3010', pathname: '/control-panel.html', search: '', hash: '', reload() {} }, crypto, localStorage: { getItem() { return null; }, removeItem() {} }, history: { replaceState() {} } };
  const context = vm.createContext({ window, document, WebSocket: BrowserSocket, fetch: browserFetch, URLSearchParams, console: { log(...a) { logs.push(a.join(' ')); }, warn(...a) { logs.push(a.join(' ')); }, error(...a) { logs.push(a.join(' ')); } },
    setTimeout(fn, ms) { const id = nextTimer++; timers.set(id, { fn, ms }); return id; }, clearTimeout(id) { timers.delete(id); },
    setInterval() { return nextTimer++; }, clearInterval() {} });
  for (const file of ['public/js/core.js', 'public/js/websocket.js', 'public/js/panels/configuration-settings.js']) vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
  for (const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInContext(match[1], context, { filename: 'public/control-panel.html:inline' });
  function one(fn) { const nodes = descendants(body).filter(fn); assert.equal(nodes.length, 1, 'Expected one DOM match, got ' + nodes.length); return nodes[0]; }
  const ui = {
    requests, incoming, logs, sockets, window,
    one, byClass: c => one(e => e.className.split(/\s+/).includes(c)),
    byText: text => one(e => e.tagName === 'BUTTON' && e.textContent === text),
    input(path) { return one(e => e.dataset.path === path && ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(e.tagName)); },
    row(path) { return one(e => e.dataset.path === path && e.tagName === 'DIV'); },
    status() { return this.byClass('settings-status').textContent; },
    identity() { return JSON.parse(this.byClass('settings-identity').textContent); },
    select(owner) { const el = one(e => e.attributes['aria-label'] === 'Settings bot owner'); el.value = owner; el.event('change'); },
    search(path) { const el = this.byClass('settings-search'); el.value = path; el.event('input'); },
    edit(path, raw) { this.search(path); const input = this.input(path); input.value = raw; input.event('input'); },
    save() { this.byText('Save edited settings').event('click'); return requests.filter(r => r.type === 'save_settings').at(-1); },
    expire(ms) { for (const [id, timer] of [...timers]) if (timer.ms === ms) { timers.delete(id); timer.fn(); } },
    async refresh() { this.expire(15000); const before = incoming.length; this.byText('Refresh connected bots').event('click'); const id = requests.filter(r => r.type === 'get_settings').at(-1).requestId; await until(() => incoming.slice(before).some(r => r.requestId === id && r.ownerId === ctx.dashboardConnectionId) && (other.readyState !== WebSocket.OPEN || incoming.slice(before).some(r => r.requestId === id && r.ownerId === otherId)), 'refreshed owners'); this.expire(15000); },
  };
  return ui;
}

async function main() {
  server = spawn(process.execPath, ['ogzprime-ssl-server.js'], { cwd: root, env: { ...process.env }, stdio: ['ignore', 'pipe', 'pipe'] });
  server.stdout.on('data', data => { serverLog += data; }); server.stderr.on('data', data => { serverLog += data; });
  await until(() => serverLog.includes('WebSocket server listening'), 'isolated server startup', 10000);
  manager.initializeDashboardWebSocket();
  const primaryReceived = [];
  ctx.dashboardWs.on('message', raw => primaryReceived.push(JSON.parse(raw)));
  await until(() => primaryReceived.some(f => f.type === 'identification_confirmed'), 'primary bot identity');
  const originalSend = ctx.dashboardWs.send.bind(ctx.dashboardWs);
  ctx.dashboardWs.send = raw => { const data = JSON.parse(raw); if (hold && data.type === 'settings_result') { held.push(raw); return; } return originalSend(raw); };
  const primaryId = ctx.dashboardConnectionId;
  other = new WebSocket(wsUrl);
  other.on('message', raw => {
    const data = JSON.parse(raw);
    if (data.type === 'auth_success') { otherId = data.connectionId; other.send(JSON.stringify({ type: 'identify', source: 'trading_bot' })); }
    if (data.type === 'get_settings') { otherReads++; other.send(JSON.stringify({ type: 'settings_result', requestId: data.requestId, success: true, ...initialView })); }
    if (data.type === 'save_settings') { otherSaves++; }
  });
  await new Promise(resolve => other.once('open', resolve)); other.send(JSON.stringify({ type: 'auth', token }));
  await until(() => otherId && otherReads, 'contrasting bot identity');
  browser = makeBrowser();
  await new Promise(resolve => setTimeout(resolve, 80));
  browser.expire(1500);
  const tokenInput = browser.one(e => e.id === 'cpToken'); tokenInput.value = token;
  browser.one(e => e.id === 'cpSignInForm').event('submit');
  await until(() => browser.window.OGZ.get('Socket').isConnected() && browser.incoming.filter(f => f.type === 'settings_result' && f.requestId === browser.requests.find(r => r.type === 'get_settings')?.requestId).length >= 2, 'actual HTML login and owner reads');
  check('HTML login and actual session-ticket Socket reached authenticated owners', browser.one(e => e.id === 'cpSignIn').hidden && tokenInput.value === '');
  check('settings page sent no asset or history command', !browser.requests.some(r => ['asset_change', 'request_historical'].includes(r.type)));
  check('owner must be explicitly chosen before Save', browser.byText('Save edited settings').disabled);
  browser.expire(15000);
  const confidence = 'confidence.minTradeConfidence';
  browser.select(primaryId); const startIdentity = browser.identity(); browser.edit(confidence, '0.52');
  const nextBadge = descendants(browser.row(confidence)).find(e => e.className === 'settings-effect').textContent;
  browser.select(otherId); browser.edit(confidence, '0.61'); browser.select(primaryId); browser.search(confidence);
  check('switching owners preserves distinct unsaved drafts', browser.input(confidence).value === '0.52');
  const first = browser.save(); await until(() => browser.status().includes('Bot confirmed'), 'ordinary save');
  const firstReply = browser.incoming.find(r => r.requestId === first.requestId);
  const disk = JSON.parse(fs.readFileSync('config/settings.json'));
  check('Save uses selected relay owner and selected revision/hash', first.ownerId === primaryId && first.expectedRevision === startIdentity.settings && first.expectedSettingsHash === startIdentity.settingsHash);
  check('relay sends Save only to selected bot', primaryReceived.some(r => r.requestId === first.requestId) && otherSaves === 0);
  check('real writer and returned UI value agree', firstReply.saved && firstReply.applied && firstReply.changed && ConfigLoader.get(confidence) === .52 && browser.input(confidence).value === '0.52');
  check('active-profile field saves to that profile rather than unrelated profiles', disk.launchProfiles[initial.config.mode.launchProfile].confidence.minTradeConfidence === .52 && disk.confidence.minTradeConfidence === JSON.parse(settingsBefore).confidence.minTradeConfidence);
  check('confirmed UI identity equals actual config receipt', JSON.stringify(browser.identity()) === JSON.stringify(ConfigLoader.getReceipt()));
  check('runtime application callback receives new snapshot once', applied.length === 1 && applied[0].requestId === first.requestId);
  result.cases.push({ name: 'ordinary selected-owner Save', requestKeys: Object.keys(first), requestedValue: .52, revisionBefore: startIdentity.settings, revisionAfter: firstReply.configuration.settings, callbackCount: applied.length, displayedMessage: browser.status().replaceAll(primaryId, 'owner-A'), badge: nextBadge });
  browser.select(otherId); browser.search(confidence); check('other owner draft survives selected-owner success', browser.input(confidence).value === '0.61'); browser.select(primaryId);

  browser.edit(confidence, '0.5200'); const noOp = browser.save(); await until(() => browser.incoming.some(r => r.requestId === noOp.requestId), 'idempotent save');
  const noOpReply = browser.incoming.find(r => r.requestId === noOp.requestId);
  check('same numeric value confirms without revision bump or second application', noOpReply.changed === false && noOpReply.configuration.settings === firstReply.configuration.settings && applied.length === 1 && browser.status().includes('Bot confirmed'));
  result.cases.push({ name: 'same numeric value, different typed representation', changed: noOpReply.changed, revision: noOpReply.configuration.settings, applications: applied.length });

  const provider = () => ({ ...ConfigLoader.get('strategies.EMASMACrossover'), ...ConfigLoader.get('strategyBehavior.emaCrossover') });
  const ema = new EMA(provider(), provider);
  const oldPeriod = ema.configReceipt.fastPeriod, newPeriod = oldPeriod + 1;
  const periodPath = 'strategies.EMASMACrossover.fastPeriod';
  browser.edit(periodPath, String(newPeriod));
  const periodRow = browser.row(periodPath);
  const badge = descendants(periodRow).find(e => e.className === 'settings-effect');
  const displayedTiming = { badge: badge.textContent, tooltip: badge.title, exactEffect: ConfigLoader.getSettingsView().fields[periodPath].effect };
  const mixed = browser.save(); await until(() => browser.incoming.some(r => r.requestId === mixed.requestId), 'mixed timing Save');
  const candles = Array.from({ length: 220 }, (_, i) => ({ o: 100 + i / 10, h: 101 + i / 10, l: 99 + i / 10, c: 100.5 + i / 10, v: 1000, t: 1800000000000 + i * 60000 }));
  ema.observe(candles.at(-1), candles);
  check('existing EMA consumer adopts saved period on its next observation', ema.configReceipt.fastPeriod === newPeriod && ema.pairs[0].fast === newPeriod && ema.diagCounters.updates === 1);
  check('mixed timing descriptor is rendered exclusively as New trades only', displayedTiming.badge === 'New trades only' && displayedTiming.exactEffect.includes('next_EMASMACrossover_observation'));
  browser.byText('Next evaluation').event('click');
  check('mixed timing field is excluded by Next evaluation filter', !descendants(browser.one(e => e.id === 'configurationSettings')).some(e => e.dataset.path === periodPath));
  browser.byText('All').event('click');
  result.cases.push({ name: 'mixed application timing', path: periodPath, oldPeriod, savedPeriod: newPeriod, nextObservationPeriod: ema.configReceipt.fastPeriod, ...displayedTiming, nextEvaluationFilterIncludesField: false, observationUsedNoEntry: true });

  browser.edit(confidence, '0.54');
  const externalIdentity = ConfigLoader.getReceipt();
  const external = manager.handleSettings({ type: 'save_settings', requestId: 'synthetic-other-customer-save', expectedRevision: externalIdentity.settings, expectedSettingsHash: externalIdentity.settingsHash, changes: { [confidence]: .56 } });
  check('contrasting customer write actually advances owner configuration', external.saved && external.changed);
  const stale = browser.save(); await until(() => browser.incoming.some(r => r.requestId === stale.requestId), 'stale Save refusal');
  const staleReply = browser.incoming.find(r => r.requestId === stale.requestId);
  check('stale identity rejected without overwriting current value', staleReply.reason === 'settings_revision_changed' && ConfigLoader.get(confidence) === .56);
  check('stale refusal preserves edit and demands review', browser.input(confidence).value === '0.54' && browser.byText('Save edited settings').disabled && browser.status().includes('Save not confirmed'));
  result.cases.push({ name: 'stale identity', rejection: staleReply.reason, currentValue: .56, preservedDraft: browser.input(confidence).value });
  await browser.refresh();
  check('refresh does not silently rebase a stale draft', browser.byText('Save edited settings').disabled && !browser.byText('Use refreshed configuration for these edits').hidden);
  browser.byText('Use refreshed configuration for these edits').event('click');
  const reviewed = browser.save(); await until(() => browser.incoming.some(r => r.requestId === reviewed.requestId), 'reviewed Save');
  check('explicitly reviewed fresh identity applies preserved edit', ConfigLoader.get(confidence) === .54 && browser.status().includes('Bot confirmed'));

  hold = true; browser.edit(confidence, '0.60'); const delayed = browser.save(); await until(() => held.some(raw => JSON.parse(raw).requestId === delayed.requestId), 'held actual receipt');
  const lateReply = JSON.parse(held.find(raw => JSON.parse(raw).requestId === delayed.requestId));
  other.send(JSON.stringify({ ...lateReply, ownerId: primaryId }));
  await until(() => browser.incoming.some(r => r.requestId === delayed.requestId && r.ownerId === otherId), 'wrong owner receipt routed under true identity');
  check('wrong owner cannot confirm selected Save even with claimed payload owner', browser.status().includes('Waiting') && browser.byText('Save edited settings').disabled);
  const countBeforeTimeout = browser.requests.filter(r => r.type === 'save_settings').length;
  browser.expire(15000);
  check('missing receipt gives unknown outcome with no automatic retry', browser.status().includes('outcome unknown') && browser.requests.filter(r => r.type === 'save_settings').length === countBeforeTimeout && ConfigLoader.get(confidence) === .60);
  browser.edit(confidence, '0.62'); hold = false; originalSend(JSON.stringify(lateReply));
  await until(() => browser.status().includes('earlier request'), 'late genuine receipt');
  check('late genuine receipt preserves newer edit and names earlier request', browser.input(confidence).value === '0.62' && browser.byText('Save edited settings').disabled);
  result.cases.push({ name: 'unknown then late receipt', diskValueBeforeReceipt: .60, wrongOwnerConfirmed: false, automaticRetries: browser.requests.filter(r => r.type === 'save_settings').length - countBeforeTimeout, newerDraft: browser.input(confidence).value, message: browser.status().replaceAll(primaryId, 'owner-A') });

  await browser.refresh();
  browser.select(otherId); browser.search(confidence);
  other.close(); await new Promise(resolve => other.once('close', resolve));
  const missing = browser.save(); await until(() => browser.incoming.some(r => r.requestId === missing.requestId), 'missing owner refusal');
  const missingReply = browser.incoming.find(r => r.requestId === missing.requestId);
  check('disconnected selected owner yields explicit ownerless refusal and keeps draft', missingReply.reason === 'settings_owner_unavailable' && missingReply.ownerId === undefined && browser.input(confidence).value === '0.61' && browser.status().includes('Save not confirmed'));
  result.cases.push({ name: 'selected bot disconnects', reason: missingReply.reason, draft: browser.input(confidence).value });

  const beforeReload = ConfigLoader.getReceipt();
  const originalEnv = process.env;
  process.env = { ...originalEnv, PROFILE: 'paper', KRAKEN_API_KEY: 'test-kraken-key', KRAKEN_API_SECRET: 'test-kraken-secret', ALPACA_API_KEY: 'test-alpaca-key', ALPACA_API_SECRET: 'test-alpaca-secret', WEBSOCKET_AUTH_TOKEN: token };
  try { ConfigLoader.load({ role: 'bot', loadDotenv: false, force: true, silent: true }); }
  finally { process.env = originalEnv; }
  const afterReload = ConfigLoader.getReceipt();
  check('saved values survive real ConfigLoader reload', ConfigLoader.get(confidence) === .60 && ConfigLoader.get(periodPath) === newPeriod);
  check('reload retains settings revision and canonical hash', beforeReload.settings === afterReload.settings && beforeReload.settingsHash === afterReload.settingsHash);
  check('reload with unchanged bootstrap provenance retains full fingerprint', beforeReload.fingerprint === afterReload.fingerprint);
  result.cases.push({ name: 'reload', settingsRevisionEqual: beforeReload.settings === afterReload.settings, settingsHashEqual: beforeReload.settingsHash === afterReload.settingsHash, fingerprintEqual: beforeReload.fingerprint === afterReload.fingerprint, confidence: ConfigLoader.get(confidence), fastPeriod: ConfigLoader.get(periodPath) });
  check('no UI initialization or dispatch error', !browser.logs.some(s => /Module init failed|Parse error/.test(s)), browser.logs.filter(s => /failed|error/i.test(s)));
  result.loadedSourceHashes = Object.fromEntries(Object.keys(require.cache).filter(f => f.startsWith(root + '/') && !f.includes('/node_modules/') && !f.includes('/inbox/')).sort().map(f => [f.slice(root.length + 1), sha(fs.readFileSync(f))]));
  result.outcome = 'ONE_REPRODUCED_DISPLAY_TIMING_DISCREPANCY; selected-owner/value/receipt contrasts held';
  console.log('REVIEW_RESULT ' + JSON.stringify(result));
}
main().then(() => { for (const ws of browser?.sockets || []) ws.terminate(); ctx.dashboardWs?.terminate(); other?.terminate(); server?.kill(); process.exit(0); }, error => { console.error('REVIEW_FAILURE', error.stack); console.error('PARTIAL_REVIEW', JSON.stringify(result)); console.error('ISOLATED_SERVER_TAIL', serverLog.slice(-4000)); for (const ws of browser?.sockets || []) ws.terminate(); ctx.dashboardWs?.terminate(); other?.terminate(); server?.kill(); process.exit(1); });
