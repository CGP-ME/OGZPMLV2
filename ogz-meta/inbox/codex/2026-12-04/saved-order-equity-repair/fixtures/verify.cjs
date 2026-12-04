'use strict';
// Actual production methods, synthetic transport, disposable isolation only.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const req = file => require(path.join(process.cwd(), file));
req('test/helpers/require-isolation.cjs')();
const sources = JSON.parse(fs.readFileSync(path.join(__dirname, 'sources.json')));
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
for (const [file, expected] of Object.entries(sources.common)) {
  assert.equal(hash(fs.readFileSync(file)), expected, `common source drift: ${file}`);
}
assert.equal(hash(fs.readFileSync('core/OrderExecutor.js')), sources.snapshotSha256);
for (const variant of Object.values(sources.variants)) assert.equal(hash(variant.source), variant.sha256);
const candidateTree = process.argv.includes('--candidate-tree');
if (candidateTree) {
  for (const [file, version] of Object.entries(sources.candidateBaseSources)) {
    assert.equal(hash(fs.readFileSync(file)), version.snapshotSha256, `candidate dependency drift: ${file}`);
    assert.equal(hash(version.source), version.sha256);
    fs.writeFileSync(file, version.source);
  }
}
const scratch = fs.mkdtempSync('/tmp/entry-budget-verification-');
const dotenv = path.join(scratch, 'synthetic.env');
fs.writeFileSync(dotenv, 'ALPACA_API_KEY=synthetic-offline-key\nALPACA_API_SECRET=synthetic-offline-secret\nKRAKEN_API_KEY=synthetic-offline-key\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline-token\n');
process.env.DOTENV_CONFIG_PATH = dotenv;
process.env.PROFILE = 'paper';
const config = req('foundation/ConfigLoader');
config.load({ silent: true });
const state = req('core/StateManager').getInstance();
const contracts = req('core/ExitContractManager').getInstance();
const exitContract = contracts.createExitContract('RSI', { confidence: 0.9 }, { timeframe: '1m' });
const priceHistory = Array.from({ length: 100 }, (_, i) => ({
  timestamp: Date.UTC(2025, 0, 2, 15) + i * 60000,
  open: 99 + i / 100, high: 100 + i / 100, low: 98 + i / 100,
  close: 99.5 + i / 100, volume: 10000,
}));
const scope = { brokerId: 'alpaca', accountId: 'synthetic-account', accountIdSource: 'broker',
  assetClass: 'stocks', executionMode: 'paper', timeframe: '1m' };
const orch = { winnerStrategy: 'RSI', sizingMultiplier: 1, exitContract, marketCondition: 'ranging' };
const records = [];
async function position({ symbol, size, direction = 'long', mark = 100 }) {
  const action = direction === 'long' ? 'BUY' : 'SELL_SHORT';
  const result = await state.openPosition(size, 100, { ...scope, symbol, orderId: `position-${symbol}`,
    action, direction, entryStrategy: 'RSI', exitContract,
    entryTime: Date.UTC(2025, 0, 2, 15), entryOrderQuantity: size / 100,
    remainingOrderQuantity: size / 100, entryOrderQuantityUnit: 'shares', remainingOrderQuantityUnit: 'shares' });
  assert.equal(result.success, true, JSON.stringify(result));
  state.updateLastPrice(symbol, mark);
}
async function savedOrderHandoff(writer, reader, action, existing = false) {
  assert.equal(state.initializeFreshState(10000, { source: 'saved-order-equity-repair' }).success, true);
  if (existing) await position({ symbol: 'NVDA', size: 1000 });
  const loadExecutor = version => {
    const file = path.join(process.cwd(), 'core/OrderExecutor.js');
    fs.writeFileSync(file, sources.variants[version].source);
    delete require.cache[require.resolve(file)];
    return require(file);
  };
  let filled = false;
  const orderRouter = {
    executionOrderOwner: () => ({ available: true }), normalizeSymbol: symbol => symbol,
    sendOrder: async () => ({ success: true, orderId: 'synthetic-handoff-order' }),
    getExecutionOrder: async order => ({ available: true, clientOrderId: order.clientOrderId,
      orderId: order.orderId, symbol: order.symbol, side: order.side,
      brokerId: order.brokerId, accountId: order.accountId, orderQuantity: order.requestedQuantity,
      filledAmount: filled ? order.requestedQuantity : 0,
      filledNotional: filled ? order.requestedQuantity * 10 : 0,
      status: filled ? 'filled' : 'accepted', terminal: filled, replacedBy: null,
      eventTimeMs: Date.UTC(2025, 0, 2, 15), observedAtMs: Date.UTC(2025, 0, 2, 15),
      evidenceSource: 'synthetic-offline-router', brokerFee: 0, feeSource: 'synthetic-offline-router' }),
  };
  const ctx = { paperTrading: false, backtestMode: false, backtestFast: true, executionMode: 'live',
    config: { ...scope, executionMode: 'live' }, orderRouter,
    preOrderEntryGate: async () => ({ allowed: true }) };
  const Writer = loadExecutor(writer);
  const original = new Writer(ctx);
  const equityBefore = state.getEquity(10);
  const availableBefore = state.getAvailableCapital(10);
  const submitted = await original.executeTrade({ action, confidence: 90, ledgerData: { candleTimestamp: Date.UTC(2025, 0, 2, 15),
      strategySignals: [{ name: 'RSI', direction: action === 'BUY' ? 'long' : 'short', baseConfidence: 0.9, reason: 'synthetic fixture' }],
      orchestratorDecision: { winnerStrategy: 'RSI', finalConfidence: 0.9, reason: 'synthetic fixture' }, exitContract } }, {}, 10,
    { volatility: 0.01 }, [], null, orch, 'TSLA', '1m', { priceHistory });
  const saved = state.getBrokerOrders()[0];
  assert.equal(submitted.orderAccepted, true);
  assert.equal(saved.appliedQuantity, 0);
  const persistedContext = JSON.parse(JSON.stringify(saved.context));
  filled = true;
  const Reader = loadExecutor(reader);
  const resumed = new Reader(ctx);
  const reconciliation = await resumed.reconcileBrokerOrders({ symbol: 'TSLA' });
  const after = state.getBrokerOrders()[0];
  const trades = state.getTradesBySymbol('TSLA');
  const expectFailure = writer === 'committed' && reader === 'before';
  if (expectFailure) {
    assert.equal(trades.length, 0);
    assert.equal(after.appliedQuantity, 0);
    assert.equal(after.settled, false);
    assert.match(after.lastEvidenceError, /toFixed/);
  } else {
    assert.equal(trades.length, 1);
    assert.equal(trades[0].remainingOrderQuantity, saved.requestedQuantity);
    assert.equal(trades[0].sizeUsd, saved.requestedQuantity * 10);
    assert.equal(after.appliedQuantity, saved.requestedQuantity);
    assert.equal(after.settled, true);
    if (reader === 'candidate' || reader === 'working') {
      assert.equal(trades[0].decisionLedger.positionSizing.accountEquity, equityBefore);
      assert.equal(trades[0].decisionLedger.positionSizing.finalPercent, saved.requestedQuantity * 10 / equityBefore);
      assert.equal(trades[0].decisionLedger.positionSizing.accountBalance, availableBefore);
    }
    // Repeated broker polling must not apply the same fill twice.
    await resumed.reconcileBrokerOrders({ symbol: 'TSLA' });
    assert.equal(state.getTradesBySymbol('TSLA').length, 1);
    assert.equal(state.getTradesBySymbol('TSLA')[0].remainingOrderQuantity, saved.requestedQuantity);
  }
  const row = { writer, reader, action, existing, equityBefore, availableBefore, expectedFailure: expectFailure,
    savedTopLevelEquity: persistedContext.currentEquity ?? null,
    savedPlanEquity: persistedContext.entryPlan.currentEquity, requestedQuantity: saved.requestedQuantity,
    reconciliation, positions: trades.map(x => ({ symbol: x.symbol, direction: x.direction,
      sizeUsd: x.sizeUsd, remainingOrderQuantity: x.remainingOrderQuantity, sizing: x.decisionLedger.positionSizing })),
    orderAfter: { appliedQuantity: after.appliedQuantity, settled: after.settled,
      lastEvidenceIssue: after.lastEvidenceIssue ?? null, lastEvidenceError: after.lastEvidenceError ?? null } };
  records.push(row);
  console.log('EQUITY_RECEIPT ' + JSON.stringify(row));
}

(async () => {
  console.log('EQUITY_IDENTITY ' + JSON.stringify({ head: sources.head, candidateTree, common: candidateTree ? Object.fromEntries(Object.entries(sources.candidateBaseSources).map(([k,v])=>[k,v.sha256])) : sources.common,
    variants: Object.fromEntries(Object.entries(sources.variants).map(([k,v]) => [k, v.sha256])) }));
  for (const action of ['BUY', 'SELL_SHORT']) {
    for (const [writer, reader] of (candidateTree ? [['committed','candidate'], ['candidate','candidate']] : [
      ['committed','committed'], ['before','before'], ['committed','before'],
      ['committed','candidate'], ['candidate','candidate'], ['candidate','committed'],
      ['before','candidate'], ['committed','working'], ['working','working'], ['working','committed'],
    ])) await savedOrderHandoff(writer, reader, action);
    await savedOrderHandoff('committed', 'candidate', action, true);
    if (!candidateTree) await savedOrderHandoff('before', 'working', action, true);
  }
  console.log('EQUITY_COMPLETE ' + JSON.stringify({ complete: true, candidateTree, records: records.length,
    expectedBaselineFailures: records.filter(x=>x.expectedFailure).length,
    limitation: 'Actual saved order and local fill accounting with synthetic broker replies; no OS restart, network, journal transport or live activation.' }));
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
