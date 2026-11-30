'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const querystring = require('node:querystring');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
if (process.argv.includes('--candidate')) {
  const overlay = JSON.parse(fs.readFileSync(path.join(__dirname, 'candidate-overlay.json'), 'utf8'));
  for (const file of overlay) {
    const bytes = fs.readFileSync(file.fixture);
    assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'), file.sha256);
    fs.copyFileSync(file.fixture, file.target);
  }
}
const envPath = path.join(__dirname, 'synthetic-kraken.env');
fs.writeFileSync(envPath, 'ALPACA_API_KEY=fixture\nALPACA_API_SECRET=fixture\nKRAKEN_API_KEY=fixture\nKRAKEN_API_SECRET=fixture\nWEBSOCKET_AUTH_TOKEN=fixture\n');
process.env.PROFILE = 'paper'; process.env.DOTENV_CONFIG_PATH = envPath;
const ConfigLoader = require(root + '/foundation/ConfigLoader');
ConfigLoader.load({ role: 'bot', silent: true });
const Kraken = require(root + '/brokers/KrakenIBrokerAdapter');
const OrderRouter = require(root + '/core/OrderRouter');
const axios = require('axios');
const broker = new Kraken({ apiKey: 'fixture', apiSecret: Buffer.from('fixture').toString('base64'), tradingPair: 'BTC-USD' });
broker.accountId = 'synthetic-kraken'; broker.accountIdSource = 'broker:fixture';
broker.kraken.assetPairs.set('XXBTZUSD', { lot_decimals: 8, ordermin: '0.0001' });
const router = new OrderRouter(); router.registerBroker(broker, ['BTC-USD']);
const clientOrderId = 'd331120c-1a9b-4aa7-9bfe-92a22d65fefe';
const native = { cl_ord_id: clientOrderId, status: 'open', vol: '0.01', vol_exec: '0', cost: '0',
  price: '0', fee: '0', descr: { pair: 'XBTUSD', type: 'buy' } };
const requests = []; let reject = false, ambiguous = false;
axios.post = async (url, body, options) => {
  const fields = querystring.parse(body); const endpoint = url.split('/').pop(); requests.push({ endpoint, clientOrderId: fields.cl_ord_id || null });
  assert.ok(options.headers['API-Sign']);
  if (endpoint === 'AddOrder') {
    assert.equal(fields.cl_ord_id, clientOrderId); assert.equal(fields.volume, '0.01');
    return { data: reject ? { error: ['EOrder:Insufficient funds'] } : { error: [], result: { txid: ['SYNTHETIC-KRAKEN'] } } };
  }
  if (endpoint === 'QueryOrders') { assert.equal(fields.txid, 'SYNTHETIC-KRAKEN'); return { data: { error: [], result: { 'SYNTHETIC-KRAKEN': { ...native } } } }; }
  if (endpoint === 'OpenOrders') { assert.equal(fields.cl_ord_id, clientOrderId); return { data: { error: [], result: { open: {} } } }; }
  if (endpoint === 'ClosedOrders') {
    assert.equal(fields.cl_ord_id, clientOrderId); assert.equal(fields.ofs, '0');
    const closed = { 'SYNTHETIC-KRAKEN': { ...native } };
    if (ambiguous) closed['DIFFERENT-ORDER-SAME-REFERENCE'] = { ...native };
    return { data: { error: [], result: { closed, count: Object.keys(closed).length } } };
  }
  throw new Error(`Unexpected synthetic endpoint ${endpoint}`);
};
async function main() {
  const acknowledgment = await router.sendOrder({ symbol: 'BTC-USD', side: 'buy', amount: 0.010000001, type: 'market',
    options: { clientOrderId, brokerId: 'kraken', accountId: broker.accountId, signal: AbortSignal.timeout(5000) } });
  assert.equal(acknowledgment.orderId, 'SYNTHETIC-KRAKEN'); assert.equal(acknowledgment.quantity, 0.01);
  const order = { orderId: acknowledgment.orderId, clientOrderId, symbol: 'BTC-USD', brokerId: 'kraken', accountId: broker.accountId };
  const pending = await router.getExecutionOrder(order);
  assert.equal(pending.filledAmount, 0); assert.equal(pending.filledNotional, 0); assert.equal(pending.terminal, false);
  Object.assign(native, { status: 'closed', vol_exec: '0.01', cost: '901', price: '90100', fee: '2.34', closetm: 1796050800 });
  const filled = await router.getExecutionOrder(order);
  assert.equal(filled.symbol, 'BTC-USD'); assert.equal(filled.filledAmount, 0.01); assert.equal(filled.filledNotional, 901);
  assert.equal(filled.fillPrice, 90100); assert.equal(filled.brokerFee, 2.34); assert.equal(filled.terminal, true);
  const recovered = await router.getExecutionOrder({ ...order, orderId: null });
  assert.equal(recovered.orderId, order.orderId); assert.equal(recovered.filledNotional, 901);
  ambiguous = true;
  const uncertain = await router.getExecutionOrder({ ...order, orderId: null });
  assert.equal(uncertain.available, false); assert.equal(uncertain.error, 'client_order_identity_ambiguous');
  reject = true;
  const rejected = await router.sendOrder({ symbol: 'BTC-USD', side: 'buy', amount: 0.01, type: 'market',
    options: { clientOrderId, brokerId: 'kraken', accountId: broker.accountId } });
  assert.equal(rejected.success, false); assert.equal(rejected.unknownBrokerReceipt, false);
  assert.equal(broker.kraken._orderEvidence('id', { ...native, vol_exec: null }, 'fixture').filledAmount, null);
  assert.equal(broker.kraken._orderEvidence('id', { ...native, vol_exec: false }, 'fixture').filledAmount, null);
  console.log('KRAKEN_PROOF_JSON=' + JSON.stringify({ requests, acknowledgmentIsPending: true, nativeFilledQuantity: filled.filledAmount,
    nativeFilledNotional: filled.filledNotional, nativeFeePreserved: filled.brokerFee, closedOrderRecovery: true,
    ambiguousReferenceUnavailable: true, rejectionExplicit: true }));
}
main().catch(error => { console.error(error.stack); process.exitCode = 1; }).finally(() => clearInterval(broker.kraken.processQueueInterval));
