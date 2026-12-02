'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const req = p => require(path.join(process.cwd(), p));
req('test/helpers/require-isolation.cjs')();
const scratch = fs.mkdtempSync('/tmp/asset-occupancy-');
const dotenv = path.join(scratch, 'inert.env');
fs.writeFileSync(dotenv, 'ALPACA_API_KEY=synthetic-offline-key\nALPACA_API_SECRET=synthetic-offline-secret\nKRAKEN_API_KEY=synthetic-offline-key\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline-token\n');
process.env.DOTENV_CONFIG_PATH = dotenv;
process.env.PROFILE = 'paper';
req('foundation/ConfigLoader').load({ silent: true });
const state = req('core/StateManager').getInstance();
const OrderExecutor = req('core/OrderExecutor');
const executor = new OrderExecutor({});
const original = JSON.parse(fs.readFileSync(path.join(__dirname, 'before-guard.json'), 'utf8'));
const before = new Function('stateManager', `return ({${original.method}})._sameSymbolHedgeBlock`)(state);
const receipts = [];
(async () => {
  for (const direction of ['long', 'short']) {
    assert.equal(state.initializeFreshState(10000, { source: 'synthetic-occupancy' }).success, true);
    const id = `synthetic-${direction}`;
    const context = { brokerId: 'alpaca', accountId: 'synthetic-account', accountIdSource: 'broker',
      assetClass: 'stocks', executionMode: 'paper', symbol: 'TSLA', timeframe: '1m', orderId: id,
      action: direction === 'long' ? 'BUY' : 'SELL_SHORT', direction, entryStrategy: 'synthetic-owner',
      exitContract: { strategyName: 'synthetic-owner', useStructuralExits: false, stopLossPercent: -2, takeProfitPercent: 3 },
      entryTime: Date.UTC(2025, 0, 2, 15), entryOrderQuantity: 10, remainingOrderQuantity: 10,
      entryOrderQuantityUnit: 'shares', remainingOrderQuantityUnit: 'shares' };
    assert.equal((await state.openPosition(1000, 100, context)).success, true);
    for (const action of ['BUY', 'SELL_SHORT']) {
      const previous = before.call(executor, action, 'TSLA');
      const current = executor._sameSymbolHedgeBlock(action, 'TSLA');
      assert.equal(current.reason, 'asset_already_open');
      assert.equal(current.existingTradeId, id);
      assert.equal(current.existingDirection, direction);
      assert.equal(previous === null, action === context.action);
      receipts.push({ direction, action, before: previous, after: current });
    }
    for (const action of ['SELL', 'COVER']) assert.equal(executor._sameSymbolHedgeBlock(action, 'TSLA'), null);
    for (const action of ['BUY', 'SELL_SHORT']) assert.equal(executor._sameSymbolHedgeBlock(action, 'NVDA'), null);
    receipts.push({ direction, exitsUnaffected: true, differentAssetEligible: true });
  }
  console.log('ASSET_OCCUPANCY_RECEIPT ' + JSON.stringify({ base: original.base, receipts }));
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
