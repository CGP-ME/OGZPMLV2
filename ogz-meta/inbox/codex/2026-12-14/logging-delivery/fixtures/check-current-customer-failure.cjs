'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const vm = require('vm');
const { createRequire } = require('module');
const { once } = require('events');
assert(fs.existsSync('/run/ogz-helper-isolation.json'), 'Mandatory isolated launcher');
const mode = 'candidate';
const projected = true;
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const packet = { files: ['core/TraceSpine.js', 'core/DecisionAutopsyLogger.js', 'core/TradingLoop.js'].map(name => ({ path: name, candidate_sha256: hash(fs.readFileSync(name)) })) };
const { emitTrace, subscribeTrace } = require(path.resolve('core/TraceSpine.js'));
const WebSocket = require('ws');
const originalConsole = { log: console.log, warn: console.warn, error: console.error };
const logs = [], warnings = [], errors = [];
console.log = (...args) => logs.push(args.join(' '));
console.warn = (...args) => warnings.push(args.join(' '));
console.error = (...args) => errors.push(args.join(' '));

// Execute the actual full source modules; replace only the declared dependencies
// unrelated to this method. No real state manager, broker or credential is loaded.
function loadSource(relative, dependencies) {
  const filename = path.resolve(relative);
  const module = { exports: {} };
  const realRequire = createRequire(filename);
  vm.runInNewContext(fs.readFileSync(filename, 'utf8'), {
    module, exports: module.exports, console, __filename: filename,
    __dirname: path.dirname(filename), Buffer, process,
    require: name => Object.hasOwn(dependencies, name) ? dependencies[name] : realRequire(name),
  }, { filename });
  return module.exports;
}

function loadActualPanel() {
  const blank = () => ({ textContent: '', innerHTML: '', className: '', dataset: {}, style: {},
    classList: { add() {}, remove() {} }, appendChild() {}, addEventListener() {},
    removeEventListener() {}, querySelector() { return null; } });
  const refs = new Map();
  const root = blank();
  root.querySelector = selector => {
    const key = selector.match(/data-k="([^"]+)"/)[1];
    if (!refs.has(key)) refs.set(key, blank());
    return refs.get(key);
  };
  const handlers = {};
  let api;
  const socket = { registerHandler(name, handler) { handlers[name] = handler; } };
  const document = { getElementById: id => id === 'liveReport' ? root : null,
    createElement: blank, createDocumentFragment: blank, addEventListener() {},
    head: { appendChild() {} } };
  const window = { document, OGZ: { get: name => name === 'Socket' ? socket : null,
    register(name, value) { if (name === 'LiveReport') api = value; } } };
  const source = fs.readFileSync('public/js/panels/live-report.js', 'utf8');
  vm.runInNewContext(source, { window, document, console,
    localStorage: { getItem: () => null }, setInterval: () => 1, clearInterval() {}, setTimeout() {},
  }, { filename: 'public/js/panels/live-report.js' });
  api.init();
  assert.equal(api._compute().mounted, true);
  assert.equal(typeof handlers.trace_event, 'function');
  return { accept(frame) { handlers.trace_event(frame); return {
    text: refs.get('trace').textContent, meta: refs.get('traceMeta').textContent,
  }; }, sourceSha256: hash(source), api };
}

async function main() {
  const panel = loadActualPanel();
  const server = new WebSocket.Server({ host: '127.0.0.1', port: 0 });
  await once(server, 'listening');
  const received = [], displayed = [];
  server.on('connection', peer => peer.on('message', bytes => {
    const frame = JSON.parse(bytes);
    received.push(frame);
    displayed.push(panel.accept(frame));
  }));
  const client = new WebSocket(`ws://127.0.0.1:${server.address().port}`);
  await once(client, 'open');
  const barrier = async () => { const done = once(client, 'pong'); client.ping(); await done; };
  const scope = { symbol: 'SYNTHETIC', timeframe: '1m', brokerId: 'synthetic',
    accountId: 'synthetic-account', assetClass: 'stock', executionMode: 'paper',
    scopeKey: 'synthetic-scope' };
  const ctx = { dashboardWs: client, marketData: { symbol: scope.symbol },
    config: { ...scope, evalTraceEnabled: false, traceEventMaxBufferedBytes: 65536 },
    orderExecutor: { getOccupiedEntrySymbols: () => new Set() } };
  const normal = { traceId: 'fixture-decision-1', action: 'HOLD', winnerStrategy: 'FixtureStrategy',
    confidencePct: 72, reason: 'synthetic setup rejected', observed: { price: 101, rejected: true }, status: 'skip' };
  emitTrace(ctx, 'DECISION_AUTOPSY', normal);
  await barrier();
  assert.equal(received.length, 1);
  assert.equal(received[0].fields.confidencePct, 72);
  assert.deepEqual(received[0].fields.observed, normal.observed);
  const internal = [];
  const unsubscribe = subscribeTrace(frame => internal.push(frame));
  emitTrace(ctx, 'DECISION_AUTOPSY', { ...normal, traceId: 'fixture-decision-2' });
  await barrier();
  assert.equal(received.length, 2);
  assert.equal(internal.length, 1);
  assert.equal(logs.length, 0);
  ctx.config.evalTraceEnabled = true;
  emitTrace(ctx, 'DECISION_AUTOPSY', { ...normal, traceId: 'fixture-decision-3' });
  await barrier();
  assert.equal(received.length, 3);
  assert.equal(logs.length, 1);
  ctx.config.evalTraceEnabled = false;

  const privateMarker = 'SYNTHETIC_PRIVATE_DIAGNOSTIC_ONLY';
  const fixtureRoot = fs.mkdtempSync('/tmp/ogz-trace-failure-');
  const blocked = path.join(fixtureRoot, privateMarker);
  fs.writeFileSync(blocked, 'not a directory');
  let outputRoot = path.join(blocked, 'primary');
  let fallbackDirectory = path.join(blocked, 'fallback');
  const config = {
    get(name) {
      if (name === 'internals.decisionRecords.autopsyEnabled') return true;
      if (name === 'internals.decisionRecords.autopsyFallbackDirectory') return fallbackDirectory;
      assert.fail('Unexpected fixture config read: ' + name);
    },
    getReceipt: () => ({ fixture: true }),
    getCachedSnapshot: () => ({ config: { paths: { backtestOutputDir: outputRoot } } }),
  };
  const output = loadSource('core/OutputPaths.js', { '../foundation/ConfigLoader': config });
  const logger = loadSource('core/DecisionAutopsyLogger.js', {
    '../foundation/ConfigLoader': config, './OutputPaths': output,
  });
  const TradingLoop = loadSource('core/TradingLoop.js', {
    '../foundation/ConfigLoader': config,
    './StateManager': { getInstance: () => ({ get: key => key === 'activeTrades' ? new Map() : null }) },
    './RegimeDetector': { RegimeDetector: class {} }, './FeatureExtractor': {},
    './FeatureFlagManager': { getInstance: () => ({}) },
    './ExitContractManager': { getInstance: () => ({}) },
    './CandlePatternDetector': class {}, './TradeNarrator': { getNarrator: () => ({}) },
    './DecisionAutopsyLogger': logger,
  });
  const loop = Object.create(TradingLoop.prototype);
  loop.ctx = ctx;
  loop._patternScope = () => scope;
  const args = { traceId: 'fixture-autopsy-failure', symbol: scope.symbol, price: 101,
    priceHistory: [], marketData: { timestamp: 1700000000000, volume: 1 },
    decision: { action: 'HOLD' }, finalDirection: 'hold', minConfidence: 0.5, maxPositions: 2,
    timeframe: scope.timeframe };
  const failureStart = received.length;
  assert.throws(() => loop._writeDecisionAutopsy(args), { code: 'DECISION_AUTOPSY_PERSIST_FAILED' });
  await barrier();
  const failureSequence = received.slice(failureStart);
  assert.deepEqual(failureSequence.map(f => f.event), ['DECISION_AUTOPSY',
    'DECISION_AUTOPSY_WRITE_FAILED', 'DECISION_AUTOPSY_FAILED']);
  const sequenceLeaksPrivate = JSON.stringify(failureSequence).includes(privateMarker);
  assert.equal(sequenceLeaksPrivate, mode !== 'candidate');
  const leakingSequenceFields = failureSequence.flatMap(f => Object.entries(f.fields)
    .filter(([, value]) => JSON.stringify(value)?.includes(privateMarker))
    .map(([field]) => ({ event: f.event, field })));
  const failureIndex = received.findIndex(f => f.event === 'DECISION_AUTOPSY_WRITE_FAILED');
  assert(failureIndex >= 0);
  const failure = received[failureIndex];
  const failureDisplay = displayed[failureIndex];
  const rawFailure = internal.find(f => f.event === 'DECISION_AUTOPSY_WRITE_FAILED');
  assert(rawFailure.fields.reason.includes(privateMarker));
  assert(errors.some(line => line.includes(privateMarker)));
  const leaksPrivate = JSON.stringify(failure).includes(privateMarker);
  const textLeaksPrivate = JSON.stringify(failureDisplay).includes(privateMarker);
  if (projected) {
    assert.equal(leaksPrivate, false);
    assert.equal(textLeaksPrivate, false);
    assert.equal(failure.fields.errorCode, 'ENOTDIR');
    assert.equal(failure.fields.status, 'failed');
    assert.equal(failure.fields.persisted, false);
    assert.equal(failure.fields.privateDetailsOmitted, true);
    assert(failureDisplay.text.includes('ENOTDIR'));
    assert(failureDisplay.text.includes('status failed'));
  } else {
    assert.equal(leaksPrivate, true);
    assert.equal(textLeaksPrivate, true);
  }
  const outer = received.find(f => f.event === 'DECISION_AUTOPSY_FAILED');
  assert(outer);
  if (projected) {
    assert.equal(outer.fields.errorCode, 'DECISION_AUTOPSY_PERSIST_FAILED');
    assert.equal(outer.fields.persisted, false);
  }

  const boundaryCases = [];
  if (projected) {
    for (const errorCode of ['ENOSPC', 'EACCES', privateMarker, null]) {
      const fields = { traceId: 'fixture-explicit-failure', reason: privateMarker + ' /private/path Bearer fixture-token',
        errorCode, stack: privateMarker, raw: { providerPrompt: privateMarker }, configuration: { privatePath: privateMarker } };
      emitTrace(ctx, 'DECISION_AUTOPSY_FAILED', fields);
      await barrier();
      const frame = received.at(-1);
      assert(!JSON.stringify(frame).includes(privateMarker));
      assert(!JSON.stringify(frame).includes('fixture-token'));
      assert(!JSON.stringify(displayed.at(-1)).includes(privateMarker));
      const isKnown = errorCode === 'ENOSPC' || errorCode === 'EACCES';
      assert.equal(frame.fields.errorCode, isKnown ? errorCode : null);
      assert.equal(frame.fields.errorCodeAvailable, isKnown);
      assert.equal(frame.fields.persisted, null, 'Processing failure does not establish write status');
      assert.equal(internal.at(-1).fields.reason, fields.reason);
      boundaryCases.push({ suppliedCode: isKnown ? errorCode : 'unknown-or-absent',
        publicCode: frame.fields.errorCode, text: displayed.at(-1).text });
    }
  }

  // A successful fallback retains private diagnostics in its record, not the frame.
  fallbackDirectory = path.join(fixtureRoot, 'fallback-success');
  loop._writeDecisionAutopsy({ ...args, traceId: 'fixture-fallback-success' });
  await barrier();
  assert.equal(received.at(-1).event, 'DECISION_AUTOPSY');
  assert.equal(received.at(-1).fields.persisted, true);
  assert.equal(received.at(-1).fields.skipWriteReason, null);
  assert(!JSON.stringify(received.at(-1)).includes(privateMarker));
  const fallbackSaved = JSON.parse(fs.readFileSync(logger.fallbackFileForDate(), 'utf8').trim());
  assert(fallbackSaved._primaryAutopsyError.includes(privateMarker));

  // A successful actual write still records and publishes the original decision.
  outputRoot = path.join(fixtureRoot, 'success');
  fallbackDirectory = path.join(fixtureRoot, 'fallback-success');
  loop._writeDecisionAutopsy({ ...args, traceId: 'fixture-autopsy-success' });
  await barrier();
  assert.equal(received.at(-1).event, 'DECISION_AUTOPSY');
  assert.equal(received.at(-1).fields.persisted, true);
  const saved = JSON.parse(fs.readFileSync(logger.fileForDate(), 'utf8').trim());
  assert.equal(saved.traceId, 'fixture-autopsy-success');
  assert.equal(saved.symbol, scope.symbol);
  assert.equal(saved.decision.action, 'HOLD');

  // Load the actual disabled writer, preserving its explicit disabled reason.
  const enabledWrite = logger.writeAutopsy;
  const disabledLogger = loadSource('core/DecisionAutopsyLogger.js', {
    '../foundation/ConfigLoader': { ...config,
      get: name => name === 'internals.decisionRecords.autopsyEnabled' ? false : config.get(name) },
    './OutputPaths': output,
  });
  logger.writeAutopsy = disabledLogger.writeAutopsy;
  loop._writeDecisionAutopsy({ ...args, traceId: 'fixture-autopsy-disabled' });
  await barrier();
  assert.equal(received.at(-1).fields.skipped, true);
  assert.equal(received.at(-1).fields.skipWriteReason, 'disabled');
  assert.equal(received.at(-1).fields.persisted, false);
  assert.equal(fs.readFileSync(output.getLedgerDir() + '/' + path.basename(logger.fileForDate()), 'utf8').trim().split('\n').length, 1);
  logger.writeAutopsy = enabledWrite;

  unsubscribe();
  let congestedSends = 0;
  emitTrace({ ...ctx, dashboardWs: { readyState: 1, bufferedAmount: 65537,
    send() { congestedSends += 1; } } }, 'DECISION_AUTOPSY', normal);
  assert.equal(congestedSends, 0);
  assert(warnings.some(line => line.includes('bufferedAmount')));
  panel.api.teardown();
  client.close();
  await once(client, 'close');
  await new Promise(resolve => server.close(resolve));
  return { mode, source: packet.files.map(f => ({ path: f.path, sha256: f.candidate_sha256 })),
    unchangedCustomerPanelSha256: panel.sourceSha256,
    actualTransport: 'isolated loopback WebSocket',
    customerConsumer: 'actual full live-report.js initialized with synthetic DOM elements; no browser engine',
    normalRouting: { dashboardWithoutSubscriber: 1, dashboardWithSubscriber: 1,
      disabledConsoleRecords: 0, enabledConsoleRecords: 1, confidencePct: 72, observedFieldsUnchanged: true },
    actualFilesystemFailure: { code: 'ENOTDIR', inheritedThrowCode: 'DECISION_AUTOPSY_PERSIST_FAILED',
      privateSubscriberReasonRetained: true, privateConsoleErrorRetained: true,
      customerPayloadLeaksPrivate: leaksPrivate, displayedTextLeaksPrivate: textLeaksPrivate,
      customerStatus: failure.fields.status, customerErrorCode: failure.fields.errorCode ?? null,
      displayText: projected ? failureDisplay.text : '[private fixture marker observed; omitted from report]',
      sequenceEvents: failureSequence.map(f => f.event), sequenceLeaksPrivate, leakingSequenceFields },
    explicitBoundaryCases: boundaryCases, successfulDecisionWritten: true,
    successfulFallbackWritten: true, disabledWriteReasonPreserved: true,
    congestedSends, congestionWarningVisible: true,
    limits: ['Current working-source snapshot; no real runtime, config, logs or process state changed',
      'Dependency doubles isolate the actual autopsy method; no trading loop or broker run',
      'No browser engine, authentication, tenant-isolation or historical-query acceptance',
      'Projection covers the two decision-autopsy failure events only; broader customer projection remains open'] };
}

const timeout = setTimeout(() => { process.stderr.write('Customer trace fixture timed out\n'); process.exit(1); }, 10000);
main().then(result => {
  clearTimeout(timeout); Object.assign(console, originalConsole);
  process.stdout.write(JSON.stringify(result) + '\n');
}).catch(error => {
  clearTimeout(timeout); Object.assign(console, originalConsole);
  process.stderr.write(error.stack + '\n'); process.exit(1);
});
