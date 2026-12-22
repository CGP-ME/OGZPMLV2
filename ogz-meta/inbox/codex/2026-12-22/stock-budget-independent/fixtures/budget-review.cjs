'use strict';

// Synthetic inputs only. Execute exclusively through scripts/test-isolated.py.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'));
const settingsPath = path.join(root, 'config/settings.json');

const cases = [
  { name: 'minimum_above_budget_long', budget: 50, price: 100 },
  { name: 'minimum_above_budget_short', budget: 50, price: 100, action: 'SELL_SHORT' },
  { name: 'minimum_exact_preslippage_long', budget: 200, price: 100 },
  { name: 'minimum_exact_preslippage_short', budget: 200, price: 100, action: 'SELL_SHORT' },
  { name: 'ordinary_long', budget: 550, price: 100 },
  { name: 'ordinary_short', budget: 550, price: 100, action: 'SELL_SHORT' },
  { name: 'zero_slippage_whole_boundary', budget: 500, price: 100, slippage: 0 },
  { name: 'long_slippage_whole_boundary', budget: 500, price: 100 },
  { name: 'short_slippage_whole_boundary', budget: 500, price: 100, action: 'SELL_SHORT' },
  { name: 'range_disabled_fractional_long', budget: 50, price: 100, rangeEnabled: false },
  { name: 'range_disabled_fractional_short', budget: 50, price: 100, rangeEnabled: false, action: 'SELL_SHORT' },
  { name: 'live_whole_plan_long', budget: 550, price: 100, rangeEnabled: false, mode: 'live', planOnly: true, forceWholeShares: true },
  { name: 'live_plan_no_simulated_slippage', budget: 500, price: 100, slippage: 0.5, mode: 'live', planOnly: true, forceWholeShares: true },
  { name: 'zero_min_too_small', budget: 50, price: 100, minShares: 0 },
  { name: 'absolute_cap', budget: 1000, price: 100, absoluteCap: 0.04 },
  { name: 'position_maximum', budget: 1000, price: 100, maxPositionSize: 0.04 },
  { name: 'share_count_maximum', budget: 900, price: 100, maxShares: 3 },
  { name: 'stock_notional_maximum', budget: 900, price: 100, maxNotional: 350 },
  { name: 'sizing_multiplier_up', budget: 200, price: 100, multiplier: 2 },
  { name: 'sizing_multiplier_down', budget: 400, price: 100, multiplier: 0.25 },
  { name: 'high_valid_slippage_long', budget: 500, price: 100, slippage: 0.5 },
  { name: 'high_valid_slippage_short', budget: 500, price: 100, slippage: 0.5, action: 'SELL_SHORT' },
  { name: 'crypto_long', budget: 500, price: 100, assetClass: 'crypto', brokerId: 'kraken' },
  { name: 'crypto_short', budget: 500, price: 100, assetClass: 'crypto', brokerId: 'kraken', action: 'SELL_SHORT' },
  { name: 'paper_market_long', budget: 500, price: 100, mode: 'paper' },
  { name: 'paper_market_short', budget: 500, price: 100, mode: 'paper', action: 'SELL_SHORT' },
  { name: 'limit_minimum_above_budget', budget: 50, price: 100, limitPrice: 100 },
  { name: 'limit_at_price_long', budget: 500, price: 100, limitPrice: 100, slippage: 0.5 },
  { name: 'limit_at_price_short', budget: 500, price: 100, limitPrice: 100, action: 'SELL_SHORT', slippage: 0.5 },
  { name: 'limit_improved_long', budget: 500, price: 90, limitPrice: 100 },
  { name: 'limit_improved_short', budget: 500, price: 110, limitPrice: 100, action: 'SELL_SHORT' },
  { name: 'limit_pending_long', budget: 500, price: 101, limitPrice: 100, nextOpen: 99 },
  { name: 'limit_pending_short', budget: 500, price: 99, limitPrice: 100, nextOpen: 110, action: 'SELL_SHORT' },
  { name: 'slippage_negative', slippage: -0.01, configOnly: true },
  { name: 'slippage_one', slippage: 1, configOnly: true },
  { name: 'slippage_above_one', slippage: 1.01, configOnly: true },
  { name: 'slippage_near_one', slippage: 0.999, configOnly: true },
];

function hash(file) { return crypto.createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex'); }
function emit(prefix, value) { process.stdout.write(prefix + ' ' + JSON.stringify(value) + '\n'); }

async function child(test) {
  const config = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
  config.features.enableDynamicSizing = false;
  config.positionSizing.basePositionSize = (test.budget ?? 500) / 10000;
  config.positionSizing.maxPositionSize = test.maxPositionSize ?? 0.25;
  config.entryLogic.sizing.absoluteCapPercent = test.absoluteCap ?? 0.25;
  Object.assign(config.entryLogic.sizing.stockShareRange, {
    enabled: test.rangeEnabled ?? true, minShares: test.minShares ?? 2,
    maxShares: test.maxShares ?? 0, maxNotionalUsd: test.maxNotional ?? 5000,
  });
  config.fees.slippage = test.slippage ?? 0.0005;
  for (const profile of Object.values(config.feeProfiles.definitions)) profile.overrides['fees.slippage'] = config.fees.slippage;
  fs.writeFileSync(settingsPath, JSON.stringify(config));
  process.env.PROFILE = test.mode === 'paper' ? 'paper' : 'backtest-all';
  process.env.WEBSOCKET_AUTH_TOKEN = 'synthetic-isolated-budget-probe-only';
  if (test.mode === 'paper') {
    for (const key of ['ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET']) {
      process.env[key] = 'synthetic-isolated-no-network';
    }
  }
  const symbol = test.assetClass === 'crypto' ? 'BTC-USD' : 'SPY';
  const descriptor = { schemaVersion: 1, launchProfile: 'backtest-all',
    identity: { broker: test.brokerId ?? 'alpaca', assetClass: test.assetClass ?? 'stocks',
      tradingPair: symbol, symbols: [symbol], candleTimeframe: '1m' },
    data: { candleFile: '/tmp/synthetic-candles.json' },
    report: { tag: 'independent-budget', outputDir: '/tmp/synthetic-report' },
    state: { stateFile: '/tmp/synthetic-state.json', dataDir: '/tmp/synthetic-data', freshStart: true },
    services: { dashboard: false, notifications: false, sentry: false, webhookOrders: false },
    feeProfile: test.assetClass === 'crypto' ? 'crypto_placeholder' : 'ttp_real' };
  fs.writeFileSync('/tmp/synthetic-candles.json', '[]');
  fs.writeFileSync('/tmp/synthetic-run.json', JSON.stringify(descriptor));
  process.env.BACKTEST_RUN_DESCRIPTOR_PATH = '/tmp/synthetic-run.json';
  if (test.mode === 'paper') delete process.env.BACKTEST_RUN_DESCRIPTOR_PATH;
  const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
  let loaded;
  try { loaded = ConfigLoader.load({ silent: true, loadDotenv: false }); }
  catch (error) {
    emit('CASE_RESULT', { name: test.name, stage: 'configuration', accepted: false, error: error.message });
    if (!test.configOnly) process.exitCode = 1;
    return;
  }
  if (test.configOnly) {
    emit('CASE_RESULT', { name: test.name, stage: 'configuration', accepted: true, slippage: ConfigLoader.get('fees.slippage') });
    return;
  }
  const StateManager = require(path.join(root, 'core/StateManager')).getInstance();
  StateManager.initializeFreshState(10000, { source: 'independent-synthetic-budget-review' });
  const OrderExecutor = require(path.join(root, 'core/OrderExecutor'));
  const OrderRouter = require(path.join(root, 'core/OrderRouter'));
  const orderRouter = new OrderRouter();
  if (test.limitPrice !== undefined) {
    const AlpacaAdapter = require(path.join(root, 'brokers/AlpacaAdapter'));
    const adapter = Object.create(AlpacaAdapter.prototype);
    adapter.placeOrder = () => { throw new Error('External orders prohibited by fixture'); };
    orderRouter.registerBroker(adapter, [symbol]);
  }
  const mode = test.mode ?? 'backtest';
  const recordedEntries = [];
  const executor = new OrderExecutor({
    config: { brokerId: test.brokerId ?? 'alpaca', assetClass: test.assetClass ?? 'stocks',
      accountId: 'independent-synthetic', accountIdSource: 'config', timeframe: '1m',
      executionMode: mode, enableBacktestMode: mode === 'backtest' },
    executionMode: mode, backtestMode: mode === 'backtest', paperTrading: mode === 'paper', backtestFast: true,
    orderRouter,
    runner: { journalBridge: { recordEntry(trade) { recordedEntries.push(structuredClone(trade)); } } },
  });
  let capturedPlan;
  const originalBuild = executor._buildEntryPlan.bind(executor);
  executor._buildEntryPlan = args => { capturedPlan = originalBuild(args); return capturedPlan; };
  const now = test.limitPrice !== undefined ? Date.parse('2026-12-22T15:00:00Z') : Date.now();
  const price = test.price;
  const contract = require(path.join(root, 'core/ExitContractManager')).getInstance().createExitContract('RSI', {}, { timeframe: '1m' });
  const action = test.action ?? 'BUY';
  const decision = { action, confidence: 80, ledgerData: {
    candleTimestamp: now, strategySignals: [{ name: 'RSI', direction: action === 'BUY' ? 'long' : 'short',
      baseConfidence: 0.8, reason: 'synthetic independent budget input' }],
    orchestratorDecision: { winnerStrategy: 'RSI', finalConfidence: 0.8, reason: 'synthetic independent budget input' },
    exitContract: { ...contract, strategyName: 'RSI' },
  } };
  const history = Array.from({ length: 25 }, (_, i) => ({ timestamp: now - (25 - i) * 60000,
    symbol, open: price, high: price * 1.001, low: price * 0.999, close: price, volume: 10000 }));
  const orchResult = { winnerStrategy: 'RSI', sizingMultiplier: test.multiplier ?? 1, exitContract: contract,
    marketCondition: 'ranging', sizingContributors: {}, entryConfirmation: {},
    ...(test.limitPrice !== undefined ? { orderTypeHint: 'LIMIT', limitPrice: test.limitPrice } : {}) };
  if (test.planOnly) {
    const plan = executor._buildEntryPlan({ decision, symbol, timeframe: '1m', price, priceHistory: history,
      positionSize: test.budget, currentBalance: 10000, currentEquity: 10000, tradeConfidence: 0.8,
      confidenceMultiplier: 1, orchResult, entryVolatility: 0, forceWholeShares: test.forceWholeShares });
    emit('CASE_RESULT', { name: test.name, stage: 'planning_only', input: test,
      plan: { orderQuantity: plan.orderQuantity, sizeUsd: plan.sizeUsd, budgetPrice: plan.budgetPrice } });
    return;
  }
  const result = await executor.executeTrade(decision, {}, price, { rsi: 50, volatility: 0 }, [], null,
    orchResult, symbol, '1m',
    { priceHistory: history, executionEventTimeMs: now,
      executionPriceEvidence: { symbol, price, eventTimeMs: now, source: 'synthetic-native-mark' } });
  let reconciliation = null;
  if (test.nextOpen !== undefined) reconciliation = await executor.reconcileBrokerOrders({ symbol,
    candle: { symbol, brokerId: test.brokerId ?? 'alpaca', t: now + 60000, etime: now + 120000,
      timeframe: '1m', o: test.nextOpen, h: Math.max(test.nextOpen, test.limitPrice) + 1,
      l: Math.min(test.nextOpen, test.limitPrice) - 1, c: test.nextOpen, v: 10000 } });
  const trade = [...StateManager.get('activeTrades').values()][0] ?? null;
  const select = p => p ? { baseSizeUsd: p.baseSizeUsd, requestedSizeUsd: p.requestedSizeUsd,
    sizeUsd: p.sizeUsd, orderQuantity: p.orderQuantity, budgetPrice: p.budgetPrice,
    absoluteCapSizeUsd: p.absoluteCapSizeUsd, maxPositionSizeUsd: p.maxPositionSizeUsd,
    stockShareRange: p.stockShareRange, blockReason: p.stockShareRangeBlockReason } : null;
  emit('CASE_RESULT', { name: test.name, stage: 'execution', configFingerprint: loaded.fingerprint,
    input: test, result, reconciliation, plan: select(capturedPlan), trade: trade ? { sizeUsd: trade.sizeUsd,
      size: trade.size, entryPrice: trade.entryPrice, entryOrderQuantity: trade.entryOrderQuantity,
      remainingOrderQuantity: trade.remainingOrderQuantity, entryFee: trade.entryFee,
      ledgerPositionSizing: trade.ledgerData?.positionSizing } : null,
    state: { balance: StateManager.get('balance'), inPosition: StateManager.get('inPosition'),
      count: StateManager.get('activeTrades').size },
    journalCallbackCount: recordedEntries.length, journalSizeUsd: recordedEntries[0]?.sizeUsd });
}

async function main() {
  if (process.argv[2] === '--case') return child(JSON.parse(process.argv[3]));
  const original = fs.readFileSync(settingsPath);
  emit('SOURCE_HASHES', Object.fromEntries(['core/OrderExecutor.js', 'foundation/ConfigLoader.js',
    'core/StateManager.js', 'config/settings.json', 'core/PolicyBuilder.js', 'core/FeeModel.js'].map(p => [p, hash(p)])));
  const selected = process.argv[2] ? cases.filter(c => c.name === process.argv[2]) : cases;
  let failed = 0;
  for (const test of selected) {
    fs.writeFileSync(settingsPath, original);
    const run = spawnSync(process.execPath, [__filename, '--case', JSON.stringify(test)], { encoding: 'utf8', timeout: 30000 });
    process.stdout.write(run.stdout || '');
    process.stderr.write(run.stderr || '');
    if (run.status !== 0) { failed++; emit('FIXTURE_ERROR', { name: test.name, status: run.status, error: run.error?.message }); }
  }
  fs.writeFileSync(settingsPath, original);
  emit('FIXTURE_SUMMARY', { cases: selected.length, fixtureErrors: failed });
  process.exitCode = failed ? 1 : 0;
}
main().catch(error => { console.error(error.stack); process.exitCode = 1; });
