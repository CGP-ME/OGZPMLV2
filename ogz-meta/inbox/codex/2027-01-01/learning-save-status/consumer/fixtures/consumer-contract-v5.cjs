'use strict';
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const Module = require('node:module');
const mode = process.argv[2];
assert(['baseline', 'candidate'].includes(mode));
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const base = JSON.parse(fs.readFileSync(path.join(__dirname, 'baseline-sources.json')));
const pin = mode === 'baseline' ? base : JSON.parse(fs.readFileSync(path.join(__dirname, 'candidate-pin.json')));
const source = name => mode === 'baseline' && Object.hasOwn(base.sources, name)
  ? base.sources[name] : fs.readFileSync(name, 'utf8');
for (const [name, digest] of Object.entries(pin.files)) assert.equal(sha(source(name)), digest, name);
for (const name of ['config/settings.json', 'config/internals.json']) assert.equal(sha(fs.readFileSync(name)), base.files[name], name);
const loadedSources = {};
const originalJs = Module._extensions['.js'];
Module._extensions['.js'] = function (module, filename) {
  const name = path.relative(root, filename);
  if (filename.startsWith(root + '/') && !filename.includes('/node_modules/')) {
    const text = source(name); loadedSources[name] = sha(text);
    return module._compile(text, filename);
  }
  return originalJs(module, filename);
};
Object.assign(process.env, { PROFILE: 'paper', WEBSOCKET_AUTH_TOKEN: 'fixture-token',
  ALPACA_API_KEY: 'fixture-key', ALPACA_API_SECRET: 'fixture-secret',
  KRAKEN_API_KEY: 'fixture-key', KRAKEN_API_SECRET: 'fixture-secret' });
const C = require(root + '/foundation/ConfigLoader');
const config = C.load({ loadDotenv: false, silent: true, role: 'bot' });
const Bot = require(root + '/run-empire-v2');
const { EnhancedPatternChecker } = require(root + '/core/EnhancedPatternRecognition');
const PipelineSnapshot = require(root + '/core/PipelineSnapshot');
const checker = new EnhancedPatternChecker(), memory = checker.memory;
let scope = { symbol: 'BTC-USD', timeframe: '15m', brokerId: 'kraken',
  accountId: 'l03-consumer-fixture', accountIdSource: 'fixture', assetClass: 'crypto', executionMode: 'paper' };
const initialBank = { mode: memory.storageMode, assetBucket: memory.assetBucket };
const initialScopeActivation = memory.switchSessionScope(scope, { reason: 'fixture-initial-native-scope' });
const frames = [];
const receiver = Object.assign(Object.create(Bot.prototype), {
  dashboardWs: { readyState: 1, send: raw => frames.push(JSON.parse(raw)) },
  getCandleScopeEnvelope: () => ({ ...scope }), candleTimeframe: scope.timeframe,
  patternChecker: checker, priceHistory: [], marketData: { volume: 1000 }
});

function createCard() {
  const elements = new Map(), handlers = new Map(), modules = new Map(), events = new Map();
  const element = () => ({ innerHTML: '', textContent: '', style: {},
    remove() { elements.delete(this.id); },
    classList: { values: new Set(), add(...values) { values.forEach(v => this.values.add(v)); },
      remove(...values) { values.forEach(v => this.values.delete(v)); } } });
  const mount = element(); elements.set('patternCard', mount);
  const document = { getElementById: id => elements.get(id) || null, createElement: element,
    addEventListener() {}, head: { appendChild: value => elements.set(value.id, value) } };
  const socket = { registerHandler: (type, fn) => handlers.set(type, fn),
    unregisterHandler: type => handlers.delete(type) };
  const OGZ = { register: (name, value) => modules.set(name, value),
    get: name => name === 'Socket' ? socket : modules.get(name),
    bus: { on: (name, fn) => events.set(name, fn), off: name => events.delete(name) } };
  vm.runInNewContext(source('public/js/panels/pattern-card.js'),
    { window: { OGZ }, document, console, Date, Map, Set }, { filename: 'public/js/panels/pattern-card.js' });
  const card = modules.get('PatternCard'); card.init(); card.setSymbol(scope.symbol);
  const read = (attribute, key) => mount.innerHTML.match(new RegExp(attribute + '="' + key + '">([^<]*)'))?.[1] ?? null;
  const capture = () => ({ html: mount.innerHTML, state: JSON.parse(JSON.stringify(card._compute())),
    status: mount.innerHTML.match(/data-save-status="([^"]+)"/)?.[1] ?? null,
    statusText: read('data-pattern-persistence', 'status'),
    lastAttemptAt: read('data-pattern-persistence', 'lastAttemptAt'),
    errorCode: read('data-pattern-persistence', 'errorCode'),
    lastSuccessfulWriteAt: read('data-pattern-persistence', 'lastSuccessfulWriteAt'),
    currentCounts: Object.fromEntries(['total', 'totalObservations', 'totalOutcomes'].map(k => [k, read('data-pattern-stat', k)])),
    snapshotCounts: Object.fromEntries(['totalPatterns', 'totalObservations', 'totalOutcomes'].map(k => [k, read('data-pattern-snapshot-stat', k)])) });
  return { capture, card, send(type, value) { assert(handlers.has(type)); handlers.get(type)(structuredClone(value)); return capture(); },
    select(symbol) { events.get('empire:scope-change')({ field: 'symbol', value: symbol, reason: 'watchlist:select' }); return capture(); } };
}
const card = createCard(), rows = [], controls = [];
function broadcast(id, patterns = []) {
  const before = frames.length;
  receiver.broadcastPatternAnalysis(patterns, {}, scope.symbol);
  assert.equal(frames.length, before + 1, id + ' actual runner broadcast');
  const frame = frames.at(-1), stats = memory.getStats(), epr = checker.getMemoryStats();
  const pipeline = PipelineSnapshot.prototype._getPatternStats.call({}, { patternChecker: checker });
  for (const [key, value] of Object.entries(stats)) {
    assert.deepEqual(epr[key], value); assert.deepEqual(frame.patternMemory[key], value); assert.deepEqual(pipeline[key], value);
  }
  const rendered = card.send('pattern_analysis', frame);
  for (const key of ['total', 'totalObservations', 'totalOutcomes']) assert.equal(rendered.currentCounts[key], stats[key].toLocaleString());
  if (mode === 'baseline') { assert.equal(stats.persistence, undefined); assert.equal(rendered.status, null); }
  else {
    assert.equal(rendered.status, stats.persistence.status);
    if (stats.persistence.lastAttempt) assert.equal(rendered.lastAttemptAt, stats.persistence.lastAttempt.at);
    if (stats.persistence.lastSuccessfulWrite) {
      const saved = stats.persistence.lastSuccessfulWrite;
      assert.equal(rendered.lastSuccessfulWriteAt, saved.at);
      for (const key of ['totalPatterns', 'totalObservations', 'totalOutcomes']) assert.equal(rendered.snapshotCounts[key], saved[key].toLocaleString());
    }
  }
  const row = { id, scope: { ...scope }, stats, frame, rendered }; rows.push(row); return row;
}

async function main() {
  const empty = broadcast('empty-new-owner'); assert.equal(empty.stats.total, 0);
  const features = [0.2, 0.4, 0.6, 0.3, 0.5, 0.7, 0.2, 0.4, 0.6];
  const metadata = { ...scope, strategy: 'consumer-fixture', price: 100, timestamp: Date.now() };
  assert(memory.recordObservation(features, metadata));
  assert(memory.recordOutcome(features, { ...metadata, pnl: 1, pnlPercent: 1, holdTimeMs: 60000,
    exitReason: 'fixture-complete', outcomeStatus: 'complete', tradeId: 'fixture-trade',
    direction: 'long', netPnlDollars: 1 }));
  const populated = broadcast('accepted-memory-before-save');
  assert.equal(populated.stats.total, 1); assert.equal(populated.stats.totalOutcomes, 1);
  const firstSave = memory.save(); assert.equal(firstSave.success, true);
  const saved = broadcast('successful-local-write');
  assert(memory.recordObservation(features, metadata));
  const changed = broadcast('new-accepted-memory-after-snapshot');
  assert.equal(changed.stats.totalObservations, saved.stats.totalObservations + 1);
  fs.mkdirSync(memory.storagePath + '.tmp');
  const failedSave = memory.save(); assert.equal(failedSave.success, false);
  const failed = broadcast('actual-write-failure-populated-bank');
  fs.rmdirSync(memory.storagePath + '.tmp');
  const recoveredSave = memory.save(); assert.equal(recoveredSave.success, true);
  const recovered = broadcast('successful-write-after-failure');
  if (mode === 'candidate') {
    assert.equal(empty.stats.persistence.status, 'not_attempted');
    assert.equal(populated.stats.persistence.status, 'not_attempted');
    assert.equal(saved.stats.persistence.status, 'saved');
    assert.deepEqual(changed.stats.persistence, saved.stats.persistence);
    assert.equal(failed.stats.persistence.status, 'failed');
    assert.equal(failed.rendered.errorCode, 'EISDIR');
    assert.deepEqual(failed.stats.persistence.lastSuccessfulWrite, saved.stats.persistence.lastSuccessfulWrite);
    assert.equal(recovered.stats.persistence.status, 'saved');
    assert.equal(recovered.stats.persistence.lastSuccessfulWrite.totalObservations, changed.stats.totalObservations);
    assert.match(recovered.rendered.html, /Newer in-memory changes wait for the scheduled save/);
  }
  for (const event of ['bot_disconnected', 'socket_disconnected']) {
    const disconnected = card.send(event, {});
    assert.equal(disconnected.status, null); assert.equal(disconnected.currentCounts.total, null);
    assert.match(disconnected.html, /awaiting a fresh report/);
    controls.push({ id: event, rendered: disconnected });
    broadcast('fresh-after-' + event);
  }
  const selected = card.select('ETH-USD');
  assert.equal(selected.state.currentSymbol, 'ETH-USD');
  assert.deepEqual(selected.snapshotCounts, recovered.rendered.snapshotCounts);
  controls.push({ id: 'same-bank-selection-keeps-bank-statistics', rendered: selected });
  card.card.clearHistory('ETH-USD');
  assert.deepEqual(card.capture().snapshotCounts, recovered.rendered.snapshotCounts);
  controls.push({ id: 'clear-history-does-not-invent-bank-reset', rendered: card.capture() });
  const unknownFrame = structuredClone(recovered.frame); delete unknownFrame.patternMemory.persistence;
  const unknown = card.send('pattern_analysis', unknownFrame);
  if (mode === 'candidate') { assert.equal(unknown.status, 'unavailable'); assert.equal(unknown.lastSuccessfulWriteAt, null); }
  controls.push({ id: 'missing-persistence-contract-consumer-control', rendered: unknown });
  const disabledFrame = structuredClone(recovered.frame);
  disabledFrame.patternMemory.persistence = { enabled: false, status: 'disabled', lastAttempt: null, lastSuccessfulWrite: null };
  const disabled = card.send('pattern_analysis', disabledFrame);
  if (mode === 'candidate') { assert.equal(disabled.status, 'disabled'); assert.equal(disabled.lastSuccessfulWriteAt, null); }
  controls.push({ id: 'disabled-contract-consumer-control', rendered: disabled });
  const disabledWithHistoryFrame = structuredClone(failed.frame);
  disabledWithHistoryFrame.patternMemory.persistence = mode === 'candidate'
    ? { ...disabledWithHistoryFrame.patternMemory.persistence, enabled: false, status: 'disabled' }
    : { enabled: false, status: 'disabled', lastAttempt: null, lastSuccessfulWrite: null };
  const disabledWithHistory = card.send('pattern_analysis', disabledWithHistoryFrame);
  if (mode === 'candidate') {
    assert.equal(disabledWithHistory.status, 'disabled');
    assert.equal(disabledWithHistory.errorCode, 'EISDIR');
    assert.equal(disabledWithHistory.lastSuccessfulWriteAt, saved.stats.persistence.lastSuccessfulWrite.at);
    assert(!disabledWithHistory.html.includes('Newer in-memory changes wait for the scheduled save'));
  }
  controls.push({ id: 'disabled-retains-prior-failure-and-success-receipts', rendered: disabledWithHistory });

  scope = { ...scope, symbol: 'SPY', brokerId: 'alpaca', accountId: 'l03-stock-fixture', assetClass: 'stocks' };
  const switched = memory.switchSessionScope(scope, { reason: 'consumer-fixture' }); assert.equal(switched.switched, true);
  card.select(scope.symbol);
  const newBank = broadcast('actual-bank-switch-resets-save-history');
  assert.equal(newBank.stats.total, 0);
  if (mode === 'candidate') {
    assert.equal(newBank.stats.persistence.status, 'not_attempted');
    assert.equal(newBank.stats.persistence.lastSuccessfulWrite, null);
    assert.equal(newBank.rendered.lastSuccessfulWriteAt, null);
  }
  card.card.teardown(); card.card.init();
  assert.equal(card.capture().status, null); assert.equal(card.capture().currentCounts.total, null);
  controls.push({ id: 'teardown-and-init-await-fresh-report', rendered: card.capture() });
  broadcast('fresh-after-teardown');
  for (const [name, digest] of Object.entries(pin.files)) assert.equal(sha(source(name)), digest, name);
  const output = Buffer.from('\nSAVE_STATUS_CONSUMER_RESULT=' + JSON.stringify({ mode, source: { files: pin.files, baseCommit: base.baseCommit },
    configFingerprint: config.fingerprint, initialBank, initialScopeActivation, rows, controls, firstSave, failedSave, recoveredSave, switched, loadedSources,
    limits: ['Actual UPM/EPR, exported runner broadcast, PipelineSnapshot statistics consumer and complete PatternCard source execute.',
      'All accepted records and filesystem faults are synthetic inside the required disposable isolation; no real bank or runtime state is mounted.',
      'Socket, canonical scope and minimal DOM are fixture adapters, not a served browser. Disabled/missing DTO controls test only the card contract.',
      'No persistence cadence, durability guarantee, trading/order path, matching policy or profitability claim.'] }) + '\n');
  await new Promise((resolve, reject) => process.stdout.write(output, error => error ? reject(error) : resolve()));
  await memory.cleanup();
}
main().then(() => process.exit(0), error => { console.error(error.stack); process.exit(1); });
