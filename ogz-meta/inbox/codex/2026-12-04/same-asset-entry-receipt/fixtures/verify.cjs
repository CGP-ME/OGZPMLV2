'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const root = process.cwd();
const req = name => require(path.join(root, name));
req('test/helpers/require-isolation.cjs')();
const variant = process.argv[2];
assert.ok(['before', 'inherited', 'candidate'].includes(variant));
const pin = JSON.parse(fs.readFileSync(path.join(__dirname, 'sources.json')));
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
assert.equal(hash(fs.readFileSync('core/TradingLoop.js')), pin.variants.inherited.sha256);
assert.equal(hash(pin.variants[variant].source), pin.variants[variant].sha256);
fs.writeFileSync('core/TradingLoop.js', pin.variants[variant].source);
for (const [file, versions] of Object.entries(pin.dependencies)) {
  assert.equal(hash(fs.readFileSync(file)), versions.workingSha256);
  if (variant !== 'inherited') {
    assert.equal(hash(versions.committed), versions.committedSha256);
    fs.writeFileSync(file, versions.committed);
  }
}
const scratch = fs.mkdtempSync('/tmp/same-asset-decision-');
const dotenv = path.join(scratch, 'synthetic.env');
fs.writeFileSync(dotenv, 'ALPACA_API_KEY=synthetic-offline-key\nALPACA_API_SECRET=synthetic-offline-secret\nKRAKEN_API_KEY=synthetic-offline-key\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline-token\n');
process.env.DOTENV_CONFIG_PATH = dotenv;
process.env.PROFILE = 'paper';
const config = req('foundation/ConfigLoader');
config.load({ silent: true });
const state = req('core/StateManager').getInstance();
const contracts = req('core/ExitContractManager').getInstance();
const TradingLoop = req('core/TradingLoop');
const scope = { brokerId: 'alpaca', accountId: 'synthetic-account', accountIdSource: 'broker', assetClass: 'stocks', executionMode: 'paper', timeframe: '1m' };
const time = Date.UTC(2025, 0, 2, 15);
const priceHistory = Array.from({ length: 500 }, (_, i) => ({ t: time - (500 - i) * 60000, o: 99, h: 101, l: 98, c: 100, v: 10000 }));
const rows = [];
async function observe(name, { heldDirection = null, incoming = 'buy', heldSymbol = 'TSLA', exit = false, sameInstant = false, occupied = [] } = {}) {
  assert.equal(state.initializeFreshState(10000, { source: 'synthetic-same-asset-decision' }).success, true);
  const held = heldDirection ? { id: 'fixture-position', orderId: 'fixture-position', symbol: heldSymbol,
    action: heldDirection === 'long' ? 'BUY' : 'SELL_SHORT', direction: heldDirection,
    sizeUsd: 500, entryPrice: 100, entryOrderQuantity: 5, remainingOrderQuantity: 5,
    entryOrderQuantityUnit: 'shares', remainingOrderQuantityUnit: 'shares',
    entryTime: sameInstant ? time : time - 60000, ...scope } : null;
  state.set('activeTrades', new Map(held ? [[held.id, held]] : []));
  const receipts = [], broadcasts = [], handoffs = [], diagnostics = [];
  let riskReached = 0, exitChecks = 0;
  const ctx = { config: scope, backtestMode: true, paperTrading: true,
    getSymbolTimeframeContext: () => ({ timeframe: '1m' }),
    strategyOrchestrator: { evaluate: () => ({ direction: incoming, confidence: 90, winnerStrategy: 'RSI', allResults: [] }) },
    orderExecutor: { getOccupiedEntrySymbols: () => new Set([...occupied, ...(held ? [held.symbol] : [])]) },
    executeTrade: async (decision, confidenceData, price, indicators, patterns, unused, orch, symbol, timeframe) => {
      handoffs.push({ action: decision.action, positionEffect: decision.positionEffect, symbol, timeframe, price, tradeId: decision.tradeId });
      return { success: true, reason: 'synthetic-execution-boundary', ...scope };
    },
  };
  const loop = new TradingLoop(ctx);
  loop._dashboardScope = symbol => ({ ...scope, symbol });
  loop._patternScope = symbol => ({ ...scope, symbol });
  loop._gatherData = () => ({ indicators: { rsi: 50, trend: 'ranging' }, patterns: [], regime: { currentRegime: 'ranging' } });
  loop._runTRAI = () => {};
  loop._diag = (stage, fields) => diagnostics.push({ stage, ...fields });
  loop._writeDecisionAutopsy = receipt => receipts.push({ action: receipt.decision.action, blockReason: receipt.decision.blockReason ?? null,
    skipReason: receipt.skipReason, symbol: receipt.symbol, exitEvaluations: receipt.exitEvaluations });
  loop._broadcastDecision = (symbol, price, indicators, patterns, regime, orch, decision) => broadcasts.push({ symbol, action: decision.action, blockReason: decision.blockReason ?? null });
  loop._buildTtpConsistencyExitDecision = () => null;
  loop._getTradeExitContext = symbol => ({ price: 100, indicators: {}, priceHistory, exitTimeframe: '1m', executionScope: { ...scope, symbol } });
  loop._checkRiskAndBuildDecision = () => { riskReached++; return { action: 'HOLD', confidence: 90, blockReason: 'synthetic-risk-boundary' }; };
  contracts.updateMaxProfit = () => {};
  contracts.checkExitConditions = () => { exitChecks++; return { shouldExit: exit, exitReason: exit ? 'synthetic-owned-exit' : null, exitFraction: 1, confidence: 90 }; };
  await loop._analyze('TSLA', `fixture-${name}`, '1m', { priceHistory, marketData: { symbol: 'TSLA', price: 100, timestamp: time, etime: time + 60000 }, executionEventTimeMs: time + 60000 });
  assert.equal(receipts.length, 1);
  assert.equal(broadcasts.length, 1);
  const row = { name, riskReached, exitChecks, receipts, broadcasts, handoffs, entryBlocks: diagnostics.filter(item => item.stage === 'ENTRY_BLOCK') };
  rows.push(row);
  return row;
}
(async () => {
  for (const heldDirection of ['long', 'short']) for (const incoming of ['buy', 'sell']) {
    const row = await observe(`${heldDirection}_${incoming}`, { heldDirection, incoming });
    assert.equal(row.riskReached, variant === 'before' ? 1 : 0);
    assert.equal(row.receipts[0].blockReason, variant === 'before' ? 'synthetic-risk-boundary' : 'asset_already_open');
    assert.equal(row.broadcasts[0].blockReason, row.receipts[0].blockReason);
    assert.equal(row.exitChecks, 1);
    assert.equal(row.handoffs.length, 0);
  }
  for (const incoming of ['buy', 'sell']) {
    assert.equal((await observe(`flat_${incoming}`, { incoming })).riskReached, 1);
    assert.equal((await observe(`other_symbol_${incoming}`, { incoming, heldDirection: 'long', heldSymbol: 'NVDA' })).riskReached, 1);
  }
  for (const heldDirection of ['long', 'short']) {
    const row = await observe(`exit_${heldDirection}`, { heldDirection, incoming: heldDirection === 'long' ? 'sell' : 'buy', exit: true });
    assert.equal(row.riskReached, 0);
    assert.equal(row.handoffs.length, 1);
    assert.equal(row.handoffs[0].action, heldDirection === 'long' ? 'SELL' : 'COVER');
  }
  const simultaneous = await observe('same_instant_opposite', { heldDirection: 'long', incoming: 'sell', sameInstant: true });
  assert.equal(simultaneous.receipts[0].blockReason, 'opposite_entry_same_instant');
  const capacity = await observe('other_assets_at_capacity', { occupied: ['NVDA', 'MARA', 'COIN'] });
  assert.equal(capacity.receipts[0].blockReason, 'max_positions');
  assert.equal(capacity.riskReached, 0);
  console.log('SAME_ASSET_RESULT ' + JSON.stringify({ variant, sourceSha256: pin.variants[variant].sha256, rows }));
  process.exit(0);
})().catch(error => { console.error(error.stack); process.exit(1); });
