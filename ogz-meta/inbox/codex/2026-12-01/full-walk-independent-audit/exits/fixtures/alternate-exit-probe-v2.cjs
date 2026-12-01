'use strict';
// Component evidence only; launched by test-isolated.py. No broker/provider/runtime construction.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Module = require('module');
const vm = require('vm');
const assert = require('assert/strict');
const root = process.cwd();
const internal = JSON.parse(fs.readFileSync('config/internals.json', 'utf8'));
const loaded = new Map();
const trace = [];
const state = { haltSymbol: async (...args) => { trace.push(args); return { success: true }; } };
const config = { getInternalsFileValue: key => key.split('.').reduce((v, k) => v?.[k], internal) };
const stubs = {
  'foundation/ConfigLoader.js': config,
  'core/StateManager.js': { getInstance: () => state },
  'core/TradeNarrator.js': { getNarrator: () => ({ enabled: false }) },
  'core/TraceSpine.js': { emitTrace: (...args) => trace.push(args), createTraceId: () => 'synthetic-trace' },
  'ogz-meta/claudito-logger.js': { TradingProofLogger: class {} },
  'core/UnifiedPatternMemory.js': { getInstance: () => ({}) },
  'brokers/BrokerRegistry.js': { getBrokerInfo: () => ({}) },
};
const originalLoad = Module._load;
Module._load = function(request, parent, main) {
  const resolved = Module._resolveFilename(request, parent, main);
  const relative = typeof resolved === 'string' ? path.relative(root, resolved) : resolved;
  if (Object.hasOwn(stubs, relative)) return stubs[relative];
  if (typeof resolved === 'string' && resolved.startsWith(root + '/') && !resolved.includes('/node_modules/') && fs.existsSync(resolved)) {
    loaded.set(relative, crypto.createHash('sha256').update(fs.readFileSync(resolved)).digest('hex'));
  }
  return originalLoad.call(this, request, parent, main);
};
const OrderExecutor = require(path.join(root, 'core/OrderExecutor'));
const executor = Object.create(OrderExecutor.prototype);
const positionReads = [];
const emergencyOrders = [];
executor.ctx = { executionMode: 'live', paperTrading: false, backtestMode: false,
  webhookAdapter: { enabled: true, dryRun: false },
  orderRouter: {
    getAllPositions: async scope => { positionReads.push(scope); return { complete: true, positions: [], brokerStatuses: [{ broker: 'alpaca', status: 'complete' }] }; },
    sendOrder: async order => { emergencyOrders.push(order); return { orderId: 'synthetic-emergency-accepted', status: 'accepted' }; },
  } };
async function main() {
  const proof = executor._extractWebhookFillProof('SELL', {
    orderId: 'synthetic-signalstack-order', status: 'filled', filledQuantity: 10, fillPrice: 92,
  });
  assert.equal(proof.filledQuantity, 10);
  assert.equal(Object.hasOwn(proof, 'fillPrice'), false);
  console.log(JSON.stringify({ name: 'webhook_fill_proof_discards_price', submittedMarketQuote: 100, receivedBrokerFillPrice: 92, extractedProof: proof }));
  const exitPlan = { tradeId: 'synthetic-webhook-trade', symbol: 'TEST', action: 'SELL', side: 'sell',
    brokerId: 'alpaca', marketDataBrokerId: 'alpaca', accountId: 'synthetic-webhook-account',
    executionVenue: 'signalstack_ttp', executionRoute: 'webhook', executionMode: 'live',
    stateExitFraction: 1, remainingOrderQuantity: 10, orderQuantity: 10, quantityUnit: 'shares', sizeUsd: 1000 };
  const flat = await executor._verifyWebhookFullExitBrokerFlat({ executedExitPlan: exitPlan,
    tradeResult: { orderId: proof.orderId, brokerFillConfirmed: true, price: 100 },
    traceId: 'synthetic-trace', signalId: 'synthetic-signal', decisionId: 'synthetic-decision' });
  assert.equal(flat.brokerFlatVerified, true);
  console.log(JSON.stringify({ name: 'webhook_full_exit_flatness_scope', explicitOrderTruthSource: executor._exitIntentTruthSource(exitPlan), positionReads, flat,
    limitation: 'Synthetic Alpaca response proves only that adapter account; no real account was queried' }));

  const buttons = Array.from({ length: 4 }, () => ({ listeners: {}, addEventListener(event, listener) { this.listeners[event] = listener; } }));
  const messages = [];
  const modules = new Map();
  const OGZ = { state: {}, register: (name, owner) => modules.set(name, owner),
    get: name => name === 'Socket' ? { send: message => messages.push(message) } : modules.get(name) };
  const context = { window: { OGZ }, document: {
    querySelector: () => null, querySelectorAll: selector => selector === '.quick-actions button' ? buttons : [],
    getElementById: () => null }, console, Date, setInterval: () => { throw new Error('No browser timer expected in bindTradeControls probe'); } };
  const uiFile = path.join(root, 'public/js/operator/trade-manager.js');
  const uiBytes = fs.readFileSync(uiFile);
  loaded.set('public/js/operator/trade-manager.js', crypto.createHash('sha256').update(uiBytes).digest('hex'));
  vm.runInNewContext(uiBytes.toString(), context, { filename: uiFile });
  modules.get('Operator').bindTradeControls();
  buttons[0].listeners.click(); buttons[1].listeners.click();
  assert.equal(messages[0].action, 'close_half');
  assert.equal(messages[1].action, 'close_all');
  assert.equal(Object.hasOwn(messages[1], 'command'), false);
  console.log(JSON.stringify({ name: 'rendered_close_controls_emit_unhandled_contract', messages,
    limitation: 'DOM/socket component probe; server/bot reachability established by source, not a browser or network run' }));
  console.log(JSON.stringify({ fixture: 'alternate-exit-probe-v2.cjs', completedCases: 3,
    loadedSourceHashes: Object.fromEntries(loaded), stubbedModules: Object.keys(stubs),
    transport: 'synthetic functions only', realState: false, credentials: 'none', emergencyOrders }));
}
main().catch(error => { console.error(error.stack); process.exitCode = 1; });
