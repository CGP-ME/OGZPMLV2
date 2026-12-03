'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const http = require('http');
const { spawnSync } = require('child_process');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();

const mode = process.argv[2];
const pinPath = path.resolve(root, process.argv[3]);
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const pin = JSON.parse(fs.readFileSync(pinPath, 'utf8'));
// Restore only disposable snapshot files, before loading application modules.
// The private pin is generated from git show BASE:path; it is not a deliverable.
for (const entry of pin.restoreFromBase) {
  assert.equal(path.isAbsolute(entry.path), false);
  assert.equal(entry.path.split('/').includes('..'), false);
  assert.equal(digest(entry.source), entry.sha256);
  fs.writeFileSync(path.join(root, entry.path), entry.source);
}
for (const entry of pin.candidateFiles) {
  assert.equal(digest(fs.readFileSync(path.join(root, entry.path))), entry.sha256, entry.path);
}
console.log('CANDIDATE_IDENTITY ' + JSON.stringify({ baseCommit: pin.baseCommit,
  privatePinSha256: digest(fs.readFileSync(pinPath)), candidateFiles: pin.candidateFiles,
  restoredFromBase: pin.restoreFromBase.map(({ path: filename, sha256 }) => ({ path: filename, sha256 })) }));

const focusedTests = ['test/ttp-cutoff-enforcer.test.js', 'test/order-router-cancel.test.js',
  'test/order-router-explicit-registration.test.js', 'test/order-router-registration-ownership.test.js'];

function emitSourceManifest() {
  const sources = new Set([__filename, ...pin.candidateFiles.map(entry => path.join(root, entry.path)),
    ...focusedTests.map(filename => path.join(root, filename)),
    ...['config/settings.json', 'config/internals.json', 'scripts/test-isolated.py',
      'test/helpers/require-isolation.cjs', 'node_modules/axios/package.json',
      'node_modules/axios/lib/defaults/index.js'].map(filename => path.join(root, filename))]);
  for (const filename of Object.keys(require.cache)) if (filename.startsWith(root + '/')) sources.add(filename);
  const manifest = [...sources].sort().map(filename => ({ path: path.relative(root, filename),
    sha256: digest(fs.readFileSync(filename)) }));
  console.log('EXECUTED_SOURCE_MANIFEST ' + JSON.stringify(manifest));
  console.log('EXECUTED_SOURCE_MANIFEST_SHA256 ' + digest(JSON.stringify(manifest)));
}

if (mode === 'jest') {
  for (const entry of pin.candidateFiles) {
    const check = spawnSync(process.execPath, ['--check', entry.path], { stdio: 'inherit' });
    assert.equal(check.status, 0, 'syntax: ' + entry.path);
  }
  const result = spawnSync(process.execPath, ['node_modules/jest/bin/jest.js', '--runInBand',
    '--runTestsByPath', ...focusedTests], { stdio: 'inherit' });
  emitSourceManifest();
  process.exit(result.status === null ? 1 : result.status);
}

assert.ok(['production', 'paper'].includes(mode));
// Synthetic credentials exist only inside this disposable process.
for (const key of ['KRAKEN_API_KEY', 'KRAKEN_API_SECRET', 'ALPACA_API_KEY', 'ALPACA_API_SECRET', 'WEBSOCKET_AUTH_TOKEN']) {
  process.env[key] = 'synthetic-tradepath-fixture';
}
process.env.PROFILE = mode;
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
const resolved = ConfigLoader.load({ role: 'bot', loadDotenv: false, silent: true });
assert.equal(resolved.config.mode.execution, 'paper', 'fixture covers the current paper execution setting');
const Bot = require(path.join(root, 'run-empire-v2.js'));
const AlpacaAdapter = require(path.join(root, 'brokers/AlpacaAdapter'));
const OrderRouter = require(path.join(root, 'core/OrderRouter'));
const TtpCutoffEnforcer = require(path.join(root, 'core/TtpCutoffEnforcer'));
const EvalRuleEngine = require(path.join(root, 'core/EvalRuleEngine'));
const stateManager = require(path.join(root, 'core/StateManager')).getInstance();
const axios = require('axios');
const brokerRequestDeadlineMs = resolved.config.internals.executionPolicy.orderExecutor.brokerRequestDeadlineMs;
const now = () => Date.parse('2026-12-03T20:51:00.000Z');
const deferred = () => {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
};
// These are fixture failure guards, never injected into production policy.
async function within(promise, milliseconds, label) {
  let timer;
  try {
    return await Promise.race([promise, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Fixture wait expired: ' + label)), milliseconds);
    })]);
  } finally { clearTimeout(timer); }
}

const fixtureState = { activeTrades: new Map([
  ['fixture-stock', { id: 'fixture-stock', orderId: 'fixture-stock', symbol: 'TSLA', action: 'BUY',
    direction: 'long', assetClass: 'stocks', brokerId: 'alpaca', accountId: 'fixture-account',
    timeframe: '15m', executionMode: 'paper', remainingOrderQuantity: 5,
    remainingOrderQuantityUnit: 'shares', entryTime: now() - 3600000 }],
  ['fixture-crypto', { id: 'fixture-crypto', orderId: 'fixture-crypto', symbol: 'BTC-USD', action: 'BUY',
    direction: 'long', assetClass: 'crypto', brokerId: 'kraken', accountId: 'fixture-account',
    timeframe: '15m', executionMode: 'paper', remainingOrderQuantity: 0.01,
    remainingOrderQuantityUnit: 'base', entryTime: now() - 3600000 }],
]) };
// Real runner symbol enumeration reads this singleton. No fill/state-math claim.
stateManager.state.activeTrades = fixtureState.activeTrades;
const quarantines = [], halts = [], truthEvents = [], exitDispatches = [];
const requestRecords = [], requestSignals = [];
const sockets = new Set();
const firstRequest = deferred(), firstDisconnect = deferred();
const dispositionStarted = deferred(), releaseDisposition = deferred();
let holdFirstDisposition = true;
let healthyServer = false;
let completedCycles = 0;
let enforcer;

async function main() {
  const server = http.createServer((request, response) => {
    assert.equal(request.method, 'GET');
    assert.equal(request.url, '/v2/positions');
    const record = { ordinal: requestRecords.length + 1, acceptedAt: Date.now(), healthyServer };
    requestRecords.push(record);
    response.on('close', () => {
      Object.assign(record, { disconnectedAt: Date.now(), responseEnded: response.writableEnded });
      if (record.ordinal === 1) firstDisconnect.resolve(record);
    });
    firstRequest.resolve(record);
    if (healthyServer) {
      response.writeHead(200, { 'content-type': 'application/json' });
      response.end('[]');
    }
  });
  server.on('connection', socket => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const adapter = new AlpacaAdapter({ apiKey: 'synthetic-fixture-key', apiSecret: 'synthetic-fixture-secret',
    mode: 'paper', accountId: 'fixture-account', webSocket: resolved.config.internals.broker.alpacaWebSocket });
  adapter.baseUrl = `http://127.0.0.1:${server.address().port}`;
  // Observe the actual Axios request config without replacing request methods.
  const interceptor = axios.interceptors.request.use(config => {
    assert.ok(config.url.startsWith(adapter.baseUrl));
    requestSignals.push(config.signal);
    return config;
  });
  const router = new OrderRouter();
  router.registerBroker(adapter, ['TSLA']);
  router.on('positionTruthUnavailable', event => truthEvents.push({ channel: 'positionTruthUnavailable', reason: event.reason }));
  router.on('brokerTruthUnavailable', event => truthEvents.push({ channel: 'brokerTruthUnavailable', reason: event.reason }));
  const ruleEngine = new EvalRuleEngine({ config: resolved.config.evalRules, now });
  const marketState = ruleEngine.getTtpMarketTimeState(new Date(now()));
  enforcer = new TtpCutoffEnforcer({
    evalRuleEngine: ruleEngine,
    stateManager: {
      get: key => fixtureState[key],
      updateState: async update => {
        Object.assign(fixtureState, update);
        quarantines.push(update.ttpCutoffQuarantine);
        if (holdFirstDisposition) {
          holdFirstDisposition = false;
          dispositionStarted.resolve();
          await releaseDisposition.promise;
        }
        return { success: true };
      },
      haltSymbol: async (symbol, reason, details) => { halts.push({ symbol, reason, details }); return { success: true }; },
    },
    orderRouter: router,
    executeTrade: async () => { throw new Error('No order is expected with unavailable or mismatched position truth'); },
    getExitPrice: () => 100,
    assetClass: 'stocks', symbols: ['TSLA'], brokerNames: ['alpaca'],
    brokerReconciliationEnabled: true, brokerPositionReadEnabled: true,
    brokerOrderManagementEnabled: false, brokerRequestDeadlineMs, now,
  });
  const runner = Object.create(Bot.prototype);
  Object.assign(runner, {
    _runtimeOperations: new Map(), ttpCutoffEnforcer: enforcer,
    orderExecutor: { reconcileBrokerOrders: async () => ({ reconciled: 0 }) },
    tradingLoop: { ctx: {}, checkExitsOnly: async symbol => { exitDispatches.push(symbol); } },
    executeTrade: async () => { throw new Error('Unexpected execution'); },
    marketData: { symbol: 'TSLA', price: 100 }, priceHistory: [], symbolContexts: new Map(),
    tradingPair: 'TSLA', dashboardWs: null, dashboardWsConnected: false,
  });
  const cycles = [];
  const startCycle = () => {
    const cycle = runner._runExitMonitorCycle().then(() => { completedCycles += 1; });
    cycles.push(cycle);
    return cycle;
  };
  try {
    console.log('PROBE_SETUP ' + JSON.stringify({ profile: mode, executionMode: resolved.config.mode.execution,
      node: process.version, axiosVersion: require('axios/package.json').version,
      axiosDefaultTimeout: axios.defaults.timeout, brokerRequestDeadlineMs, marketState,
      fixtureBoundaries: ['synthetic positions', 'isolated loopback HTTP', 'exit dispatch observer',
        'quarantine persistence and halt recorders', 'no broker connection/startup'] }));
    if (marketState.enabled !== true) {
      await within(startCycle(), 2000, 'disabled profile cycle');
      assert.equal(requestRecords.length, 0);
      assert.equal(completedCycles, 1);
      assert.deepEqual(exitDispatches, ['TSLA', 'BTC-USD']);
      assert.equal(enforcer.inFlight, false);
      assert.equal(quarantines.length, 0);
      console.log('CONTROL_EVIDENCE ' + JSON.stringify({ profile: mode, observedRequests: requestRecords.length,
        completedCycles, exitDispatches, cutoffInFlight: enforcer.inFlight, quarantines: quarantines.length }));
      console.log('PROBE_RESULT disabled_paper_cutoff_preserves_exit_dispatch');
      return;
    }
    assert.equal(marketState.inLiquidationWindow, true);
    assert.equal(marketState.blocksNewEntries, true);
    const ownedCycle = startCycle();
    await within(firstRequest.promise, 2000, 'first HTTP request');
    assert.equal(enforcer.inFlight, true);
    assert.ok(requestSignals[0] instanceof AbortSignal);
    assert.equal(requestSignals[0].aborted, false);
    await within(startCycle(), 2000, 'concurrent exit cycle');
    assert.equal(requestRecords.length, 1);
    assert.equal(completedCycles, 1);
    assert.deepEqual(exitDispatches, ['TSLA', 'BTC-USD']);
    assert.equal(enforcer.inFlight, true);
    console.log('CONCURRENT_EVIDENCE ' + JSON.stringify({ observedRequests: requestRecords.length,
      completedCycles, exitDispatches: [...exitDispatches], cutoffInFlight: enforcer.inFlight,
      httpSignalAborted: requestSignals[0].aborted }));

    await within(dispositionStarted.promise, brokerRequestDeadlineMs + 3000, 'configured HTTP cancellation');
    const disconnected = await within(firstDisconnect.promise, 2000, 'HTTP transport disconnected');
    assert.equal(disconnected.responseEnded, false);
    assert.equal(requestSignals[0].aborted, true);
    assert.equal(requestSignals[0].reason.name, 'TimeoutError');
    assert.equal(enforcer.inFlight, true);
    assert.equal(completedCycles, 1);
    assert.equal(quarantines.length, 1);
    assert.equal(quarantines[0].brokerFlatVerified, false);
    assert.equal(quarantines[0].failures[0].reason, 'broker_position_truth_unavailable');
    assert.deepEqual(quarantines[0].affectedSymbols, ['TSLA']);
    assert.equal(halts.length, 0);
    await within(startCycle(), 2000, 'cycle during pending disposition');
    assert.equal(requestRecords.length, 1);
    assert.equal(enforcer.inFlight, true);
    console.log('DISPOSITION_PENDING_EVIDENCE ' + JSON.stringify({ observedRequests: requestRecords.length,
      completedCycles, cutoffInFlight: enforcer.inFlight, signalReason: requestSignals[0].reason.name,
      transportDisconnectedWithoutResponse: !disconnected.responseEnded,
      acceptedToDisconnectMs: disconnected.disconnectedAt - disconnected.acceptedAt,
      brokerTruthEvents: truthEvents, quarantine: quarantines[0], symbolHalts: halts.length }));

    releaseDisposition.resolve();
    await within(ownedCycle, 2000, 'owned cycle after disposition');
    assert.equal(enforcer.inFlight, false);
    assert.equal(completedCycles, 3);
    assert.deepEqual(halts.map(halt => halt.symbol), ['TSLA']);
    assert.deepEqual(exitDispatches, ['TSLA', 'BTC-USD', 'TSLA', 'BTC-USD', 'TSLA', 'BTC-USD']);
    const key = `${marketState.currentDateET}:${marketState.cutoffMinute}`;
    assert.equal(enforcer.completedKeys.has(key), false);
    assert.equal(enforcer.unverifiedKeys.has(key), true);
    console.log('RECOVERY_EVIDENCE ' + JSON.stringify({ completedCycles, cutoffInFlight: enforcer.inFlight,
      affectedSymbols: halts.map(halt => halt.symbol), exitDispatches: [...exitDispatches],
      completedKey: enforcer.completedKeys.has(key), unverifiedKey: enforcer.unverifiedKeys.has(key) }));

    // A later actual 200 [] read is complete broker truth, but the unchanged
    // synthetic local TSLA trade still needs reconciliation. Do not call it flat.
    healthyServer = true;
    const result = await within(enforcer.enforce(), 3000, 'later healthy position reads');
    assert.ok(requestRecords.length > 1);
    assert.ok(requestSignals.slice(1).every(signal => signal instanceof AbortSignal && !signal.aborted));
    assert.ok(requestSignals.slice(1).every(signal => signal !== requestSignals[0]));
    assert.equal(result.requiresManualReconciliation, true);
    assert.equal(result.brokerFlatVerified, false);
    assert.equal(result.failures[0].reason, 'state_trade_open_without_broker_position');
    assert.equal(result.failures.some(failure => failure.reason === 'broker_position_truth_unavailable'), false);
    assert.equal(enforcer.inFlight, false);
    assert.equal(enforcer.completedKeys.has(key), false);
    assert.equal(enforcer.unverifiedKeys.has(key), true);
    assert.deepEqual(halts.map(halt => halt.symbol), ['TSLA', 'TSLA']);
    console.log('HEALTHY_READ_EVIDENCE ' + JSON.stringify({ observedRequests: requestRecords.length,
      laterHealthyRequests: requestRecords.filter(record => record.healthyServer).length,
      freshUnabortedSignals: requestSignals.slice(1).every(signal => signal !== requestSignals[0] && !signal.aborted),
      cutoffInFlight: enforcer.inFlight, result, affectedSymbols: halts.map(halt => halt.symbol) }));
    console.log('PROBE_RESULT configured_cancellation_releases_owner_and_preserves_scoped_recovery');
  } finally {
    releaseDisposition.resolve();
    axios.interceptors.request.eject(interceptor);
    for (const socket of sockets) socket.destroy();
    await new Promise(resolve => server.close(resolve));
    await within(Promise.allSettled(cycles), 2000, 'fixture cycle cleanup');
    emitSourceManifest();
  }
}

main().then(() => process.exit(0), error => { console.error('PROBE_FAILED', error.stack); process.exit(1); });
