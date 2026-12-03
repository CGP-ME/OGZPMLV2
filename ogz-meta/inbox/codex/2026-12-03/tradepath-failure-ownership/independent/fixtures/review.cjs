'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
require(path.resolve('test/helpers/require-isolation.cjs'))();
const root = __dirname;
const syntheticEnv = path.join(root, 'synthetic.env');
fs.writeFileSync(syntheticEnv, 'ALPACA_API_KEY=isolated-synthetic-key\nALPACA_API_SECRET=isolated-synthetic-secret\nKRAKEN_API_KEY=isolated-synthetic-key\nKRAKEN_API_SECRET=isolated-synthetic-secret\nWEBSOCKET_AUTH_TOKEN=isolated-synthetic-token\n');
process.env.DOTENV_CONFIG_PATH = syntheticEnv;
const data = path.join(root, 'tsla-15m-review.json');
fs.writeFileSync(data, JSON.stringify([{ time: 1735828200000, open: 100, high: 101, low: 99, close: 100, volume: 1000 }]));
const { buildBacktestWorkerEnv } = require(path.resolve('tools/backtest-worker-env'));
const workerEnvironment = buildBacktestWorkerEnv({ projectRoot: process.cwd(), dataFile: data,
  stateFile: path.join(root, 'state/account.json'), dataDir: path.join(root, 'state'), reportTag: 'independent-ttp-ownership',
  outputDir: path.join(root, 'output'), freshStart: true, profileName: 'current-eval', feeProfileName: 'ttp_real' });
process.env.BACKTEST_RUN_DESCRIPTOR_PATH = workerEnvironment.BACKTEST_RUN_DESCRIPTOR_PATH;
const Bot = require(path.resolve('run-empire-v2'));
const ConfigLoader = require(path.resolve('foundation/ConfigLoader'));
const TtpCutoffEnforcer = require(path.resolve('core/TtpCutoffEnforcer'));
const OrderRouter = require(path.resolve('core/OrderRouter'));
const AlpacaAdapter = require(path.resolve('brokers/AlpacaAdapter'));
const actualState = require(path.resolve('core/StateManager')).getInstance();
const axios = require('axios');
const originalGet = axios.get;
const now = Date.UTC(2026, 11, 3, 20, 55);
const cutoffState = { enabled: true, liquidationEnabled: true, inLiquidationWindow: true,
  blocksNewEntries: true, currentDateET: '2026-12-03', cutoffMinute: 950, currentMinuteET: 955, phase: 'rth' };
const logger = { log() {}, warn() {}, error() {} };
const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; };
const results = [];
const keepAlive = setInterval(() => {}, 100);

async function exercise(failAt, intervalProbe = false) {
  const events = [];
  const quarantineEntered = deferred();
  const quarantineRelease = deferred();
  const requests = [];
  let activeRequests = 0;
  let maxActiveRequests = 0;
  let enforcer;
  const trades = new Map(intervalProbe ? [['crypto-review', {
    id: 'crypto-review', orderId: 'crypto-review', symbol: 'BTC-USD', assetClass: 'crypto', action: 'BUY', direction: 'long',
    sizeUsd: 1000, entryPrice: 100000, entryOrderQuantity: 0.01, remainingOrderQuantity: 0.01,
    entryOrderQuantityUnit: 'base', remainingOrderQuantityUnit: 'base',
  }]] : []);
  actualState.set('activeTrades', trades);
  let persistedQuarantine = null;
  const state = {
    get(key) { if (key === 'activeTrades') return trades; if (key === 'ttpCutoffQuarantine') return persistedQuarantine; return null; },
    async updateState(update) {
      events.push({ event: 'quarantine_write_entered', owned: enforcer.inFlight });
      quarantineEntered.resolve();
      await quarantineRelease.promise;
      persistedQuarantine = update.ttpCutoffQuarantine;
      events.push({ event: 'quarantine_write_completed', owned: enforcer.inFlight });
      return { success: true };
    },
    async haltSymbol(symbol) { events.push({ event: 'halt_requested', symbol, owned: enforcer.inFlight }); return { success: true }; },
  };
  axios.get = (url, options) => {
    assert(url.endsWith('/v2/positions'));
    assert(options.signal instanceof AbortSignal);
    const index = requests.length + 1;
    requests.push({ index, signal: options.signal, owned: enforcer.inFlight });
    activeRequests += 1;
    maxActiveRequests = Math.max(maxActiveRequests, activeRequests);
    if (index !== failAt) { activeRequests -= 1; return Promise.resolve({ data: [] }); }
    return new Promise((resolve, reject) => {
      const fail = () => {
        activeRequests -= 1;
        events.push({ event: 'transport_aborted', index, owned: enforcer.inFlight });
        const error = new Error('isolated transport canceled by supplied deadline signal');
        error.name = 'CanceledError'; error.code = 'ERR_CANCELED'; reject(error);
      };
      if (options.signal.aborted) fail();
      else options.signal.addEventListener('abort', fail, { once: true });
    });
  };
  const router = new OrderRouter();
  const adapter = new AlpacaAdapter({ mode: 'paper', apiKey: 'isolated-synthetic-key', apiSecret: 'isolated-synthetic-secret' });
  router.registerBroker(adapter, ['TSLA']);
  enforcer = new TtpCutoffEnforcer({ evalRuleEngine: { getTtpMarketTimeState: () => cutoffState },
    stateManager: state, orderRouter: router, executeTrade: async () => { assert.fail('empty stock book must not submit exits'); },
    getExitPrice: () => 100, assetClass: 'stocks', symbols: ['TSLA'], brokerNames: ['alpaca'],
    brokerReconciliationEnabled: true, brokerPositionReadEnabled: true, brokerOrderManagementEnabled: false,
    brokerRequestDeadlineMs: 30, now: () => now, logger });
  let first;
  let bot;
  if (intervalProbe) {
    bot = Object.create(Bot.prototype);
    bot._runtimeOperations = new Map();
    bot.orderExecutor = { reconcileBrokerOrders: async () => ({ success: true }) };
    bot.ttpCutoffEnforcer = enforcer;
    bot.tradingLoop = { ctx: {}, checkExitsOnly: async symbol => { events.push({ event: 'ordinary_exit_check', symbol, owned: enforcer.inFlight }); } };
    bot.executeTrade = async () => { assert.fail('interval probe must not submit orders'); };
    first = bot._runExitMonitorCycle();
    await Promise.resolve();
    await bot._runExitMonitorCycle();
    assert.equal(requests.length, 1);
    assert(events.some(event => event.event === 'ordinary_exit_check' && event.symbol === 'BTC-USD' && event.owned));
  } else {
    first = enforcer.enforce();
  }
  if (failAt) {
    await quarantineEntered.promise;
    assert.equal(enforcer.inFlight, true);
    const whileQuarantining = await enforcer.enforce();
    assert.equal(whileQuarantining.alreadyInFlight, true);
    assert.equal(requests.length, failAt);
    quarantineRelease.resolve();
    const result = await first;
    assert.equal(enforcer.inFlight, false);
    assert.equal(activeRequests, 0);
    assert.equal(maxActiveRequests, 1);
    assert.equal(enforcer.completedKeys.size, 0);
    assert.equal(enforcer.unverifiedKeys.size, 1);
    assert.equal(persistedQuarantine.brokerFlatVerified, false);
    assert(events.some(event => event.event === 'halt_requested' && event.symbol === 'TSLA' && event.owned));
    const stateBefore = cutoffState.inLiquidationWindow;
    const blocksBefore = cutoffState.blocksNewEntries;
    cutoffState.inLiquidationWindow = false; cutoffState.blocksNewEntries = false;
    const released = await enforcer.enforce();
    cutoffState.inLiquidationWindow = stateBefore; cutoffState.blocksNewEntries = blocksBefore;
    assert.notEqual(released.alreadyInFlight, true);
    assert.equal(enforcer.inFlight, false);
    results.push({ failAt, intervalProbe, requests: requests.map(request => ({ index: request.index, owned: request.owned, aborted: request.signal.aborted })),
      distinctSignals: new Set(requests.map(request => request.signal)).size, maxActiveRequests, result: result || null,
      completedKeys: enforcer.completedKeys.size, unverifiedKeys: enforcer.unverifiedKeys.size,
      resumedAfterQuarantine: true, events });
  } else {
    const result = await first;
    assert.equal(result.brokerFlatVerified, true);
    assert.equal(enforcer.inFlight, false);
    assert.equal(enforcer.completedKeys.size, 1);
    assert.equal(enforcer.unverifiedKeys.size, 0);
    assert.equal(requests.length, 4);
    assert(requests.every(request => request.owned));
    assert.equal(new Set(requests.map(request => request.signal)).size, 4);
    results.push({ failAt: null, brokerFlatVerified: result.brokerFlatVerified, requests: requests.map(request => ({ index: request.index, owned: request.owned })),
      distinctSignals: 4, completedKeys: enforcer.completedKeys.size, events });
  }
}

(async () => {
  for (const failAt of [1, 2, 3, 4]) await exercise(failAt, failAt === 1);
  await exercise(null);
  fs.writeSync(1, 'TTP_REVIEW=' + JSON.stringify({ canonicalDeadlineMs: ConfigLoader.get('internals.executionPolicy.orderExecutor.brokerRequestDeadlineMs'),
    injectedProbeDeadlineMs: 30, results, scope: 'actual enforcer/router/Alpaca/runner interval methods; controlled transport and persistence; no broker connection, orders or live activation' }) + '\n');
  clearInterval(keepAlive); axios.get = originalGet; process.exit(0);
})().catch(error => { fs.writeSync(2, error.stack + '\n'); clearInterval(keepAlive); axios.get = originalGet; process.exit(1); });
