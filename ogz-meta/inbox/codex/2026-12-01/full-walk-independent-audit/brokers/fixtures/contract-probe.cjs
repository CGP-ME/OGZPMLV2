'use strict';
// Synthetic contract reproduction. Run only through scripts/test-isolated.py.
// Production source is read into VM contexts with explicit dependency doubles.
// No production module initializer, filesystem state, credential or network is used.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert/strict');
const EventEmitter = require('events');
const crypto = require('crypto');
const root = process.cwd();
const internals = JSON.parse(fs.readFileSync(path.join(root, 'config/internals.json'), 'utf8'));
const lookup = (key) => key.split('.').reduce((value, part) => value?.[part], internals);
const config = { getInternalsFileValue: lookup };
const observations = [];
const sourceHashes = {};
const quiet = { log() {}, warn() {}, error() {} };
class Base extends EventEmitter {}
class SocketDouble extends EventEmitter { static OPEN = 1; static CLOSED = 3; }
function load(file, doubles = {}) {
  const text = fs.readFileSync(path.join(root, file), 'utf8');
  sourceHashes[file] = crypto.createHash('sha256').update(text).digest('hex');
  const module = { exports: {} };
  const dependency = (name) => {
    if (Object.hasOwn(doubles, name)) return doubles[name];
    if (name.endsWith('ConfigLoader')) return config;
    if (name.endsWith('IBrokerAdapter')) return Base;
    if (name === 'events') return EventEmitter;
    if (name === 'ws') return SocketDouble;
    if (name === 'crypto' || name === 'querystring') return require(name);
    throw new Error('Unstubbed dependency: ' + name);
  };
  const context = { module, exports: module.exports, require: dependency, console: quiet,
    Buffer, Date, Map, Set, URL, URLSearchParams, AbortSignal,
    setTimeout() { throw new Error('Unexpected timer'); },
    setInterval() { throw new Error('Unexpected interval'); }, clearTimeout() {}, clearInterval() {} };
  vm.runInNewContext(text, context, { filename: file, timeout: 2000 });
  return module.exports;
}
async function main() {
  const assets = load('core/AssetRegistry.js');
  const Kraken = load('brokers/KrakenIBrokerAdapter.js', {
    '../kraken_adapter_simple': class { async connect() { return false; } },
    '../core/AssetRegistry': assets,
  });
  const kraken = new Kraken();
  let connectedEvents = 0;
  kraken.on('connected', () => connectedEvents++);
  const connectResult = await kraken.connect();
  assert.equal(connectResult, true);
  assert.equal(kraken.connected, true);
  assert.equal(connectedEvents, 1);
  observations.push({ case: 'Kraken inner connect false', connectResult, connectedEvents,
    consequence: 'Wrapper reports connected despite inner failure' });
  kraken.kraken.ws = { readyState: 1 };
  kraken.kraken.lastDataReceived = Date.now() - 120000;
  kraken.kraken.dataTimeout = 60000;
  const health = kraken.getHealth();
  assert.equal(health.status, 'HEALTHY');
  assert.equal(health.details.lastDataAt, 0);
  observations.push({ case: 'Kraken stale producer timestamp', health });
  kraken.connected = false;
  assert.equal(kraken.getHealth().status, 'UNHEALTHY');
  observations.push({ case: 'Unconnected Kraken activated with open public socket', health: kraken.getHealth() });

  const Router = load('core/OrderRouter.js', { './TraceSpine': { createTraceId: () => 'synthetic-trace', emitTrace() {} } });
  const router = new Router();
  const adapter = new EventEmitter();
  Object.assign(adapter, { getBrokerName: () => 'kraken',
    getPositions: async () => [{ symbol: 'XXBT', quantity: 0.5, side: 'long' }] });
  router.registerBroker(adapter, ['BTC-USD']);
  const positionRead = await router.getAllPositions({ symbols: ['BTC-USD'], brokerNames: ['kraken'] });
  assert.equal(positionRead.complete, true);
  assert.equal(positionRead.positions.length, 0);
  observations.push({ case: 'Spot asset code versus requested market symbol', positionRead });
  const original = new EventEmitter();
  Object.assign(original, { getBrokerName: () => 'alpaca', accountId: 'synthetic-A' });
  const second = new EventEmitter();
  Object.assign(second, { getBrokerName: () => 'alpaca', accountId: 'synthetic-B' });
  const multi = new Router();
  multi.registerBroker(original, ['TSLA']);
  multi.registerBroker(second, ['NVDA']);
  assert.equal(multi.adapters.get('alpaca'), second);
  assert.equal(multi.symbolToAdapter.get('TSLA'), original);
  observations.push({ case: 'Two accounts of same broker', aggregateAccount: multi.adapters.get('alpaca').accountId,
    tslaRouteAccount: multi.symbolToAdapter.get('TSLA').accountId });

  let forbiddenTransportCalls = 0;
  const noTransport = () => { forbiddenTransportCalls++; throw new Error('Unexpected provider call'); };
  noTransport.get = noTransport.post = noTransport.delete = noTransport;
  const CME = load('brokers/CMEAdapter.js', { axios: noTransport });
  const cme = new CME();
  assert.equal(await cme.connect(), true);
  const cmeOrder = await cme.placeBuyOrder('ES', 1);
  const cmeCandles = await cme.getCandles('NQ', '1d', 3);
  assert.ok(cmeOrder.orderId.startsWith('CME-'));
  assert.equal(cmeCandles[0].c, 4505);
  assert.equal(forbiddenTransportCalls, 0);
  observations.push({ case: 'CME nominal successful order and fixed history without transport', cmeOrder, cmeCandles,
    providerCalls: forbiddenTransportCalls });

  const Schwab = load('brokers/SchwabAdapter.js', {
    '../foundation/MarketCalendar': { getInstance: () => ({}) },
    axios: async () => ({ data: '', headers: { location: 'https://synthetic.invalid/orders/real-order-17' } }) });
  const schwab = Object.create(Schwab.prototype);
  schwab.config = { accountNumber: 'synthetic-account' };
  schwab.tradingUrl = 'https://synthetic.invalid';
  schwab._getAccessToken = async () => 'synthetic-token';
  const schwabOrder = await schwab.placeBuyOrder('TSLA', 1);
  assert.notEqual(schwabOrder.id, 'real-order-17');
  observations.push({ case: 'Schwab transport drops Location header', returnedOrderId: schwabOrder.id,
    suppliedBrokerOrderId: 'real-order-17' });

  let cancelParams;
  const Binance = load('brokers/BinanceAdapter.js', { axios: { delete: async (url, options) => { cancelParams = options.params; } } });
  const binance = new Binance({ apiKey: 'synthetic', apiSecret: 'synthetic' });
  await binance.cancelOrder('order-17');
  assert.equal(cancelParams.orderId, undefined);
  observations.push({ case: 'Binance cancel called with shared interface signature',
    symbol: cancelParams.symbol, orderIdPresent: cancelParams.orderId !== undefined });

  const Coinbase = load('brokers/CoinbaseAdapter.js', { axios: noTransport });
  const coinbase = new Coinbase({});
  coinbase.ws = { readyState: 1, send() {} };
  let callbacks = 0;
  coinbase.subscribeToCandles('BTC-USD', '1m', () => callbacks++);
  coinbase._handleWebSocketMessage({ type: 'candles', product_id: 'BTC-USD', start: 1, open: '1', high: '2', low: '1', close: '2', volume: '1' });
  assert.equal(callbacks, 0);
  observations.push({ case: 'Coinbase candle subscription key differs from delivery key', callbacks,
    registeredKeys: [...coinbase.subscriptions.keys()] });

  const Simple = load('kraken_adapter_simple.js', { axios: noTransport,
    './server/kraken-depth-adapter': {}, './core/AssetRegistry': assets,
    './core/AuthFailureGuard': { recordFailure() {} } });
  const simple = Object.create(Simple.prototype);
  simple.assetPairs = new Map([['XXBTZUSD', { lot_decimals: 8, ordermin: '0.0001' }]]);
  simple.capabilities = { orderTypes: ['market', 'limit', 'stop-loss', 'take-profit'] };
  let submitted;
  simple.makePrivateRequest = async (endpoint, data) => {
    submitted = { endpoint, data }; return { result: { txid: ['synthetic-order'] }, error: [] };
  };
  await simple.placeOrder({ symbol: 'BTC-USD', side: 'sell', type: 'market', quantity: 0.00123456789,
    clientOrderId: 'synthetic-client', leverage: '2', reduceOnly: true });
  assert.equal(submitted.data.volume, '0.00123456');
  assert.equal(submitted.data.cl_ord_id, 'synthetic-client');
  assert.equal(Object.hasOwn(submitted.data, 'leverage'), false);
  assert.equal(Object.hasOwn(submitted.data, 'reduce_only'), false);
  observations.push({ case: 'Kraken base rounding and client identity preserved; margin intent omitted', submitted });
  simple.assetPairs.clear();
  const uninitialized = simple.validateOrder({ symbol: 'BTC-USD', side: 'buy', type: 'market', quantity: 0.01 });
  assert.equal(uninitialized.valid, false);
  observations.push({ case: 'Kraken target not connected before first order', uninitialized });
  process.stdout.write(JSON.stringify({ proof: 'isolated synthetic VM dependencies; no provider behavior claim', sourceHashes, observations }, null, 2) + '\n');
}
main().catch(error => { console.error(error.stack); process.exitCode = 1; });
