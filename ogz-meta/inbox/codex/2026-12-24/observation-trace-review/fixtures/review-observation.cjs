'use strict';
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const fs = require('fs');
const vm = require('vm');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const acorn = require('acorn');
const { emitTrace, createTraceId } = require(process.cwd() + '/core/TraceSpine');
const { normalizeOhlc, toTimestampMs } = require(process.cwd() + '/foundation/ohlc-normalize');
const { confirmedClosedCandleAtBoundary } = require(process.cwd() + '/core/ReplayClosedCandleBoundary');
const prefix = 'ogz-meta/inbox/codex/2026-12-24/observation-trace-review/';
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
const sources = {};
const read = path => sources[path] || (sources[path] = fs.readFileSync(path, 'utf8'));
const extractions = [];
function nodes(source) {
  const out = [];
  function walk(value) {
    if (!value || typeof value !== 'object') return;
    if (value.type) out.push(value);
    for (const key of Object.keys(value)) {
      if (key === 'loc') continue;
      if (Array.isArray(value[key])) value[key].forEach(walk);
      else if (value[key] && typeof value[key] === 'object') walk(value[key]);
    }
  }
  walk(acorn.parse(source, { ecmaVersion: 'latest', sourceType: 'script', locations: true }));
  return out;
}
const runnerPath = 'run-empire-v2.js';
const runner = read(runnerPath);
const runnerNodes = nodes(runner);
function extract(path, node, label) {
  assert.ok(node, 'Missing source extraction: ' + label);
  const source = read(path).slice(node.start, node.end);
  extractions.push({ path, label, firstLine: node.loc.start.line, lastLine: node.loc.end.line, sha256: digest(source) });
  return source;
}
const handlerNode = runnerNodes.find(n => n.type === 'VariableDeclarator' && n.id.name === 'ohlcHandler');
const handlerSource = extract(runnerPath, handlerNode.init, 'complete native OHLC callback');
const helperNames = ['normalizeRuntimeSymbol', 'describeSymbolContexts', 'ohlcTimestampMs', 'normalizeOhlcForProcessor'];
const helpersSource = helperNames.map(name => extract(runnerPath, runnerNodes.find(n => n.type === 'FunctionDeclaration' && n.id.name === name), name)).join('\n');
const scopeNode = runnerNodes.find(n => n.type === 'MethodDefinition' && n.key.name === 'getCandleScopeEnvelope');
const scopeSource = extract(runnerPath, scopeNode, 'getCandleScopeEnvelope');
const relayPath = 'ogzprime-ssl-server.js';
const relaySource = read(relayPath);
const relayNode = nodes(relaySource).find(n => n.type === 'IfStatement' && relaySource.slice(n.test.start, n.test.end) === "ws.clientType === 'bot' && data.type !== 'identify'");
const relayBlock = extract(relayPath, relayNode, 'bot-to-dashboard relay branch');
const output = { sourceVersion: { base: '20e5db9ac4c4ba301bf39dd381fb7f3bd74529c1', candidateTree: 'fbec8e6c6bae279a0b30eab4d801b7698771c412' }, cases: [], extractions };
function caseOf(name, fn) {
  try { output.cases.push({ name, status: 'PASS', evidence: fn() }); }
  catch (error) { output.cases.push({ name, status: 'FAIL', error: error.stack }); }
}
function quietConsole(logs) {
  return Object.fromEntries(['log', 'warn', 'error'].map(level => [level, (...args) => logs.push({ level, message: args.map(String).join(' ') })]));
}
function nodeElement() {
  return { textContent: '', innerHTML: '', className: '', dataset: {},
    addEventListener() {}, removeEventListener() {}, remove() {}, appendChild() {},
    classList: { add() {}, remove() {} } };
}
function consumer(baseline = false) {
  const elements = new Map();
  const cells = new Map();
  const root = nodeElement();
  root.querySelector = selector => {
    const match = selector.match(/^\[data-k="([^"]+)"\]$/);
    if (!match || !root.innerHTML.includes('data-k="' + match[1] + '"')) return null;
    if (!cells.has(match[1])) cells.set(match[1], nodeElement());
    return cells.get(match[1]);
  };
  elements.set('liveReport', root);
  elements.set('cp-timeframeSelector', { value: '15m' });
  elements.set('cp-assetSelector', { value: 'BTC-USD', options: [{ value: 'BTC-USD' }, { value: 'AAPL' }] });
  const logs = [], sent = [], timers = new Map();
  let timerId = 0, connection;
  const document = { body: { dataset: {} }, title: 'Isolated review',
    head: { appendChild(el) { elements.set(el.id, el); } },
    getElementById: id => elements.get(id) || null, createElement: nodeElement,
    createDocumentFragment: nodeElement, addEventListener() {} };
  class TransportSeam {
    constructor() { this.readyState = 1; connection = this; }
    send(wire) { sent.push(JSON.parse(wire)); }
    close() { this.readyState = 3; }
  }
  const modules = new Map();
  const OGZ = { state: { tier: 'review' }, register: (name, value) => modules.set(name, value), get: name => modules.get(name) };
  const localStorage = { getItem: name => name === 'ogz.dashboard.wsToken' ? 'synthetic-fixture-token' : 'customer', removeItem() {} };
  const sandbox = { document, localStorage, WebSocket: TransportSeam, URLSearchParams,
    console: quietConsole(logs), setInterval: fn => { timers.set(++timerId, fn); return timerId; },
    clearInterval: id => timers.delete(id), setTimeout: fn => { timers.set(++timerId, fn); return timerId; }, clearTimeout: id => timers.delete(id),
    window: { OGZ, localStorage, location: { protocol: 'https:', host: 'fixture.invalid', hash: '', pathname: '/dashboard' } } };
  vm.createContext(sandbox);
  vm.runInContext(read('public/js/websocket.js'), sandbox, { filename: 'public/js/websocket.js' });
  vm.runInContext(read(baseline ? prefix + 'fixtures/baseline-live-report.js' : 'public/js/panels/live-report.js'), sandbox, { filename: baseline ? 'baseline-live-report.js' : 'public/js/panels/live-report.js' });
  const panel = modules.get('LiveReport'), socket = modules.get('Socket');
  panel.init();
  assert.equal(panel._compute().mounted, true);
  socket.connect();
  connection.onopen();
  const receive = wire => connection.onmessage({ data: typeof wire === 'string' ? wire : JSON.stringify(wire) });
  receive({ type: 'auth_success' });
  assert.equal(socket.isConnected(), true);
  assert.ok(sent.some(msg => msg.type === 'identify' && msg.source === 'dashboard'));
  return { receive, logs, sent, panel, text: key => cells.get(key).textContent,
    view: () => ({ trace: cells.get('trace').textContent, meta: cells.get('traceMeta').textContent, freshness: cells.get('fresh').textContent, displayedTimeframe: cells.get('tf').textContent }) };
}
function relay(frame, page) {
  const clients = new Set([{ readyState: 1, authenticated: true, clientType: 'dashboard', send: page.receive }]);
  vm.runInNewContext('(function(){' + relayBlock + '})()', {
    ws: { clientType: 'bot', connectionId: 'synthetic-bot' }, data: frame,
    dashboardSnapshotCache: {}, wss: { clients }, WebSocket: { OPEN: 1 }, console: quietConsole(page.logs)
  }, { filename: 'isolated exact relay branch' });
}
function produce(options = {}) {
  const symbol = options.symbol || 'BTC-USD', timeframe = options.timeframe === undefined ? '1h' : options.timeframe;
  const stock = symbol === 'AAPL', brokerId = stock ? 'alpaca' : 'kraken';
  const frames = [], calls = [], logs = [], contexts = new Map();
  const scopeIdentity = { accountId: 'synthetic-review-account', accountIdSource: 'fixture' };
  const ctx = {
    candleTimeframe: '15m', observationTimeframes: ['5m', '15m', '1h', '1d'], evaluationTimeframes: options.entryTimeframes || ['15m'],
    config: { executionMode: 'paper', evalTraceEnabled: false, traceEventMaxBufferedBytes: 4096 },
    sessionRouter: { enabled: true, activeSession: stock ? 'stocks' : 'crypto', cryptoSymbols: ['BTC-USD'], activeCallbackEpoch: 7, activeBroker: { getBrokerName: () => brokerId } },
    symbolContexts: new Map(), timeframeDiagnostics: { missingSessionRouterTimeframeDrops: 0, nonActiveTimeframeDrops: 0 }, _runtimeOperations: new Map(),
    dashboardWs: { readyState: 1, bufferedAmount: 0, send: wire => frames.push(JSON.parse(wire)) },
    isSessionRoutingActive: () => true,
    resolveBrokerAccountScope: () => scopeIdentity,
    getSymbolTimeframeContext: (sym, tf) => {
      const key = sym + ':' + tf;
      if (!contexts.has(key)) contexts.set(key, { priceHistory: [], lastDecisionCandle: null });
      return contexts.get(key);
    },
    syncDashboardRuntimeScope: (...args) => calls.push({ method: 'syncDashboardRuntimeScope', args }),
    handleMarketData(frame) {
      calls.push({ method: 'handleMarketData', symbol: frame.symbol, timeframe: frame.timeframe });
      const candle = { ...this.getCandleScopeEnvelope({ timeframe: frame.timeframe }), symbol: frame.symbol, t: toTimestampMs(frame.data[0]), etime: toTimestampMs(frame.data[1]) };
      this.getSymbolTimeframeContext(frame.symbol, frame.timeframe).priceHistory.push(candle);
      return { acceptedAsNew: true, candle };
    },
    strategyOrchestrator: { ingestMarketCandle: (...args) => calls.push({ method: 'ingestMarketCandle', args }) },
    tradingLoop: {
      captureDecisionInput: (sym, tf) => ({ priceHistory: ctx.getSymbolTimeframeContext(sym, tf).priceHistory.slice() }),
      observeNativeEntry: observation => calls.push({ method: 'observeNativeEntry', observation })
    },
    journalBridge: { recordClosedCandle: candle => calls.push({ method: 'recordClosedCandle', candle }) },
    _trackRuntimeOperation: (name, fn) => { calls.push({ method: '_trackRuntimeOperation', name }); return fn(); },
    runTradingCycle: (...args) => calls.push({ method: 'runTradingCycle', symbol: args[0], timeframe: args[2] }),
    _quarantineCandleDataSymbol: (...args) => calls.push({ method: '_quarantineCandleDataSymbol', symbol: args[0], timeframe: args[1], reason: args[2] })
  };
  const sandbox = { ctx, emitTrace, createTraceId, normalizeOhlc, toTimestampMs, confirmedClosedCandleAtBoundary,
    stateManager: { updateLastPrice: (...args) => { calls.push({ method: 'updateLastPrice', args }); return true; } }, console: quietConsole(logs) };
  vm.createContext(sandbox);
  vm.runInContext(helpersSource + '\nctx.getCandleScopeEnvelope = ({' + scopeSource + '}).getCandleScopeEnvelope;\nthis.handler = (function(){ return ' + handlerSource + '; }).call(ctx);', sandbox);
  const now = Date.now();
  const durations = { '5m': 300000, '15m': 900000, '1h': 3600000, '2h': 7200000, '1d': 86400000, '': 3600000 };
  const duration = durations[timeframe];
  assert.ok(duration, 'Fixture must specify the timeframe duration');
  const boundary = Math.floor((now - 100) / duration) * duration;
  const candleStart = options.closed === false ? boundary : boundary - duration;
  sandbox.handler({ timeframe, symbol, sessionRouterBrokerId: brokerId, sessionRouterEpoch: 7,
    traceId: 'synthetic-' + symbol + '-' + String(timeframe), candleClosed: options.closed !== false,
    priceTimestamp: options.invalidPriceTime ? now + 60000 : now - 100,
    data: [candleStart / 1000, (candleStart + duration) / 1000, 100, 101, 99, 100.5, 100, 10, 2] });
  return { frames, calls, logs, diagnostics: ctx.timeframeDiagnostics };
}
const expected = 'Candle received for observation; this timeframe does not trigger entries';
const observed = produce();
const frame = observed.frames.find(event => event.event === 'CANDLE_OBSERVATION_ONLY');
caseOf('actual producer reaches observation-only branch and preserves full event scope', () => {
  assert.ok(frame);
  assert.equal(frame.fields.reason, 'configured_for_observation_not_entry');
  assert.equal(frame.timeframe, '1h');
  assert.equal(frame.symbol, 'BTC-USD');
  assert.equal(frame.accountId, 'synthetic-review-account');
  assert.equal(observed.calls.filter(call => call.method === 'handleMarketData').length, 1);
  assert.equal(observed.calls.some(call => ['runTradingCycle', 'observeNativeEntry'].includes(call.method)), false);
  return { frame, events: observed.frames.map(event => event.event), calls: observed.calls };
});
caseOf('baseline mismatch and candidate correction through exact relay Socket and mounted LiveReport', () => {
  const baseline = consumer(true), candidate = consumer();
  for (const event of observed.frames) { relay(event, baseline); relay(event, candidate); }
  assert.match(baseline.text('trace'), /UNMAPPED_TRACE_EVENT/);
  assert.match(baseline.text('traceMeta'), /action required add trace vocabulary/);
  assert.ok(candidate.text('trace').includes(expected));
  assert.equal(/UNMAPPED|action required/.test(candidate.text('trace') + candidate.text('traceMeta')), false);
  assert.match(candidate.text('traceMeta'), /BTC-USD.*1h.*broker kraken.*account synthetic-review-account.*mode paper.*trace synthetic-BTC-USD-1h/);
  assert.equal(candidate.text('tf'), '15m');
  assert.equal(candidate.logs.some(log => log.level === 'warn' || log.level === 'error'), false);
  return { baseline: baseline.view(), candidate: candidate.view(), logs: candidate.logs };
});
caseOf('entry-eligible completed bar is not labeled observation-only', () => {
  const result = produce({ timeframe: '15m' });
  assert.equal(result.frames.some(event => event.event === 'CANDLE_OBSERVATION_ONLY'), false);
  assert.equal(result.calls.filter(call => call.method === 'runTradingCycle').length, 1);
  return { events: result.frames.map(event => event.event), calls: result.calls };
});
caseOf('same timeframe configured for entry follows the entry branch', () => {
  const result = produce({ timeframe: '1h', entryTimeframes: ['15m', '1h'] });
  assert.equal(result.frames.some(event => event.event === 'CANDLE_OBSERVATION_ONLY'), false);
  assert.equal(result.calls.filter(call => call.method === 'runTradingCycle').length, 1);
  return { events: result.frames.map(event => event.event), calls: result.calls };
});
caseOf('entry-eligible forming bar reaches native observation without an observation-only claim', () => {
  const result = produce({ timeframe: '15m', closed: false });
  assert.equal(result.frames.some(event => event.event === 'CANDLE_OBSERVATION_ONLY'), false);
  assert.equal(result.calls.filter(call => call.method === 'observeNativeEntry').length, 1);
  assert.equal(result.calls.some(call => call.method === 'runTradingCycle'), false);
  return { events: result.frames.map(event => event.event), calls: result.calls };
});
caseOf('unconfigured timeframe is dropped instead of acquiring the observation explanation', () => {
  const result = produce({ timeframe: '2h' }), page = consumer();
  result.frames.forEach(event => relay(event, page));
  assert.equal(result.frames.some(event => event.event === 'CANDLE_OBSERVATION_ONLY'), false);
  assert.equal(result.calls.some(call => call.method === 'handleMarketData'), false);
  assert.match(page.text('trace'), /UNCONFIGURED_TIMEFRAME_DROPPED/);
  assert.equal(page.text('trace').includes(expected), false);
  return { events: result.frames.map(event => event.event), display: page.view() };
});
caseOf('missing timeframe and future price timestamp do not manufacture observation-only evidence', () => {
  const missing = produce({ timeframe: '' }), invalid = produce({ invalidPriceTime: true });
  assert.equal(missing.frames.length, 0);
  assert.equal(missing.diagnostics.missingSessionRouterTimeframeDrops, 1);
  assert.equal(invalid.frames.some(event => event.event === 'CANDLE_OBSERVATION_ONLY'), false);
  assert.ok(invalid.calls.some(call => call.method === '_quarantineCandleDataSymbol'));
  return { missing, invalid };
});
caseOf('stock observation frame retains its own symbol and broker when chart selection differs', () => {
  const result = produce({ symbol: 'AAPL', timeframe: '1d' }), page = consumer();
  result.frames.forEach(event => relay(event, page));
  assert.ok(page.text('trace').includes(expected));
  assert.match(page.text('traceMeta'), /AAPL.*1d.*broker alpaca/);
  return { frame: result.frames.at(-1), display: page.view() };
});
caseOf('an observation event cannot overwrite bot reasoning or imply a trade', () => {
  const page = consumer();
  page.receive({ type: 'bot_thinking', message: 'Waiting for the configured 15m close', data: { reasoning: 'Waiting for the configured 15m close' } });
  const before = page.text('reason');
  relay(frame, page);
  assert.equal(page.text('reason'), before);
  assert.equal(page.panel._compute().tradeRows, 0);
  assert.equal(page.panel._compute().hasAccount, false);
  return { reasoning: page.text('reason'), display: page.view(), state: page.panel._compute() };
});
caseOf('missing or different reason does not receive the configured-reason explanation', () => {
  const outcomes = [];
  for (const reason of [undefined, 'new_observation_policy', 'CONFIGURED_FOR_OBSERVATION_NOT_ENTRY']) {
    const page = consumer(), event = JSON.parse(JSON.stringify(frame));
    if (reason === undefined) delete event.fields.reason; else event.fields.reason = reason;
    relay(event, page);
    assert.equal(page.text('trace').includes(expected), false);
    if (reason) assert.ok(page.text('trace').includes(reason));
    outcomes.push({ inputReason: reason === undefined ? 'absent' : reason, display: page.view() });
  }
  return outcomes;
});
caseOf('unknown event and absent event retain vocabulary and schema alarms', () => {
  const outcomes = [];
  for (const name of ['CANDLE_FUTURE_UNRECOGNIZED', undefined]) {
    const page = consumer(), event = JSON.parse(JSON.stringify(frame));
    if (name === undefined) delete event.event; else event.event = name;
    relay(event, page);
    assert.equal(page.text('trace').includes(expected), false);
    assert.match(page.text('traceMeta'), /action required/);
    assert.match(page.text('trace'), name ? /UNMAPPED_TRACE_EVENT/ : /TRACE_SCHEMA_ERROR/);
    outcomes.push(page.view());
  }
  return outcomes;
});
caseOf('older observation preserves event age separately from fresh transport arrival', () => {
  const page = consumer(), event = { ...frame, timestamp: Date.now() - 65000 };
  relay(event, page);
  assert.ok(page.text('trace').includes(expected));
  assert.match(page.text('traceMeta'), /trace stale 1m/);
  assert.equal(page.text('fresh'), 'live');
  return page.view();
});
caseOf('recorded integrity flags remain visible despite the recognized observation event', () => {
  const page = consumer(), event = { ...frame, fields: { ...frame.fields, manualReconciliationRequired: true, persistenceSucceeded: false } };
  relay(event, page);
  assert.match(page.text('trace'), /state saved false.*reconciliation required true/);
  assert.match(page.text('traceMeta'), /action required reconcile recorded integrity failure/);
  return page.view();
});
caseOf('a subsequent supported pipeline event replaces the latest observation rather than becoming a history record', () => {
  const page = consumer();
  relay(frame, page);
  const event = observed.frames.find(item => item.event === 'CANDLE_NORMALIZED');
  relay(event, page);
  assert.match(page.text('trace'), /^CANDLE_NORMALIZED/);
  assert.equal(page.text('trace').includes(expected), false);
  return page.view();
});
for (const path of ['core/TraceSpine.js', 'core/ReplayClosedCandleBoundary.js', 'foundation/ohlc-normalize.js', 'scripts/test-isolated.py', 'test/helpers/require-isolation.cjs']) read(path);
output.sources = Object.entries(sources).map(([path, value]) => ({ path, sha256: digest(value), lines: value.split('\n').length - Number(value.endsWith('\n')) }));
output.summary = { total: output.cases.length, passed: output.cases.filter(item => item.status === 'PASS').length, failed: output.cases.filter(item => item.status === 'FAIL').length };
console.log(JSON.stringify(output, null, 2));
if (output.summary.failed) process.exitCode = 1;
