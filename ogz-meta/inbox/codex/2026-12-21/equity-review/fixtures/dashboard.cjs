'use strict';
const pin = require('./restore-source.cjs');
const path = require('path');
const assert = require('assert/strict');
const root = process.cwd();
process.env.PROFILE = 'paper';
for (const name of ['WEBSOCKET_AUTH_TOKEN','ALPACA_API_KEY','ALPACA_API_SECRET','KRAKEN_API_KEY','KRAKEN_API_SECRET']) {
  process.env[name] = 'independent-equity-review-synthetic-not-a-credential';
}
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
const loaded = ConfigLoader.load({ loadDotenv: false, silent: true });
const { StateManager, getInstance } = require(path.join(root, 'core/StateManager'));
const state = getInstance();
const OrderExecutor = require(path.join(root, 'core/OrderExecutor'));
const OrderRouter = require(path.join(root, 'core/OrderRouter'));
const AlpacaAdapter = require(path.join(root, 'brokers/AlpacaAdapter'));
const { subscribeTrace } = require(path.join(root, 'core/TraceSpine'));
const records = [], traces = [];
subscribeTrace(event => traces.push(event));
const realNow = Date.now;
let now = Date.parse('2026-12-18T15:05:00Z');
Date.now = () => now;
let sequence = 0;
const contract = require(path.join(root, 'core/ExitContractManager')).getInstance()
  .createExitContract('TimeSeriesMomentum', { confidence: 0.8 }, { volatility: 1, timeframe: '1m' });
const scope = symbol => ({ symbol, brokerId: 'alpaca', accountId: 'independent-review-account',
  accountIdSource: 'broker', assetClass: 'stocks', executionMode: 'paper', timeframe: '1m' });
const emit = (name, data) => {
  const record = { name, variant: pin.variant, ...data }; records.push(record);
  console.log('CASE ' + JSON.stringify(record));
};
function reset(balance = 20000) {
  now += 3600000;
  state.dashboardWs = null;
  state.initializeFreshState(balance, { source: 'independent_equity_review' });
}
async function open(direction, symbol = 'AAPL', size = 100, price = 100) {
  const orderId = `equity-review-${++sequence}`;
  const quantity = size / price;
  const result = await state.openPosition(size, price, { ...scope(symbol), orderId,
    action: direction === 'long' ? 'BUY' : 'SELL_SHORT', direction,
    entryStrategy: 'TimeSeriesMomentum', exitContract: contract,
    entryOrderQuantity: quantity, remainingOrderQuantity: quantity,
    entryOrderQuantityUnit: 'shares', remainingOrderQuantityUnit: 'shares',
    quantityUnit: 'shares', entryTime: now, timestamp: now });
  assert.equal(result.success, true, JSON.stringify(result));
  return state.get('activeTrades').get(orderId);
}
function snapshot(callerPrice = 50000) {
  const equity = state.getEquity(callerPrice);
  const available = state.getAvailableCapital(callerPrice);
  const frames = [];
  state.dashboardWs = { readyState: 1, send: text => frames.push(JSON.parse(text)) };
  state.broadcastToDashboard({}, { source: 'independent_equity_review' });
  state.dashboardWs = null;
  return { equity, available, integrity: structuredClone(state.get('equityIntegrity')),
    pricing: state._getDashboardPricingStatus(), positions: state._buildScopedDashboardPositions(),
    frame: frames.at(-1), realizedPnL: state.get('realizedPnL'), balance: state.get('balance') };
}
function driver() {
  const adapter = new AlpacaAdapter({ apiKey: 'synthetic', apiSecret: 'synthetic', mode: 'paper', accountId: 'independent-review-account' });
  const router = new OrderRouter(); router.registerBroker(adapter, ['AAPL','MSFT','TSLA']);
  const plans = [];
  const ex = new OrderExecutor({ config: { ...loaded.config, ...scope('MSFT') },
    executionMode: 'paper', paperTrading: true, backtestMode: false, backtestFast: true,
    orderRouter: router, performanceAnalyzer: { processTrade() {} }, logTrade() {} });
  const original = ex._buildEntryPlan.bind(ex);
  ex._buildEntryPlan = args => {
    const plan = original(args);
    plans.push({ equity: args.currentEquity, available: args.currentBalance,
      positionSize: args.positionSize, plan: structuredClone(plan) });
    return plan;
  };
  return { ex, plans };
}
async function submit(d, direction, symbol = 'MSFT', price = 10) {
  now += 1000;
  state.updateLastPrice(symbol, price, now);
  const rows = Array.from({ length: 40 }, (_, i) => ({ ...scope(symbol),
    t: now - (40 - i) * 60000, etime: now - (39 - i) * 60000,
    o: price, h: price + 0.1, l: price - 0.1, c: price, v: 1000 }));
  const winner = { winnerStrategy: 'TimeSeriesMomentum', direction: direction === 'long' ? 'buy' : 'sell',
    confidence: 80, sizingMultiplier: 1, exitContract: contract };
  const decision = { action: direction === 'long' ? 'BUY' : 'SELL_SHORT', confidence: 80 };
  return d.ex.executeTrade(decision, { totalConfidence: 80 }, price,
    { atr: 0.1, volatility: 1 }, [], null, winner, symbol, '1m',
    { priceHistory: rows, marketData: rows.at(-1), executionEventTimeMs: now,
      executionPriceEvidence: state.getLastPriceObservation(symbol) });
}
// Minimal in-memory DOM. Production panel code is unchanged; this records
// generated text/markup and handler state, not browser layout or WebSocket delivery.
const fs = require('fs'), vm = require('vm');
function panelHarness() {
  class Element {
    constructor(tag = 'div') {
      this.tagName = tag.toUpperCase(); this.children = []; this.attributes = {};
      this.dataset = {}; this.style = { setProperty() {} }; this.className = '';
      this.classList = {
        add: (...xs) => { this.className = [...new Set([...this.className.split(/\s+/), ...xs])].filter(Boolean).join(' '); },
        remove: (...xs) => { this.className = this.className.split(/\s+/).filter(x => !xs.includes(x)).join(' '); },
        contains: x => this.className.split(/\s+/).includes(x),
        toggle: (x, yes) => { const use = yes === undefined ? !this.classList.contains(x) : yes;
          use ? this.classList.add(x) : this.classList.remove(x); return use; },
      };
    }
    appendChild(child) { this.children.push(child); child.parentNode = this; return child; }
    remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(x => x !== this); }
    addEventListener() {}
    removeEventListener() {}
    setAttribute(k, v) { this.attributes[k] = String(v); if (k === 'id') this.id = String(v);
      if (k === 'class') this.className = String(v); if (k === 'value') this.value = String(v);
      if (k.startsWith('data-')) this.dataset[k.slice(5)] = String(v); }
    getAttribute(k) { return this.attributes[k] ?? null; }
    matches(q) { if (q[0] === '#') return this.id === q.slice(1);
      if (q[0] === '.') return this.classList.contains(q.slice(1));
      const attr = q.match(/^\[([^=]+)="([^"]+)"\]$/);
      return attr ? this.getAttribute(attr[1]) === attr[2] : this.tagName.toLowerCase() === q.toLowerCase(); }
    querySelectorAll(q) { return this.children.flatMap(c => c instanceof Element ? [...(c.matches(q) ? [c] : []), ...c.querySelectorAll(q)] : []); }
    querySelector(q) { return this.querySelectorAll(q)[0] || null; }
    closest(q) { return this.matches(q) ? this : this.parentNode?.closest(q) || null; }
    set textContent(v) { this.children = []; this._text = String(v); }
    get textContent() { return (this._text || '') + this.children.map(x => typeof x === 'string' ? x : x.textContent).join(''); }
    set innerHTML(html) {
      this.children = []; this._text = ''; this._html = String(html);
      const stack = [this];
      for (const token of this._html.match(/<[^>]*>|[^<]+/g) || []) {
        if (token.startsWith('</')) { if (stack.length > 1) stack.pop(); continue; }
        if (!token.startsWith('<')) { stack.at(-1).children.push(token); continue; }
        const tag = token.match(/^<([\w-]+)/)?.[1]; if (!tag) continue;
        const node = new Element(tag);
        for (const attr of token.matchAll(/([\w:-]+)="([^"]*)"/g)) node.setAttribute(attr[1], attr[2]);
        stack.at(-1).appendChild(node);
        if (!['input','br','img','hr','meta','link'].includes(tag) && !token.endsWith('/>')) stack.push(node);
      }
    }
    get innerHTML() { return this._html || ''; }
  }
  const body = new Element('body'), head = new Element('head');
  const document = { body, head, createElement: tag => new Element(tag),
    getElementById: id => body.querySelector('#' + id) || head.querySelector('#' + id),
    querySelector: q => body.querySelector(q) || head.querySelector(q), addEventListener() {} };
  for (const id of ['dashHeader','openPositions','riskGauge','sizePreview','botStatusRow']) {
    const node = new Element(); node.id = id; body.appendChild(node);
  }
  const modules = {}, handlers = new Map(), busHandlers = new Map(), intervals = [], storage = new Map();
  const OGZ = { register: (n, v) => { modules[n] = v; },
    get: n => n === 'Socket' ? { registerHandler: (event, f) => {
      if (!handlers.has(event)) handlers.set(event, []); handlers.get(event).push(f);
    }} : modules[n],
    bus: { on: (n,f) => { if (!busHandlers.has(n)) busHandlers.set(n,[]); busHandlers.get(n).push(f); },
      emit: (n,v) => (busHandlers.get(n)||[]).forEach(f=>f(v)), off() {} } };
  const context = { window: { OGZ, addEventListener() {} }, document, console, Date,
    localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k,v) => storage.set(k,String(v)), removeItem:k=>storage.delete(k) },
    setTimeout: () => 1, clearTimeout() {}, setInterval: f => { intervals.push(f); return intervals.length; }, clearInterval() {} };
  vm.createContext(context);
  for (const file of ['header-strip','risk-gauge','size-preview','open-positions']) {
    vm.runInContext(fs.readFileSync(path.join(root,'public/js/panels',file+'.js'),'utf8'), context, { filename:file+'.js' });
  }
  for (const module of Object.values(modules)) module.init();
  assert.equal(modules.OpenPositions._compute().mounted, true);
  assert.equal(modules.HeaderStrip._compute().mounted, true);
  function capture() {
    const positions = modules.OpenPositions.getPositions();
    const rows = positions.map(p => ({ symbol:p.symbol, side:p.side, mark:p.current,
      currentText:document.getElementById(`opCurrent-${p.symbol}-${p.broker}-${p.openedAt}`)?.textContent,
      pnlText:document.getElementById(`opPnlDol-${p.symbol}-${p.broker}-${p.openedAt}`)?.textContent }));
    return { header:modules.HeaderStrip._compute(),risk:modules.RiskGauge._compute(),size:modules.SizePreview._compute(),
      positions, rows, aggregateText:document.getElementById('opAggregatePnl')?.textContent,
      heroText:document.getElementById('hsHeroPriceMain')?.textContent,
      riskText:document.getElementById('riskGauge').querySelector('.rg-pct-sub')?.textContent,
      sizeMarkup:document.getElementById('sizePreview').innerHTML };
  }
  return { send: packet => (handlers.get(packet.type)||[]).forEach(f=>f(packet)), capture,
    tick: () => intervals.forEach(f=>f()), handlers:[...handlers].map(([k,v])=>[k,v.length]) };
}
function candlePacket(symbol = 'TSLA', price = 10) {
  const CandleProcessor = require(path.join(root,'core/CandleProcessor'));
  const { CandleStore } = require(path.join(root,'core/CandleStore'));
  const IndicatorEngine = require(path.join(root,'core/indicators/IndicatorEngine'));
  const store = new CandleStore(loaded.config.internals.candleStore);
  const engine = new IndicatorEngine({ ...loaded.config.indicators.engine,
    ...loaded.config.internals.indicators.engine, symbol,tf:'1m' });
  const frame = { symbol,timeframe:'1m',indicatorEngine:engine,
    get priceHistory() { return store.getCandles(symbol,'1m') || []; } };
  const frames = [], ingested = [];
  const ctx = { config:{...loaded.config,...scope(symbol)},tradingPair:symbol,candleTimeframe:'1m',
    _candleStore:store, priceHistory:[], indicatorEngine:null, candleSaveCounter:0,
    strategyOrchestrator:{ingestMarketCandle:(...args)=>ingested.push(args)},
    getSymbolTimeframeContext:()=>frame, saveCandleHistory(){}, broadcastEdgeAnalytics(){},
    dashboardWsConnected:true,dashboardWs:{readyState:1,send:text=>frames.push(JSON.parse(text))} };
  const processor = new CandleProcessor(ctx);
  const result = processor.handleMarketData({...scope(symbol),priceTimestamp:now,candleClosed:true,
    sourceEventTime:now,sourceEventKind:'broker_native',
    data:{...scope(symbol),t:now-60000,etime:now,o:price,h:price+.1,l:price-.1,c:price,v:1000}});
  const packet = frames.find(x=>x.type==='price');
  assert(packet, 'actual CandleProcessor did not emit price: '+JSON.stringify(frames));
  return { price:packet, result, ingestedCount:ingested.length };
}
async function main() {
  for (const direction of ['long','short']) {
    reset(); await open(direction); state.updateLastPrice('AAPL',101,now);
    const ui = panelHarness();
    const known = snapshot(); ui.send(known.frame);
    const knownCandle = candlePacket(); ui.send(knownCandle.price);
    emit(`panel-known-${direction}`, { backend:known, candle:knownCandle,ui:ui.capture(),handlers:ui.handlers });
    await open(direction,'MSFT',100,50);
    const unknown = snapshot(), unknownCandle = candlePacket();
    ui.send(unknownCandle.price);
    emit(`panel-unknown-price-only-${direction}`, { backend:unknown,candle:unknownCandle,ui:ui.capture() });
    ui.send(unknown.frame);
    emit(`panel-unknown-state-${direction}`, { backend:unknown,ui:ui.capture() });
    ui.tick(); emit(`panel-unknown-timer-${direction}`, { ui:ui.capture() });
    state.updateLastPrice('MSFT',49,now);
    const ownCandle = candlePacket('MSFT',49); ui.send(ownCandle.price);
    emit(`panel-own-tick-before-state-${direction}`,{candle:ownCandle,ui:ui.capture()});
    const restored = snapshot(); ui.send(restored.frame); ui.send(candlePacket().price);
    emit(`panel-restored-${direction}`, { backend:restored,ui:ui.capture() });
  }
  for (const wanted of [0,-100]) {
    reset(1000); await open('short');
    state.updateLastPrice('AAPL',100+1000+state.get('realizedPnL')-wanted,now);
    const ui=panelHarness(), backend=snapshot(); ui.send(backend.frame); ui.send(candlePacket().price);
    emit(`panel-finite-equity-${wanted}`,{backend,ui:ui.capture()});
  }
  console.log('REVIEW_RESULT '+JSON.stringify({variant:pin.variant,records,traces}));
}
main().then(()=>{Date.now=realNow;process.exit(0);},error=>{console.error(error.stack||error);Date.now=realNow;process.exit(1);});
