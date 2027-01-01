'use strict';
const fs=require('node:fs'),vm=require('node:vm');
const browserErrors=[];const clone=value=>JSON.parse(JSON.stringify(value));
// Minimal DOM and transport host for unmodified public scripts. No renderer,
// normalization, pattern handler, or socket-dispatch function is reimplemented.
// This checks actual generated markup/state, not browser layout or network auth.
function makePublicConsumer(legacy = false) {
  const nodes = new Map(), sockets = [], timers = [];
  class Element {
    constructor(tag = 'div', id = '') {
      this.tagName = tag.toUpperCase(); this.id = id; this.children = []; this.dataset = {}; this.style = {}; this.className = ''; this._html = ''; this._text = '';
      const classes = new Set();
      this.classList = { add(...v) { v.forEach(x => classes.add(x)); }, remove(...v) { v.forEach(x => classes.delete(x)); }, contains(v) { return classes.has(v); }, toggle(v, on) { const yes = on === undefined ? !classes.has(v) : on; if (yes) classes.add(v); else classes.delete(v); }, values: () => [...classes] };
      if (id) nodes.set(id, this);
    }
    appendChild(child) { this.children.push(child); child.parentNode = this; if (child.id) nodes.set(child.id, child); return child; }
    replaceChildren(...children) { this.children = []; this._html = ''; this._text = ''; children.forEach(c => this.appendChild(c)); }
    remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(x => x !== this); nodes.delete(this.id); }
    set innerHTML(value) { this._html = String(value); this._text = ''; this.children = []; }
    get innerHTML() { return this._html || this.children.map(c => c.outerHTML).join('') || this._text; }
    set textContent(value) { this._text = String(value); this._html = ''; this.children = []; }
    get textContent() { return this._text || this._html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() || this.children.map(c => c.textContent).join(' '); }
    get outerHTML() { return `<${this.tagName.toLowerCase()}${this.id ? ` id="${this.id}"` : ''}>${this.innerHTML}</${this.tagName.toLowerCase()}>`; }
    setAttribute(key, value) { this[key] = String(value); }
    removeAttribute(key) { delete this[key]; }
    addEventListener() {}
    querySelector(selector) { return selector.startsWith('#') ? nodes.get(selector.slice(1)) || null : null; }
    querySelectorAll() { return []; }
    get offsetWidth() { return 100; }
  }
  for (const id of ['patternCard', 'liveReadouts', 'cp-assetSelector', 'cp-timeframeSelector']) new Element('div', id);
  nodes.get('cp-assetSelector').value = 'BTC-USD'; nodes.get('cp-timeframeSelector').value = '15m';
  if (legacy) for (const id of ['currentPatternName', 'patternDescription', 'patternCore', 'patternML', 'confidence']) new Element('div', id);
  const document = { getElementById: id => nodes.get(id) || null, createElement: tag => new Element(tag), head: new Element('head'), body: new Element('body'), title: 'Isolated review', addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; } };
  class OfflineSocket {
    constructor(url) { this.url = url; this.readyState = 1; sockets.push(this); }
    send(text) { this.sent = (this.sent || []).concat(text); }
    close(code, reason) { this.readyState = 3; this.onclose?.({ code, reason }); }
  }
  const handlers = new Map();
  const context = { document, URLSearchParams, URL, Date, Math, Number, String, Object, Array, Map, Set, JSON,
    WebSocket: OfflineSocket, console: { log() {}, warn() {}, error(...args) { browserErrors.push(args.map(String).join(' ')); } },
    setTimeout(fn, ms) { timers.push({ fn, ms, kind: 'timeout' }); return timers.length; }, clearTimeout() {},
    setInterval(fn, ms) { timers.push({ fn, ms, kind: 'interval' }); return timers.length; }, clearInterval() {},
    requestAnimationFrame(fn) { fn(); }, fetch: async () => ({ ok: false }),
    location: { protocol: 'https:', host: 'isolated.invalid', pathname: '/', search: '', hash: '#dashboardToken=fictional-browser-token' },
    history: { replaceState() { context.location.hash = ''; } }, localStorage: { removeItem() {} },
    addEventListener() {}, removeEventListener() {} };
  context.window = context;
  vm.createContext(context);
  const evaluate = file => vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
  evaluate('public/js/core.js');
  context.OGZ.bus = { on(type, fn) { if (!handlers.has(type)) handlers.set(type, []); handlers.get(type).push(fn); }, off() {}, emit(type, data) { for (const fn of handlers.get(type) || []) fn(data); } };
  evaluate('public/js/websocket.js');
  evaluate('public/js/panels/pattern-card.js');
  evaluate('public/js/panels/live-readouts.js');
  const card = context.OGZ.get('PatternCard'), readouts = context.OGZ.get('LiveReadouts'), socket = context.OGZ.get('Socket');
  card.init(); readouts.init(); context.OGZ.bindGlobalHandlers(); socket.connect();
  if (sockets.length !== 1) throw new Error('Offline browser socket was not initialized');
  return { context, card, readouts, nodes, socket,
    feed(frame) { sockets.at(-1).onmessage({ data: JSON.stringify(frame) }); },
    disconnect() { sockets.at(-1).close(1000, 'isolated review transport disconnect'); },
    state() { return clone({ card: card._compute(), readouts: readouts._compute(), markup: nodes.get('patternCard').innerHTML, text: nodes.get('patternCard').textContent, classes: nodes.get('patternCard').classList.values(), legacy: legacy ? { name: nodes.get('currentPatternName').textContent, description: nodes.get('patternDescription').textContent, confidence: nodes.get('confidence').textContent, title: nodes.get('confidence').title } : null }); }
  };
}
module.exports={makePublicConsumer,browserErrors};
