'use strict';

// Diagnostic: real current modules, synthetic positions, mandatory isolation.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
const pin = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-pin.json')));
for (const [file, expected] of Object.entries(pin.workingHashes)) {
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'), expected, file);
}
require(root + '/test/fixtures/canonical-config-snapshot')();
const Config = require(root + '/foundation/ConfigLoader');
const { StateManager } = require(root + '/core/StateManager');
const Executor = require(root + '/core/OrderExecutor');
const Policy = require(root + '/core/PolicyBuilder');
const exits = require(root + '/core/ExitContractManager').getInstance();
const executor = new Executor({ paperTrading: true, backtestMode: false });

function measure(state, callerPrice) {
  const equity = state.getEquity(callerPrice);
  const available = state.getAvailableCapital(callerPrice);
  return {
    callerPrice, equity, available,
    integrity: structuredClone(state.get('equityIntegrity')),
    dashboardPricing: state._getDashboardPricingStatus(),
  };
}

async function main() {
  const observations = [];
  for (const direction of ['long', 'short']) {
    const state = new StateManager();
    const initialized = state.initializeFreshState(1000, { source: 'synthetic-equity-diagnostic' });
    assert.equal(initialized.success, true);
    const now = Date.now();
    const exitContract = exits.createExitContract('BreakRetest', { confidence: 0.8 },
      { timeframe: '5m', volatility: 0.5 });
    const frozenExitPolicy = Policy.buildForTrade({
      strategyName: 'BreakRetest', configuration: Config.getReceipt(), exitContract,
      nowMs: now, volatility: 0.5, confidence: 0.8, marketCondition: 'trending', entryDirection: direction,
    });
    const id = 'synthetic-equity-' + direction;
    const opened = await state.openPosition(100, 100, {
      orderId: id, symbol: 'AAA', action: direction === 'long' ? 'BUY' : 'SELL_SHORT', direction,
      brokerId: 'alpaca', accountId: 'synthetic-equity-account', accountIdSource: 'fixture',
      assetClass: 'stocks', executionMode: 'paper', timeframe: '5m',
      confidence: 80, traceId: id + '-trace', signalId: id + '-signal', decisionId: id + '-decision',
      entryStrategy: 'BreakRetest', executionRoute: 'simulated', executionVenue: 'alpaca',
      entryOrderQuantity: 1, remainingOrderQuantity: 1,
      entryOrderQuantityUnit: 'shares', remainingOrderQuantityUnit: 'shares',
      exitContract, frozenExitPolicy,
    });
    assert.equal(opened.success, true, JSON.stringify(opened));
    assert.equal(state.getLastPrice('AAA'), null);
    const baseEquity = state.get('initialBalance') + state.get('realizedPnL');
    const missing = [100, 500, 50000].map(price => measure(state, price));
    const sign = direction === 'long' ? 1 : -1;
    assert.equal(missing[2].equity, baseEquity + sign * 49900);
    assert.equal(missing[2].integrity.status, 'trusted');
    assert.equal(missing[2].dashboardPricing.pnlStatus, 'unpriced_open_position');
    assert.equal(state.updateLastPrice('BBB', 50000, now), true);
    const otherSymbolMark = measure(state, 50000);
    assert.equal(otherSymbolMark.equity, missing[2].equity);
    assert.equal(state.save().success, true);
    const reloaded = new StateManager();
    assert.equal(reloaded.get('activeTrades').size, 1);
    assert.equal(reloaded.getLastPrice('AAA'), null);
    const afterReload = measure(reloaded, 50000);
    assert.equal(afterReload.equity, missing[2].equity);
    assert.equal(afterReload.integrity.status, 'trusted');
    assert.equal(reloaded.updateLastPrice('AAA', 101, now + 1), true);
    const ownMarkControl = measure(reloaded, 50000);
    assert.equal(ownMarkControl.equity, baseEquity + sign);
    const futureAccepted = reloaded.updateLastPrice('AAA', 400, now + 600000);
    const currentCorrectionAccepted = reloaded.updateLastPrice('AAA', 101, now + 2);
    const futureValuation = measure(reloaded, 101);
    const executionEvidence = executor._simulatedPriceEvidence(
      reloaded.getLastPriceObservation('AAA'), 'AAA', 400, now + 2);
    assert.equal(futureAccepted, true);
    assert.equal(currentCorrectionAccepted, false);
    assert.equal(executionEvidence.reason, 'execution_price_in_future');
    observations.push({ direction, initialBalance: 1000, baseEquity,
      entryFee: reloaded.get('activeTrades').get(id).entryFee,
      missing, otherSymbolMark, afterReload, ownMarkControl,
      futureAccepted, currentCorrectionAccepted, futureValuation, executionEvidence });
  }
  fs.writeSync(1, '\nEQUITY_PACKET_RESULT ' + JSON.stringify({
    sourceHead: pin.head, workingHashes: pin.workingHashes,
    proof: 'Real constructors, position opening, valuation, save/load, pricing status and execution-price validation; synthetic inputs in isolation.',
    limitations: ['No full entry sizing/order dispatch.', 'No live-account incident or broker/network evidence.',
      'No reproduction of candle overwrite, pending-order session handling, startup, socket or MTF claims.'],
    observations,
  }) + '\n');
}

main().then(() => process.exit(0)).catch(error => { console.error(error.stack); process.exit(1); });
