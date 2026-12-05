'use strict';
// Bounded reproduction of retained research, not an alternate trading engine.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const req = file => require(path.join(process.cwd(), file));
req('test/helpers/require-isolation.cjs')();
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const identity = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-identity.json')));
for (const [file, expected] of Object.entries(identity.paths)) {
  assert.equal(sha(fs.readFileSync(file)), expected, `source changed: ${file}`);
}
const scratch = fs.mkdtempSync('/tmp/sizing-research-reproduction-');
const dotenv = path.join(scratch, 'synthetic.env');
fs.writeFileSync(dotenv, 'ALPACA_API_KEY=synthetic-offline-key\nALPACA_API_SECRET=synthetic-offline-secret\nKRAKEN_API_KEY=synthetic-offline-key\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline-token\n');
process.env.DOTENV_CONFIG_PATH = dotenv;
process.env.PROFILE = 'paper';
const Config = req('foundation/ConfigLoader');
Config.load({ silent: true });
const state = req('core/StateManager').getInstance();
const Executor = req('core/OrderExecutor');
const contracts = req('core/ExitContractManager').getInstance();
const contract = contracts.createExitContract('RSI', { confidence: 0.9 }, { timeframe: '1m' });
const scope = { brokerId: 'alpaca', accountId: 'synthetic-sizing-account', accountIdSource: 'broker',
  assetClass: 'stocks', executionMode: 'paper', timeframe: '1m' };
const history = Array.from({ length: 100 }, (_, i) => ({
  timestamp: Date.UTC(2025, 0, 2, 15) + i * 60000,
  open: 9.9 + i / 1000, high: 10 + i / 1000, low: 9.8 + i / 1000,
  close: 9.95 + i / 1000, volume: 10000,
}));
const fields = ['symbol', 'action', 'sizeUsd', 'orderQuantity', 'quantityUnit', 'currentEquity', 'accountBalance',
  'baseSizeUsd', 'requestedSizeUsd', 'budgetPrice', 'maxPositionSizeUsd', 'absoluteCapSizeUsd',
  'openExposureUsd', 'pendingExposureUsd', 'remainingExposureUsd', 'stockShareRangeBlockReason',
  'confidenceMultiplier', 'sizingMultiplier'];
const snap = plan => Object.fromEntries(fields.map(key => [key, plan[key] ?? null]));
const rows = [];
const emit = row => { rows.push(row); console.log('SIZING_CURRENT ' + JSON.stringify(row)); };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);
const fresh = () => assert.equal(state.initializeFreshState(10000, { source: 'synthetic-sizing-reconciliation' }).success, true);
const orch = multiplier => ({ winnerStrategy: 'RSI', sizingMultiplier: multiplier, exitContract: contract, marketCondition: 'ranging' });
function executor(gate, assetClass = 'stocks') {
  return new Executor({ paperTrading: true, backtestMode: false,
    config: { ...scope, assetClass, brokerId: assetClass === 'crypto' ? 'kraken' : 'alpaca' },
    preOrderEntryGate: gate });
}
async function position(symbol, amount, direction = 'long') {
  const result = await state.openPosition(amount, 100, { ...scope, symbol, orderId: `synthetic-${symbol}`,
    action: direction === 'long' ? 'BUY' : 'SELL_SHORT', direction, entryStrategy: 'RSI', exitContract: contract,
    entryTime: Date.UTC(2025, 0, 2, 15), entryOrderQuantity: amount / 100,
    remainingOrderQuantity: amount / 100, entryOrderQuantityUnit: 'shares', remainingOrderQuantityUnit: 'shares' });
  assert.equal(result.success, true, JSON.stringify(result));
  state.updateLastPrice(symbol, 100);
}
async function order(symbol, amount, appliedAmount = 0) {
  const result = await state.saveBrokerOrder({ clientOrderId: `pending-${symbol}`, orderId: `broker-${symbol}`,
    ...scope, symbol, side: 'buy', requestedQuantity: amount / 100, quantityUnit: 'shares',
    context: { entryPlan: { sizeUsd: amount }, decision: { action: 'BUY' } },
    createdAtMs: Date.UTC(2025, 0, 2, 15), status: 'accepted', settled: false,
    appliedQuantity: appliedAmount / 100, appliedNotional: appliedAmount, appliedFee: 0, receipts: [] });
  assert.equal(result.success, true, JSON.stringify(result));
}
async function capturedEntry(action, confidence, multiplier, seededShort = 0) {
  fresh();
  if (seededShort) await position('TSLA', seededShort, 'short');
  const plans = [];
  const ex = executor(plan => { plans.push(snap(plan)); return { allowed: false, reason: 'synthetic_capture_boundary' }; });
  const result = await ex.executeTrade({ action, confidence }, {}, 10, { volatility: 0.01 }, [], null,
    orch(multiplier), 'MARA', '1m', { priceHistory: history });
  assert.equal(plans.length, 1, JSON.stringify(result));
  assert.equal(state.getTradesBySymbol('MARA').length, 0);
  assert.equal(ex.pendingEntries.size, 0);
  near(plans[0].maxPositionSizeUsd, seededShort ? 450 : 500);
  if (confidence === 100 && multiplier === 2.5) near(plans[0].requestedSizeUsd, 625);
  emit({ kind: 'actual_executeTrade_to_gate', action, confidence, multiplier, seededShort,
    plan: plans[0], outcome: { success: result.success, reason: result.reason },
    requestedAssetPositions: 0, pendingAfter: 0 });
}
async function budgetCase(name, setup, reserved, inFlight, options = {}) {
  fresh();
  const ex = executor(null, options.assetClass);
  await setup(ex);
  const equity = state.getEquity(100);
  const available = state.getAvailableCapital(100);
  const plan = ex._buildEntryPlan({ decision: { action: options.action || 'BUY', confidence: 90 },
    symbol: 'MARA', timeframe: '1m', price: options.price || 10, priceHistory: history,
    positionSize: options.request || 750, currentBalance: available, currentEquity: equity,
    tradeConfidence: 0.9, confidenceMultiplier: 1, orchResult: orch(1), entryVolatility: 0.01,
    absoluteCapPercent: Config.get('entryLogic.sizing.absoluteCapPercent') });
  near(equity, 10000);
  near(available, 10000 - reserved);
  near(plan.openExposureUsd, reserved);
  near(plan.pendingExposureUsd, inFlight);
  near(plan.remainingExposureUsd, Math.max(0, 2500 - reserved - inFlight));
  assert.ok(plan.sizeUsd <= Math.max(0, 2500 - reserved - inFlight) + 1e-8);
  if (options.zeroQuantity) assert.equal(plan.orderQuantity, 0);
  if (options.exactSize !== undefined) near(plan.sizeUsd, options.exactSize);
  emit({ kind: 'seeded_actual_capital_and_plan', name, expectedReserved: reserved,
    expectedInFlight: inFlight, plan: snap(plan), checksPassed: true });
}
(async () => {
  emit({ ...identity, sourceKind: identity.kind, kind: 'identity', effective: {
    base: Config.get('positionSizing.basePositionSize'), maxPosition: Config.get('positionSizing.maxPositionSize'),
    absoluteCap: Config.get('entryLogic.sizing.absoluteCapPercent'), maxTotalExposure: Config.get('positionSizing.maxTotalExposure'),
    dynamic: Config.get('features.enableDynamicSizing'), confidenceSizing: Config.get('internals.confidenceSizing'),
    confluence: Config.get('positionSizing.confluenceMultipliers'), slippage: Config.get('fees.slippage'),
  }, configuration: Config.getReceipt() });
  for (const action of ['BUY', 'SELL_SHORT']) {
    await capturedEntry(action, 75, 1);
    await capturedEntry(action, 100, 2.5);
    await capturedEntry(action, 100, 2.5, 1000);
  }
  await budgetCase('long_reserved', () => position('TSLA', 2200), 2200, 0);
  await budgetCase('short_reserved', () => position('TSLA', 2200, 'short'), 2200, 0);
  await budgetCase('unfilled_order', () => order('TSLA', 2300), 2300, 0);
  await budgetCase('partial_fill_counted_once', async ex => {
    await position('TSLA', 400); await order('TSLA', 2300, 400); ex.pendingEntries.set('TSLA', 2300);
  }, 2300, 0);
  await budgetCase('request_not_yet_order', async ex => {
    await position('TSLA', 2200); ex.pendingEntries.set('NVDA', 200);
  }, 2200, 200);
  await budgetCase('aggregate_fully_reserved', () => position('TSLA', 2500), 2500, 0, { zeroQuantity: true });
  await budgetCase('share_minimum_above_budget', async () => {}, 0, 0, { request: 100, price: 100, zeroQuantity: true });
  await budgetCase('crypto_remaining_fifty', () => order('BTC-USD', 2450), 2450, 0,
    { assetClass: 'crypto', price: 30000, exactSize: 50 });
  const loaded = Object.keys(require.cache).filter(file => file.startsWith(process.cwd() + '/') && !file.includes('/node_modules/'));
  console.log('SIZING_CURRENT_COMPLETE ' + JSON.stringify({ complete: true, observations: rows.length,
    loadedSourceHashes: Object.fromEntries(loaded.map(file => [path.relative(process.cwd(), file), sha(fs.readFileSync(file))])),
    limitations: ['Synthetic inputs; no strategy-generated signal or market replay.',
      'Actual executor entry cases deliberately decline at the explicit gate collaborator; zero entry fills.',
      'Capital cases seed positions/orders through StateManager and invoke the actual planner; no transport lifecycle.',
      'Current working source includes inherited changes; this is not acceptance of every inherited edit.',
      'No live environment, real broker, provider, journal or learned bank is available in isolation.'] }));
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
