'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const crypto = require('crypto');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const pin = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-pin.json'), 'utf8'));
const version = process.argv[2];
assert(['base', 'candidate'].includes(version));
for (const [relative, content] of Object.entries(pin.overlay)) fs.writeFileSync(path.join(root, relative), content);
if (version === 'base') fs.writeFileSync(path.join(root, 'config/settings.json'), pin.baselineConfig);
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
for (const [relative, identity] of Object.entries(pin.manifest)) {
  assert.equal(sha(fs.readFileSync(path.join(root, relative))), version === 'base' && relative === 'config/settings.json'
    ? pin.baselineConfigSha256 : identity.sha256, relative);
}
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
const { buildBacktestWorkerEnv } = require(path.join(root, 'tools/backtest-worker-env'));
const scratch = fs.mkdtempSync('/tmp/fee-legacy-review-');
const dataFile = path.join(scratch, 'btc-usd-15m-test.json');
fs.writeFileSync(dataFile, JSON.stringify([{ time: 1797948000000, open: 100, high: 101, low: 99, close: 100, volume: 1000 }]));

async function main() {
  const rows = [];
  for (const feeProfileName of ['zero', 'crypto_placeholder']) {
    const workerEnv = buildBacktestWorkerEnv({ projectRoot: root, dataFile, feeProfileName,
      stateFile: path.join(scratch, `${feeProfileName}.state.json`), dataDir: path.join(scratch, `${feeProfileName}-data`),
      reportTag: feeProfileName, outputDir: path.join(scratch, `${feeProfileName}-reports`), freshStart: true });
    ConfigLoader._resetForTest();
    const loaded = ConfigLoader.load({ silent: true, loadDotenv: false, runDescriptorPath: workerEnv.BACKTEST_RUN_DESCRIPTOR_PATH });
    assert.deepEqual(loaded.errors, []);
    const manager = require(path.join(root, 'core/StateManager')).getInstance();
    for (const [direction, price, partial] of [['long', 90, false], ['short', 90, false], ['short', 110, false], ['short', 90, true]]) {
      assert.equal(manager.initializeFreshState(10000).success, true);
      const tradeId = `${feeProfileName}-${direction}-${price}-${partial}`;
      const opened = await manager.openPosition(1000, 100, { orderId: tradeId,
        action: direction === 'long' ? 'BUY' : 'SELL_SHORT', direction, entryStrategy: 'EMASMACrossover',
        symbol: 'BTC-USD', brokerId: 'kraken', accountId: 'isolated-legacy-review', assetClass: 'crypto',
        executionMode: 'backtest', timeframe: '15m', entryOrderQuantity: 10, remainingOrderQuantity: 10,
        entryOrderQuantityUnit: 'base', remainingOrderQuantityUnit: 'base',
        exitContract: { useStructuralExits: false, stopLossPercent: -1 } });
      assert.equal(opened.success, true);
      const quantity = partial ? 4 : 10;
      const closed = partial ? await manager.reducePosition(tradeId, 0.4, price, { orderQuantity: quantity })
        : await manager.closePosition(price, false, null, { tradeId, orderQuantity: quantity });
      assert.equal(closed.success, true);
      const rate = feeProfileName === 'zero' ? 0 : 0.005;
      const gross = quantity * (price - 100) * (direction === 'short' ? -1 : 1);
      const entryFee = 1000 * rate;
      const expectedExitFee = quantity * price * rate;
      const expectedRealizedPnL = gross - entryFee - expectedExitFee;
      const observedRealizedPnL = manager.get('realizedPnL');
      const difference = observedRealizedPnL - expectedRealizedPnL;
      const mismatch = Math.abs(difference) > 1e-8;
      assert.equal(mismatch, feeProfileName === 'crypto_placeholder' && direction === 'short');
      rows.push({ feeProfileName, direction, price, partial, quantity, gross, entryFee, expectedExitFee,
        expectedRealizedPnL, observedRealizedPnL, difference, outcome: mismatch ? 'REPRODUCED_PREEXISTING_MISMATCH' : 'MATCH' });
    }
  }
  console.log('LEGACY_FEE_RESULT ' + JSON.stringify({ version, source: version === 'base' ? pin.base : pin.candidate,
    verifiedSourceFiles: Object.keys(pin.manifest).length, rows }));
}
main().then(() => process.exit(0), error => { console.error(error.stack); process.exit(1); });
