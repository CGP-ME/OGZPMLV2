'use strict';
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), assert = require('assert/strict');
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const read = name => fs.readFileSync(path.join(__dirname, name));
const pin = JSON.parse(read('source-pin.json'));
assert.equal(sha(read('source.json')), pin.sourceBundleSha256);
assert.equal(sha(read('native-frames.json')), pin.nativeFramesSha256);
const sources = JSON.parse(read('source.json')), frames = JSON.parse(read('native-frames.json')).frames;
for (const [relative, text] of Object.entries(sources)) assert.equal(sha(text), pin.baseHashes[relative]);
const candidate = fs.readFileSync(path.join(process.cwd(), pin.candidatePath), 'utf8');
assert.equal(sha(candidate), pin.candidateSha256);
const variant = process.argv[2]; assert.ok(['base', 'candidate'].includes(variant));
const panelSource = variant === 'candidate' ? candidate : sources['public/js/panels/size-preview.js'];
const clone = value => JSON.parse(JSON.stringify(value));

// Minimal DOM models nodes, DOMStringMap, details.open, queries and assigned
// scrollTop. It deliberately does not model browser geometry, anchoring or focus.
let nodeId = 0;
class Element {
  constructor(tag) {
    this.tagName = tag.toUpperCase(); this.nodeId = ++nodeId; this.children = []; this.className = ''; this.id = ''; this._text = ''; this.open = false; this._scrollTop = 0; this.scrollWrites = [];
    this.dataset = new Proxy({}, {set: (target, key, value) => { target[key] = String(value); return true; }});
  }
  set textContent(value) { this.children = []; this._text = String(value); }
  get textContent() { return this._text + this.children.map(node => node.textContent).join(''); }
  append(...nodes) { for (const node of nodes) { node.parentNode = this; this.children.push(node); } }
  appendChild(node) { this.append(node); return node; }
  replaceChildren(...nodes) { for (const node of this.children) node.parentNode = null; this.children = []; this._text = ''; this.append(...nodes); }
  removeChild(node) { this.children = this.children.filter(child => child !== node); node.parentNode = null; }
  querySelectorAll(selector) { return all(this).slice(1).filter(node => selector.startsWith('.') ? node.className.split(' ').includes(selector.slice(1)) : node.tagName === selector.toUpperCase()); }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  set scrollTop(value) { this._scrollTop = Number(value); this.scrollWrites.push(this._scrollTop); }
  get scrollTop() { return this._scrollTop; }
}
function all(node) { return [node, ...node.children.flatMap(all)]; }
function makePage() {
  const head = new Element('head'), body = new Element('body'), mount = new Element('div');
  mount.id = 'sizePreview'; body.append(mount);
  const document = {head, body, createElement: tag => new Element(tag), getElementById: id => [...all(head), ...all(body)].find(node => node.id === id) || null};
  const modules = new Map(), logs = [], sockets = [], timers = new Map(); let nextTimer = 0;
  const OGZ = {state: {tier: 'synthetic-review'}, register: (name, value) => modules.set(name, value), get: name => modules.get(name)};
  class Transport {
    constructor(url) { this.url = url; this.readyState = 0; this.sent = []; sockets.push(this); }
    send(text) { this.sent.push(JSON.parse(text)); }
    open() { this.readyState = 1; this.onopen(); }
    deliver(message) { this.onmessage({data: JSON.stringify(message)}); }
    close() { this.readyState = 3; this.onclose({code: 1006, reason: 'synthetic disconnect'}); }
  }
  const window = {OGZ, location: {protocol: 'https:', host: 'synthetic.invalid', hash: ''}, localStorage: {getItem: () => '__PLACEHOLDER_REVIEW_TOKEN_ONLY__', removeItem() {}}};
  const context = vm.createContext({window, document, WebSocket: Transport, Date, URLSearchParams,
    console: Object.fromEntries(['log', 'warn', 'error'].map(level => [level, (...args) => logs.push({level, text: args.map(String).join(' ')})])),
    setTimeout: (callback, delay) => { timers.set(++nextTimer, {callback, delay}); return nextTimer; }, clearTimeout: id => timers.delete(id),
    setInterval: (callback, delay) => { timers.set(++nextTimer, {callback, delay}); return nextTimer; }, clearInterval: id => timers.delete(id)});
  vm.runInContext(sources['public/js/websocket.js'], context, {filename: 'public/js/websocket.js'});
  vm.runInContext(panelSource, context, {filename: 'public/js/panels/size-preview.js'});
  const panel = modules.get('SizePreview'), socket = modules.get('Socket'); panel.init(); panel.init();
  function connect() { socket.connect(); sockets.at(-1).open(); sockets.at(-1).deliver({type: 'auth_success'}); assert.equal(socket.isConnected(), true); }
  function rows() { return mount.querySelectorAll('.sp-position'); }
  function detail(tradeId) { return rows().find(row => row.dataset.tradeId === String(tradeId))?.querySelector('details') || null; }
  function capture(name) {
    assert.deepEqual(logs.filter(entry => entry.level === 'error'), []);
    return {name, ownerId: mount.dataset.ownerId || null, text: mount.textContent, scrollTop: mount.scrollTop, lastScrollWrite: mount.scrollWrites.at(-1) ?? null,
      positions: rows().map(row => ({tradeId: row.dataset.tradeId, nodeId: row.nodeId, detailsPresent: !!row.querySelector('details'), open: row.querySelector('details')?.open ?? null,
        cells: Object.fromEntries(row.querySelectorAll('.sp-cell').map(cell => [cell.children[0].textContent, cell.children[1].textContent]))}))};
  }
  return {connect, rows, detail, capture, mount, logs, socket, sockets, deliver: data => sockets.at(-1).deliver(data)};
}

const result = {variant, sources: {'public/js/panels/size-preview.js': sha(panelSource), 'public/js/websocket.js': sha(sources['public/js/websocket.js'])}, views: [], checks: []};
let timestamp = frames.two_positions.timestamp;
function message(frame = frames.two_positions, ownerId = 'synthetic-bot-a') {
  const output = clone(frame); output.ownerId = ownerId; output.timestamp = timestamp += 30000;
  output.state.positions = output.state.positions.map(position => ({...position, ownerId}));
  output.positions = clone(output.state.positions); return output;
}
function capture(page, name) { const view = page.capture(name); result.views.push(view); return view; }
function check(name, passed) { assert.equal(passed, true, name); result.checks.push(name); }
function opens(page) { return Object.fromEntries(page.capture('temporary').positions.map(position => [position.tradeId, position.open])); }
try {
  const page = makePage(), longId = frames.two_positions.state.positions[0].tradeId, shortId = frames.two_positions.state.positions[1].tradeId;
  capture(page, 'before_connection'); page.connect(); page.deliver(message());
  capture(page, 'initial_snapshot'); check('initial details closed', !page.detail(longId).open && !page.detail(shortId).open);
  page.detail(longId).open = true; page.mount.scrollTop = 180;
  const openedNodeId = page.rows()[0].nodeId;
  page.deliver(message());
  const refreshed = capture(page, 'same_owner_fresh_snapshot');
  result.baselineFailure = {openBefore: true, openAfter: page.detail(longId).open, sameRowNode: page.rows()[0].nodeId === openedNodeId};
  check('expected base failure versus candidate retention', page.detail(longId).open === (variant === 'candidate'));
  check('closed sibling stays closed', page.detail(shortId).open === false);
  if (variant === 'candidate') check('panel scrollTop reassigned to saved value', refreshed.lastScrollWrite === 180);
  for (let i = 0; i < 4; i++) page.deliver(message());
  capture(page, 'four_more_recurring_snapshots');
  check('candidate survives repeated updates', page.detail(longId).open === (variant === 'candidate'));

  page.detail(longId).open = false; page.detail(shortId).open = true;
  page.deliver(message()); capture(page, 'customer_closes_long_opens_short');
  check('customer closed state retained', page.detail(longId).open === false);
  check('customer newly opened sibling retained', page.detail(shortId).open === (variant === 'candidate'));
  page.detail(shortId).open = true;
  const reordered = message(); reordered.state.positions.reverse();
  page.deliver(reordered); capture(page, 'reordered_positions');
  check('expansion follows trade identity rather than position index', page.detail(shortId).open === (variant === 'candidate') && page.detail(longId).open === false);
  const allReceipts = frames.two_positions.state.positions;
  check('both saved receipt amounts still map to correct rows', page.capture('amounts').positions.every(position => position.cells['Executed entry'] === '$' + allReceipts.find(saved => saved.tradeId === position.tradeId).entrySizing.finalSizeUsd.toFixed(2)));

  const changedData = message(); changedData.state.positions[0].entrySizing.formula = 'SYNTHETIC FRESH RECEIPT TEXT';
  page.deliver(changedData); capture(page, 'fresh_text_while_open');
  check('fresh receipt text is rendered', page.mount.textContent.includes('SYNTHETIC FRESH RECEIPT TEXT'));
  check('fresh snapshot timestamp is rendered', page.mount.textContent.includes(new Date(changedData.timestamp).toISOString()));
  const removed = message(); removed.state.positions = removed.state.positions.filter(position => position.tradeId !== shortId);
  page.deliver(removed); capture(page, 'open_trade_removed');
  check('removed trade leaves no detail or row', page.detail(shortId) === null && page.rows().length === 1);
  page.deliver(message()); capture(page, 'removed_id_reintroduced');
  check('removed trade expansion is not retained offscreen', page.detail(shortId).open === false);

  page.detail(longId).open = true; page.mount.scrollTop = 220;
  page.deliver(message(frames.two_positions, 'synthetic-bot-b'));
  capture(page, 'different_owner_same_trade_ids');
  check('owner replacement resets all expansions', Object.values(opens(page)).every(open => open === false));
  check('old owner absent from visible text', !page.mount.textContent.includes('synthetic-bot-a') && page.mount.textContent.includes('synthetic-bot-b'));
  if (variant === 'candidate') check('new owner starts with panel scrollTop zero', page.mount.scrollTop === 0);
  page.detail(longId).open = true;
  page.deliver(message(frames.initial_empty, 'synthetic-bot-b')); capture(page, 'empty_position_snapshot');
  check('empty snapshot has no stale rows', page.rows().length === 0 && page.mount.textContent.includes('No open positions'));
  page.deliver(message(frames.two_positions, 'synthetic-bot-b'));
  capture(page, 'repopulate_after_empty'); check('empty interval clears expansion memory', Object.values(opens(page)).every(open => open === false));

  page.detail(longId).open = true;
  page.deliver(message(frames.two_positions, '')); capture(page, 'missing_owner');
  check('missing owner clears receipt display', page.rows().length === 0 && page.mount.textContent.includes('Bot owner unavailable'));
  page.deliver(message(frames.two_positions, 'synthetic-bot-b'));
  capture(page, 'owner_restored'); check('unattributed interval clears expansions', Object.values(opens(page)).every(open => open === false));
  page.detail(longId).open = true;
  page.deliver({type: 'state_update', ownerId: 'synthetic-bot-b', timestamp: timestamp += 30000, state: {}});
  capture(page, 'positions_unavailable'); check('unavailable positions clear details', page.rows().length === 0 && page.mount.textContent.includes('Position snapshot unavailable'));
  page.deliver(message(frames.two_positions, 'synthetic-bot-b'));
  capture(page, 'positions_available_again'); check('unavailable interval does not restore stale expansion', Object.values(opens(page)).every(open => open === false));

  page.detail(longId).open = true;
  const unavailableReceipt = message(frames.two_positions, 'synthetic-bot-b'); unavailableReceipt.state.positions[0].entrySizing = null;
  page.deliver(unavailableReceipt); capture(page, 'receipt_unavailable');
  check('missing receipt shows no old details', page.detail(longId) === null && page.mount.textContent.includes('Sizing receipt unavailable'));
  page.deliver(message(frames.legacy_receipt_absent, 'synthetic-bot-b'));
  capture(page, 'receipt_restored_and_legacy_without_receipt');
  check('restored receipt starts closed', page.detail(longId).open === false);
  check('legacy row remains unavailable', page.detail('legacy-without-sizing') === null && page.rows().length === 3);

  page.detail(longId).open = true;
  page.sockets.at(-1).close(); capture(page, 'actual_socket_disconnect');
  check('actual Socket disconnect clears rows', page.rows().length === 0 && page.mount.textContent.includes('Disconnected'));
  page.connect(); capture(page, 'reconnect_without_snapshot'); check('reconnect does not invent cached details', page.rows().length === 0);
  page.deliver(message(frames.two_positions, 'synthetic-bot-b'));
  capture(page, 'reconnected_snapshot'); check('disconnection clears expansion state', Object.values(opens(page)).every(open => open === false));
  const freshPage = makePage(); freshPage.connect(); freshPage.deliver(message(frames.two_positions, 'synthetic-bot-b'));
  capture(freshPage, 'fresh_page_first_snapshot'); check('fresh page starts closed', Object.values(opens(freshPage)).every(open => open === false));
  result.logs = [...page.logs, ...freshPage.logs];
  result.summary = {checks: result.checks.length, views: result.views.length, noErrors: true, completePanelAndSocketModulesExecuted: true, fullBotRerun: false, browserGeometryFocusAndAnchoring: false};
} catch (error) { result.error = error.stack; }
process.stdout.write('REVIEW_RESULT ' + JSON.stringify(result) + '\n', () => process.exit(result.error ? 1 : 0));
