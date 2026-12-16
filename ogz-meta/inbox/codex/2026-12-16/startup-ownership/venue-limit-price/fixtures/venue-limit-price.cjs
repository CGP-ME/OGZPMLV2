'use strict';

// Disposable proof of actual owner methods. HTTP and credentials are replaced;
// unchanged production decimal, metadata, routing, validation and request builders run.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const EventEmitter = require('node:events');
const registry = require(path.resolve('core/AssetRegistry'));
const sources = {};
const requests = [];
const receipts = [];
const config = {
  getInternalsFileValue(key) {
    if (key === 'broker.alpacaOrder.timeInForce') return 'day';
    assert.fail('Unexpected configuration: ' + key);
  },
};
const trace = { createTraceId: () => 'fixture-trace', emitTrace() {} };
function load(name, dependencies) {
  const source = fs.readFileSync(path.resolve(name), 'utf8');
  sources[name] = crypto.createHash('sha256').update(source).digest('hex');
  const module = { exports: {} };
  const script = new vm.Script('(function(require,module,exports){' + source + '\n})', { filename: name });
  script.runInThisContext()((request) => {
    assert.ok(Object.hasOwn(dependencies, request), 'Undeclared dependency: ' + request);
    return dependencies[request];
  }, module, module.exports);
  return module.exports;
}
const Router = load('core/OrderRouter.js', { events: EventEmitter, './TraceSpine': trace });
const Alpaca = load('brokers/AlpacaAdapter.js', {
  '../foundation/IBrokerAdapter': EventEmitter,
  axios: { async post(_url, body) { requests.push({ broker: 'alpaca', body }); return { data: { fixture: true } }; } },
  '../foundation/ConfigLoader': config,
  ws: class {}, '../foundation/ResilientWebSocket': class {},
  '../core/AuthFailureGuard': {}, '../core/TraceSpine': trace,
});
const Simple = load('kraken_adapter_simple.js', {
  './foundation/ConfigLoader': config, crypto, axios: {},
  querystring: require('node:querystring'), ws: class {},
  './server/kraken-depth-adapter': {}, './core/AssetRegistry': registry,
  './core/AuthFailureGuard': {},
});
const Kraken = load('brokers/KrakenIBrokerAdapter.js', {
  '../foundation/ConfigLoader': config, './IBrokerAdapter': EventEmitter,
  '../kraken_adapter_simple': Simple, ws: class {}, '../core/AssetRegistry': registry,
});
const alpaca = Object.create(Alpaca.prototype);
Object.assign(alpaca, { accountId: 'fixture-alpaca', executionEvidenceVersion: 1,
  baseUrl: 'https://fixture.invalid', apiKey: 'fixture-key', apiSecret: 'fixture-secret' });
alpaca._orderEvidence = data => data;
const simple = Object.create(Simple.prototype);
simple.capabilities = { orderTypes: ['market', 'limit'] };
const btcRules = { tick_size: '0.1', pair_decimals: 1, lot_decimals: 8, ordermin: '0.0001' };
simple.assetPairs = new Map([
  ['XXBTZUSD', { ...btcRules }],
  ['SHIBUSD', { tick_size: '0.00000001', pair_decimals: 8, lot_decimals: 0, ordermin: '1' }],
]);
simple.makePrivateRequest = async (endpoint, body) => {
  requests.push({ broker: 'kraken', endpoint, body });
  return { error: [], result: { txid: ['fixture-tx'] } };
};
const kraken = Object.create(Kraken.prototype);
Object.assign(kraken, { kraken: simple, accountId: 'fixture-kraken', executionEvidenceVersion: 1 });
const router = new Router();
router.registerBroker(alpaca, ['TSLA']);
router.registerBroker(kraken, ['BTC-USD', 'SHIB-USD']);

function resolve(symbol, side, price) {
  const result = router.resolveLimitPrice({ symbol, side, requestedLimitPrice: price,
    brokerId: symbol === 'TSLA' ? 'alpaca' : 'kraken' });
  if (result.available) {
    assert.equal(result.requestedLimitPrice, price);
    assert.ok(side === 'buy' ? result.limitPrice <= price : result.limitPrice >= price);
    assert.equal(Number(result.limitPriceText), result.limitPrice);
    assert.ok(!/e/i.test(result.limitPriceText));
  }
  return result;
}
function check(symbol, side, requested, expected, expectedText, expectedIncrement) {
  const result = resolve(symbol, side, requested);
  assert.equal(result.available, true, JSON.stringify(result));
  assert.equal(result.limitPrice, expected);
  assert.equal(result.limitPriceText, expectedText);
  assert.equal(result.priceIncrement, expectedIncrement);
  receipts.push(result);
  return result;
}

async function run() {
  const buy = check('TSLA', 'buy', 100.005, 100, '100.00', '0.01');
  const sell = check('TSLA', 'sell', 100.005, 100.01, '100.01', '0.01');
  check('TSLA', 'buy', 1.01, 1.01, '1.01', '0.01');
  check('TSLA', 'sell', 1.01, 1.01, '1.01', '0.01');
  check('TSLA', 'buy', 0.123456, 0.1234, '0.1234', '0.0001');
  check('TSLA', 'sell', 0.123456, 0.1235, '0.1235', '0.0001');
  check('TSLA', 'sell', 0.999999, 1, '1.00', '0.01');
  check('TSLA', 'buy', 1.000001, 1, '1.00', '0.01');
  check('TSLA', 'buy', 0.999999, 0.9999, '0.9999', '0.0001');
  check('TSLA', 'sell', 0.00000001, 0.0001, '0.0001', '0.0001');
  const belowTick = resolve('TSLA', 'buy', 0.00000001);
  assert.equal(belowTick.available, false);
  assert.equal(belowTick.reason, 'limit_price_below_venue_increment');
  receipts.push(belowTick);

  const btcBuy = check('BTC-USD', 'buy', 100.05, 100, '100.0', '0.1');
  const btcSell = check('BTC-USD', 'sell', 100.05, 100.1, '100.1', '0.1');
  const tiny = check('SHIB-USD', 'sell', 1.23e-7, 1.3e-7, '0.00000013', '0.00000001');
  check('SHIB-USD', 'buy', 1.23e-7, 1.2e-7, '0.00000012', '0.00000001');
  simple.assetPairs.set('XXBTZUSD', { ...btcRules, tick_size: '0.25', pair_decimals: 2 });
  check('BTC-USD', 'buy', 100.13, 100, '100.00', '0.25');
  check('BTC-USD', 'sell', 100.13, 100.25, '100.25', '0.25');
  simple.assetPairs.set('XXBTZUSD', { ...btcRules, tick_size: '5', pair_decimals: 0 });
  check('BTC-USD', 'buy', 101, 100, '100', '5');
  check('BTC-USD', 'sell', 101, 105, '105', '5');

  const invalidRules = [
    { ...btcRules, tick_size: undefined }, { ...btcRules, tick_size: '0' },
    { ...btcRules, tick_size: '-1' }, { ...btcRules, tick_size: 'NaN' },
    { ...btcRules, pair_decimals: undefined }, { ...btcRules, pair_decimals: 1.5 },
    { ...btcRules, tick_size: '0.25', pair_decimals: 1 },
  ];
  for (const rules of invalidRules) {
    simple.assetPairs.set('XXBTZUSD', rules);
    const result = resolve('BTC-USD', 'buy', 100.05);
    assert.equal(result.available, false);
    receipts.push({ case: 'invalid_venue_rules', result });
  }
  simple.assetPairs.delete('XXBTZUSD');
  const missing = resolve('BTC-USD', 'buy', 100.05);
  assert.equal(missing.available, false);
  assert.equal(missing.reason, 'kraken_pair_metadata_unavailable');
  receipts.push({ case: 'unloaded_replay_metadata', result: missing });
  simple.assetPairs.set('XXBTZUSD', { ...btcRules });

  let boundChecks = 0;
  for (const symbol of ['TSLA', 'BTC-USD', 'SHIB-USD']) {
    for (const side of ['buy', 'sell']) {
      for (const requested of [0.000000123, 0.00009999, 0.998765, 1, 1.0000001,
        1.01, 2.03, 29.97, 100.005, 99999.12345, 1000000.01]) {
        resolve(symbol, side, requested);
        boundChecks++;
      }
    }
  }
  for (const [result, accountId, amount] of [[buy, 'fixture-alpaca', 2], [sell, 'fixture-alpaca', 2],
    [btcBuy, 'fixture-kraken', 0.1], [btcSell, 'fixture-kraken', 0.1], [tiny, 'fixture-kraken', 10]]) {
    await router.sendOrder({ symbol: result.symbol, side: result.side, amount,
      type: 'limit', price: result.limitPriceText,
      options: { clientOrderId: 'fixture-order', brokerId: result.brokerId, accountId } });
  }
  assert.equal(requests[0].body.limit_price, '100.00');
  assert.equal(requests[1].body.limit_price, '100.01');
  assert.equal(requests[2].body.price, '100.0');
  assert.equal(requests[3].body.price, '100.1');
  assert.equal(requests[4].body.price, '0.00000013');
  for (const request of requests) {
    assert.equal(request.broker === 'kraken' ? request.body.ordertype : request.body.type, 'limit');
  }
  console.log('VENUE_LIMIT_PRICE_RESULT ' + JSON.stringify({ assertions: 'passed',
    sources, boundChecks, receipts, requests, actualNetworkCalls: 0 }));
}
run().catch(error => { console.error(error.stack); process.exitCode = 1; });
