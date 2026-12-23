'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const crypto = require('crypto');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const pin = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-pin.json'), 'utf8'));
const [version, scenario] = process.argv.slice(2);
assert(['candidate', 'base'].includes(version));
const sha = value => crypto.createHash('sha256').update(value).digest('hex');

// Restore the reviewed tree only inside the helper's disposable source copy.
for (const [relative, content] of Object.entries(pin.overlay)) {
  fs.writeFileSync(path.join(root, relative), content);
}
if (version === 'base') fs.writeFileSync(path.join(root, 'config/settings.json'), pin.baselineConfig);
for (const [relative, identity] of Object.entries(pin.manifest)) {
  const expected = version === 'base' && relative === 'config/settings.json'
    ? pin.baselineConfigSha256 : identity.sha256;
  assert.equal(sha(fs.readFileSync(path.join(root, relative))), expected, `source pin: ${relative}`);
}

// Deliberately nonfunctional values permit ordinary config validation. No
// adapter or network client is constructed, and helper networking is isolated.
for (const name of ['WEBSOCKET_AUTH_TOKEN', 'ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET']) {
  process.env[name] = `isolated-fee-review-unused-${name}`;
}
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
const { parseArgs } = require(path.join(root, 'tools/single-backtest'));
const workers = require(path.join(root, 'tools/backtest-worker-env'));
const scratch = fs.mkdtempSync('/tmp/fees-review-');
const stockData = path.join(scratch, 'tsla-15m-test.json');
const cryptoData = path.join(scratch, 'btc-usd-15m-test.json');
for (const filename of [stockData, cryptoData]) {
  fs.writeFileSync(filename, JSON.stringify([{ time: 1797948000000, open: 100, high: 101, low: 99, close: 100, volume: 1000 }]));
}
function workerOptions(dataFile, feeProfileName, tag) {
  return { projectRoot: root, dataFile, feeProfileName,
    stateFile: path.join(scratch, `${tag}-state.json`), dataDir: path.join(scratch, `${tag}-data`),
    reportTag: tag, outputDir: path.join(scratch, `${tag}-reports`), freshStart: true };
}
function approx(actual, expected, label) {
  assert(Number.isFinite(actual), `${label} finite: ${actual}`);
  assert(Math.abs(actual - expected) < 1e-8, `${label}: actual ${actual}, expected ${expected}`);
}

async function main() {
  if (scenario === 'invalid') {
    const rejections = [];
    for (const argv of [['--fee-profile'], ['--fee-profile=']]) {
      assert.throws(() => parseArgs(argv));
      rejections.push({ argv, rejected: true });
    }
    for (const [dataFile, feeProfileName] of [[stockData, 'absent-profile'], [cryptoData, 'ttp_real'], [stockData, 'crypto_placeholder']]) {
      let message;
      assert.throws(() => workers.buildBacktestWorkerEnv(workerOptions(dataFile, feeProfileName, feeProfileName)), error => {
        message = error.message; return true;
      });
      rejections.push({ file: path.basename(dataFile), feeProfileName, message });
    }
    console.log('FEE_REVIEW_RESULT ' + JSON.stringify({ version, scenario, verifiedSourceFiles: Object.keys(pin.manifest).length, rejections }));
    return;
  }
  const isCrypto = scenario.startsWith('crypto-');
  let workerReceipt = null;
  let args = null;
  let descriptorPath = null;
  if (scenario !== 'global') {
    const dataFile = isCrypto ? cryptoData : stockData;
    const profileName = scenario.endsWith('-paid') ? (isCrypto ? 'crypto_placeholder' : 'ttp_real')
      : scenario.endsWith('-zero') ? 'zero' : null;
    const argv = ['--data', dataFile, ...(profileName ? ['--fee-profile', profileName] : [])];
    args = parseArgs(argv);
    const workerEnv = workers.buildBacktestWorkerEnv(workerOptions(args.dataFile, args.feeProfileName, scenario));
    workerReceipt = workers.summarizeWorkerEnv(workerEnv);
    descriptorPath = workerEnv.BACKTEST_RUN_DESCRIPTOR_PATH;
    assert.deepEqual(workerReceipt.validation.errors, []);
    assert.equal(workerReceipt.profiles.fee, profileName || 'zero');
  }
  const loaded = ConfigLoader.load({ silent: true, loadDotenv: false, ...(descriptorPath ? { runDescriptorPath: descriptorPath } : {}) });
  assert.deepEqual(loaded.errors, []);
  const fees = ConfigLoader.get('fees');
  const expectedModel = scenario === 'stock-paid' || (version === 'base' && scenario === 'global')
    ? 'per_share_minimum' : 'percent';
  const percentRate = scenario === 'crypto-paid' ? 0.005 : 0;
  assert.equal(fees.model, expectedModel);
  assert.equal(fees.perShare, expectedModel === 'per_share_minimum' ? 0.005 : 0);
  assert.equal(fees.minOrderFee, expectedModel === 'per_share_minimum' ? 0.75 : 0);
  assert.equal(fees.makerFee, percentRate);
  assert.equal(fees.takerFee, percentRate);
  assert.equal(fees.slippage, 0.0005);
  const expectedOrderFee = (quantity, price) => expectedModel === 'per_share_minimum'
    ? Math.max(quantity * 0.005, 0.75) : quantity * price * percentRate;

  const FeeModel = require(path.join(root, 'core/FeeModel'));
  const PnLCalculator = require(path.join(root, 'core/PnLCalculator'));
  const OrderExecutor = require(path.join(root, 'core/OrderExecutor'));
  const manager = require(path.join(root, 'core/StateManager')).getInstance();
  const BacktestRecorder = require(path.join(root, 'core/BacktestRecorder'));
  const BreakEvenManager = require(path.join(root, 'core/exit/BreakEvenManager'));
  const MaxHoldChecker = require(path.join(root, 'core/exit/MaxHoldChecker'));
  const executor = new OrderExecutor({ backtestMode: ConfigLoader.get('mode.backtest'), paperTrading: true });
  const pnlCalculator = new PnLCalculator();
  const rows = [];
  const initialBalance = 100000;
  const entryPrice = 100;
  const timestamp = 1797948000000;

  for (const direction of ['long', 'short']) {
    for (const plan of [{ name: 'one', quantity: 1, exits: [[1, 110]] },
      { name: 'large', quantity: 500, exits: [[500, 90]] },
      { name: 'partial', quantity: 10, exits: [[4, 110], [6, 90]] }]) {
      assert.equal(manager.initializeFreshState(initialBalance).success, true);
      const recorder = new BacktestRecorder({ startingBalance: initialBalance });
      const tradeId = `${version}-${scenario}-${direction}-${plan.name}`;
      const context = {
        orderId: tradeId, action: direction === 'long' ? 'BUY' : 'SELL_SHORT', direction,
        entryStrategy: 'EMASMACrossover', symbol: isCrypto ? 'BTC-USD' : 'TSLA',
        brokerId: isCrypto ? 'kraken' : 'alpaca', accountId: 'isolated-review', assetClass: isCrypto ? 'crypto' : 'stocks',
        executionMode: descriptorPath ? 'backtest' : 'paper', timeframe: '15m',
        entryOrderQuantity: plan.quantity, entryOrderQuantityUnit: isCrypto ? 'base' : 'shares',
        remainingOrderQuantity: plan.quantity, remainingOrderQuantityUnit: isCrypto ? 'base' : 'shares',
        entryTime: timestamp, exitContract: { useStructuralExits: false, stopLossPercent: -1, maxHoldTimeMinutes: 30 },
      };
      const opened = await manager.openPosition(plan.quantity * entryPrice, entryPrice, context);
      assert.equal(opened.success, true, JSON.stringify(opened));
      const openedTrade = manager.get('activeTrades').get(tradeId);
      const entryFee = expectedOrderFee(plan.quantity, entryPrice);
      approx(openedTrade.entryFee, entryFee, 'entry stored fee');
      approx(manager.get('realizedPnL'), -entryFee, 'entry realized debit');
      const expectedThreshold = 2 * entryFee / (plan.quantity * entryPrice) * 100;
      approx(FeeModel.roundTripFeePercentForTrade(openedTrade), expectedThreshold, 'trade fee threshold');
      approx(new BreakEvenManager().getFeeBufferPercent(openedTrade), expectedThreshold, 'break-even fee consumer');
      const holdDecision = new MaxHoldChecker().check(openedTrade, 31, 0.1);
      assert.equal(holdDecision.exitReason, 0.1 > expectedThreshold ? 'max_hold_winner' : 'max_hold_loser');
      const oneExitPnl = pnlCalculator.calculateNetPnL(entryPrice, 110, plan.quantity, direction);
      approx(oneExitPnl.fees, entryFee + expectedOrderFee(plan.quantity, 110), 'PnLCalculator fees');
      approx(executor._calculateRoundTripFees({ entryNotionalUsd: plan.quantity * entryPrice,
        exitNotionalUsd: plan.quantity * 110, entryQuantity: plan.quantity, exitQuantity: plan.quantity }), oneExitPnl.fees, 'OrderExecutor round-trip consumer');

      let gross = 0;
      let exitFees = 0;
      const fills = [];
      for (const [index, [quantity, price]] of plan.exits.entries()) {
        const before = manager.get('activeTrades').get(tradeId);
        const remaining = before.remainingOrderQuantity;
        const intentId = `${tradeId}-intent-${index}`;
        const eventTimeMs = timestamp + (index + 1) * 900000;
        const reserved = await manager.reserveExitSlot(tradeId, intentId, {
          sourceEventId: `${tradeId}-event-${index}`, submittedAtMs: eventTimeMs,
          exitFraction: quantity / remaining, targetQuantity: quantity,
        });
        assert.equal(reserved.reserved, true, JSON.stringify(reserved));
        const accepted = await manager.markExitSlotAccepted(tradeId, intentId, { brokerOrderId: `${tradeId}-fill-${index}`, acceptedAtMs: eventTimeMs });
        assert.equal(accepted.accepted, true);
        const exitIntent = manager.get('activeTrades').get(tradeId).pendingExitIntent;
        const exitPlan = { tradeId, action: direction === 'long' ? 'SELL' : 'COVER', remainingOrderQuantity: remaining,
          orderQuantity: quantity, quantityUnit: context.entryOrderQuantityUnit, executionMode: context.executionMode, exitReason: 'take_profit' };
        const exitFee = executor._calculateOrderFee({ notionalUsd: quantity * price, orderQuantity: quantity, side: 'exit' });
        approx(exitFee, expectedOrderFee(quantity, price), 'OrderExecutor exit fee');
        const fill = executor._buildExecutionFill({ exitPlan, executedExitPlan: exitPlan,
          tradeResult: { orderId: `${tradeId}-fill-${index}` }, fillPrice: price, fee: exitFee,
          exitIntent, confirmedAtMs: eventTimeMs, eventTimeMs, simulated: true });
        const applied = await manager.applyFill(fill);
        assert.equal(applied.success, true, JSON.stringify(applied));
        // Same economic fields supplied by OrderExecutor's long/short recorder calls.
        recorder.recordTrade({ ...before, tradeId, direction, action: exitPlan.action,
          positionEffect: fill.positionEffect, entryPrice, exitPrice: price,
          entryTime: timestamp, exitTime: eventTimeMs, entryOrderQuantity: plan.quantity,
          remainingOrderQuantityBeforeExit: remaining, closedOrderQuantity: quantity,
          exitOrderQuantity: quantity, exitOrderQuantityUnit: context.entryOrderQuantityUnit,
          quantityUnit: context.entryOrderQuantityUnit, entryOrderFeeDollars: openedTrade.entryFee,
          exitFeeDollars: exitFee, isPartialClose: quantity < remaining, partialFraction: quantity / remaining,
          strategyName: context.entryStrategy, exitReason: 'take_profit' });
        gross += quantity * (price - entryPrice) * (direction === 'long' ? 1 : -1);
        exitFees += exitFee;
        fills.push({ quantity, price, fee: exitFee, fillId: fill.fillId, applied: applied.success,
          realizedPnL: manager.get('realizedPnL') });
      }
      const expectedNet = gross - entryFee - exitFees;
      const closed = manager.get('closedTrades');
      assert.equal(manager.get('activeTrades').size, 0);
      assert.equal(closed.length, 1);
      approx(manager.get('realizedPnL'), expectedNet, 'account realized PnL');
      approx(manager.getEquity(), initialBalance + expectedNet, 'account equity');
      approx(closed[0].netPnlDollars, expectedNet, 'closed position net');
      const report = recorder.getSummary();
      assert.equal(report.totalTrades, 1, JSON.stringify(report));
      approx(report.totalFeesPaid, entryFee + exitFees, 'recorder total fees');
      approx(report.netPnlDollars, expectedNet, 'recorder net PnL');
      approx(report.finalBalance, initialBalance + expectedNet, 'recorder final balance');
      rows.push({ direction, plan: plan.name, quantity: plan.quantity, entryFee, exitFees,
        gross, net: expectedNet, equity: manager.getEquity(), thresholdPercent: expectedThreshold,
        maxHoldClassification: holdDecision.exitReason, fills, report: { totalTrades: report.totalTrades,
          totalExitEvents: report.totalExitEvents, totalFeesPaid: report.totalFeesPaid, netPnlDollars: report.netPnlDollars } });
    }
  }
  const loadedSources = Object.keys(require.cache).filter(filename => filename.startsWith(root + path.sep)
    && !filename.includes(`${path.sep}node_modules${path.sep}`) && filename !== __filename);
  const loadedIdentities = loadedSources.map(filename => {
    const relative = path.relative(root, filename);
    assert(pin.manifest[relative], `unidentified loaded source: ${relative}`);
    return { file: relative, sha256: sha(fs.readFileSync(filename)) };
  });
  console.log('FEE_REVIEW_RESULT ' + JSON.stringify({ version, scenario, source: version === 'base' ? pin.base : pin.candidate,
    verifiedSourceFiles: Object.keys(pin.manifest).length, settingsSha256: sha(fs.readFileSync(path.join(root, 'config/settings.json'))),
    args, fees, feeSources: Object.fromEntries(Object.keys(fees).map(key => [key, ConfigLoader.getSource(`fees.${key}`)])),
    configuration: { fingerprint: loaded.fingerprint, launchProfile: loaded.config.mode.launchProfile,
      executionMode: loaded.config.mode.execution, broker: loaded.config.execution.broker, assetClass: loaded.config.execution.assetClass },
    workerReceipt, loadedIdentities, rows }));
}

main().then(() => process.exit(0), error => { console.error(error.stack); process.exit(1); });
