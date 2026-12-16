'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();

const pins = {
  'core/OrderExecutor.js': '0607c6a11264f194230b9c88a6e811195deb56295b2a408f6baca74f23cd9b33',
  'config/settings.json': 'ab36130be536543100fd4cdf1fe65ac73d36f543d900c142cd805323046137f5',
  'foundation/ConfigLoader.js': 'c8343747b7f253bcc9ec051ed9265b0db850070ecb6372862aaacba104b0c52c',
  'core/StateManager.js': '1339368d9e7c2b469fd90c9add92160772880cf2d1c4a1cc07ff98ed5b74ebb7',
};
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
for (const [file, expected] of Object.entries(pins)) assert.equal(hash(path.join(root, file)), expected, file);

process.env.PROFILE = 'paper';
for (const name of ['ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET', 'WEBSOCKET_AUTH_TOKEN']) {
  process.env[name] = 'synthetic-independent-limit-review';
}
const Config = require(path.join(root, 'foundation/ConfigLoader'));
const loaded = Config.load({ role: 'bot', silent: true, loadDotenv: false });
assert.equal(loaded.config.mode.paperTrading, true);
assert.equal(loaded.config.mode.backtest, false);
const State = require(path.join(root, 'core/StateManager')).getInstance();
const OrderExecutor = require(path.join(root, 'core/OrderExecutor'));
const OrderRouter = require(path.join(root, 'core/OrderRouter'));
const AlpacaAdapter = require(path.join(root, 'brokers/AlpacaAdapter'));
const EvalRuleEngine = require(path.join(root, 'core/EvalRuleEngine'));
const ExitContracts = require(path.join(root, 'core/ExitContractManager')).getInstance();
const { subscribeTrace } = require(path.join(root, 'core/TraceSpine'));

const originalNow = Date.now;
let now = Date.parse('2026-12-16T15:30:00Z');
Date.now = () => now;
const scope = { brokerId: 'alpaca', accountId: 'synthetic-limit-account', accountIdSource: 'fixture',
  assetClass: 'stocks', executionMode: 'paper', timeframe: '1m' };
const adapter = new AlpacaAdapter({ mode: 'paper', apiKey: 'synthetic', apiSecret: 'synthetic', accountId: scope.accountId });
const router = new OrderRouter();
router.registerBroker(adapter, ['AAPL']);
const cases = [];
const checks = [];
const observed = [];
const unsubscribe = subscribeTrace(event => observed.push(event));
function check(name, condition, detail) {
  checks.push({ name, passed: !!condition, detail });
  assert.ok(condition, name + ': ' + JSON.stringify(detail));
}
function candle(t, o, h, l, c) {
  return { ...scope, symbol: 'AAPL', timeframe: '1m', t, etime: t + 60000, o, h, l, c, v: 10000, completed: true };
}
function diskPosition() {
  const file = Config.get('paths.stateFile');
  const bytes = fs.readFileSync(file);
  const saved = JSON.parse(bytes);
  return { file: path.relative(root, file), sha256: hash(file),
    activeTrades: saved.activeTrades, brokerOrders: saved.brokerOrders,
    position: saved.position, inPosition: saved.inPosition, realizedPnL: saved.realizedPnL };
}
async function runCase(name, { action, mark, limit = 100, fill = null, confidence = 95, multiplier = null, before = [] }) {
  now += 120000;
  const started = now;
  const reset = State.initializeFreshState(10000, { source: 'independent_synthetic_fixture' });
  check(name + ': synthetic state initialized', reset.success === true, reset.error || null);
  const journalRows = [];
  const notifications = [];
  const tracesFrom = observed.length;
  const ctx = {
    config: { ...scope, enableBacktestMode: false }, candleTimeframe: '1m',
    backtestMode: false, paperTrading: true, backtestFast: false, executionMode: 'paper',
    orderRouter: router,
    evalRuleEngine: new EvalRuleEngine({ config: Config.get('evalRules') }),
    runner: {
      journalBridge: { recordEntry: trade => { journalRows.push(structuredClone(trade)); return { journalRecorded: true }; } },
    },
    notifyTrade: async value => { notifications.push(value); },
    discordNotifier: { notifyTrade: (...value) => { notifications.push(value); } },
  };
  const executor = new OrderExecutor(ctx);
  const entryContract = ExitContracts.createExitContract('OpeningRangeBreakout', {}, { timeframe: '1m', volatility: 0 });
  const selectedMultiplier = multiplier ?? Config.get('positionSizing.confluenceMultipliers')['4'];
  const selected = { winnerStrategy: 'OpeningRangeBreakout', orderTypeHint: 'LIMIT', limitPrice: limit,
    confidence, exitContract: entryContract, sizingMultiplier: selectedMultiplier,
    sizingContributors: { sameDirectionMultiplier: selectedMultiplier, regimeMultiplier: 1, strategyEntryMultiplier: 1 },
    entryConfirmation: { sizingMultiplier: 1 }, marketCondition: 'ranging', signalBreakdown: [],
  };
  const decision = { action, confidence, decisionId: name, traceId: name + ':trace', signalId: name + ':signal' };
  const history = Array.from({ length: 30 }, (_, i) => candle(started - (30 - i) * 60000, mark, mark + 0.2, mark - 0.2, mark));
  const result = await executor.executeTrade(decision, { totalConfidence: confidence }, mark,
    { rsi: 50, macd: { macd: 0, signal: 0, histogram: 0 }, trend: 'ranging', volatility: 0 }, [], null,
    selected, 'AAPL', '1m', { priceHistory: history, executionEventTimeMs: started, marketData: history.at(-1) });
  const order = State.getBrokerOrders().find(item => !item.settled);
  const plan = order?.context.entryPlan || null;
  const planTrace = observed.slice(tracesFrom).find(event => event.event === 'ORDER_PLAN')?.fields || null;
  const atSubmission = { result, availableCapital: State.getAvailableCapital(mark),
    positionCount: State.getState().activeTrades.size, orderCount: State.getBrokerOrders().length };
  const intermediate = [];
  for (const row of before) {
    const bar = candle(started + row.offset, ...row.ohlc);
    now = bar.etime;
    const reconciliation = await executor.reconcileBrokerOrders({ symbol: 'AAPL', candle: bar });
    intermediate.push({ name: row.name, reconciliation, positionCount: State.getState().activeTrades.size,
      availableCapital: State.getAvailableCapital(mark), orderCount: State.getBrokerOrders().length });
    check(name + ': ' + row.name + ' creates no position', State.getState().activeTrades.size === 0, intermediate.at(-1));
  }
  let fillResult = null;
  if (fill) {
    const bar = candle(started + 180000, ...fill);
    now = bar.etime;
    fillResult = await executor.reconcileBrokerOrders({ symbol: 'AAPL', candle: bar });
    const countBeforeReplay = State.getState().tradeCount;
    await executor.reconcileBrokerOrders({ symbol: 'AAPL', candle: bar });
    check(name + ': repeated fill evidence does not duplicate trade', State.getState().tradeCount === countBeforeReplay,
      { before: countBeforeReplay, after: State.getState().tradeCount });
  }
  const trades = [...State.getState().activeTrades.values()];
  const disk = diskPosition();
  check(name + ': actual saved position matches in-memory position',
    JSON.stringify(disk.activeTrades.map(row => [row[1].orderId, row[1].sizeUsd, row[1].entryPrice, row[1].entryOrderQuantity]))
      === JSON.stringify(trades.map(trade => [trade.orderId, trade.sizeUsd, trade.entryPrice, trade.entryOrderQuantity])),
    { diskCount: disk.activeTrades.length, memoryCount: trades.length });
  for (const trade of trades) check(name + ': saved notional equals quantity times actual price',
    Math.abs(trade.sizeUsd - trade.entryOrderQuantity * trade.entryPrice) < 1e-9,
    { sizeUsd: trade.sizeUsd, quantity: trade.entryOrderQuantity, price: trade.entryPrice });
  const entryBudget = plan?.sizeUsd ?? planTrace?.sizeUsd ?? null;
  const cap = 10000 * Config.get('positionSizing.maxPositionSize');
  const receipt = { name, selectedInput: { action, mark, limit, confidence, sizingMultiplier: selectedMultiplier },
    atSubmission, plan, planTrace, intermediate, fillResult, trades, disk,
    comparison: { plannedNotionalUsd: entryBudget, configuredPositionCapUsd: cap,
      actualNotionalUsd: trades.reduce((sum, trade) => sum + trade.sizeUsd, 0),
      exceedsPlannedNotional: trades.some(trade => trade.sizeUsd > entryBudget + 1e-9),
      exceedsConfiguredPositionCap: trades.some(trade => trade.sizeUsd > cap + 1e-9) },
    journalRecorderRows: journalRows.length, notificationRecorderCalls: notifications.length,
    traceEvents: observed.slice(tracesFrom) };
  cases.push(receipt);
  return receipt;
}

(async () => {
  const long = await runCase('long_pending_improvement', { action: 'BUY', mark: 101, fill: [99, 100, 98.5, 99],
    before: [{ name: 'pre_submission_bar', offset: -60000, ohlc: [99, 102, 98, 101] },
      { name: 'later_non_touching_bar', offset: 60000, ohlc: [101, 102, 100.5, 101] }] });
  check('long pending then completed fill', long.atSubmission.positionCount === 0 && long.trades.length === 1, long.comparison);
  const short = await runCase('short_pending_improvement', { action: 'SELL_SHORT', mark: 99, fill: [101, 102, 100.5, 101] });
  check('short pending then completed fill', short.atSubmission.positionCount === 0 && short.trades.length === 1, short.comparison);
  const immediate = await runCase('short_marketable_improvement', { action: 'SELL_SHORT', mark: 101 });
  check('marketable short completes immediately', immediate.atSubmission.result.success === true && immediate.trades.length === 1, immediate.comparison);
  const exact = await runCase('long_touch_at_limit', { action: 'BUY', mark: 101, fill: [101, 102, 99.5, 100] });
  check('non-improved long uses limit', exact.trades.length === 1 && exact.trades[0].entryPrice === 100, exact.comparison);
  const small = await runCase('minimum_shares_exceed_budget', { action: 'BUY', mark: 101, confidence: 50, multiplier: 1 });
  check('minimum share rule does not enlarge the budget', small.trades.length === 0 && small.atSubmission.orderCount === 0 && small.atSubmission.result.success === false, small.atSubmission);
  const loadedSources = Object.fromEntries(Object.keys(require.cache).filter(file => file.startsWith(root + '/')
    && !file.includes('/node_modules/')).sort().map(file => [path.relative(root, file), hash(file)]));
  const summary = { question: 'For a selected simulated LIMIT entry, how can its path from configured dollar budget to saved position fail or cost money in production?',
    sourceHead: 'ee43d4fbbe0e31024996a1b928816b2ab5ac578a', pins, loadedSources,
    configuration: { receipt: Config.getReceipt(), dynamicSizing: Config.get('features.enableDynamicSizing'),
      sizing: Config.get('entryLogic.sizing'), positionSizing: Config.get('positionSizing'), fees: Config.get('fees'), evalRules: Config.get('evalRules') },
    boundaries: ['Actual ConfigLoader, OrderExecutor.executeTrade, OrderRouter plus Alpaca price rules, EvalRuleEngine, PolicyBuilder, StateManager and atomic state save.',
      'Synthetic selected proposal, candle/history data, $10,000 starting equity and regular-session clock. No settings changed.',
      'Journal and notification recorders substitute external reporting only; their successful customer delivery is not tested.',
      'This fixture starts at the selected proposal; upstream strategy selection and natural runtime activation are source-only boundaries.'],
    checks, cases };
  console.log('INDEPENDENT_LIMIT_REVIEW=' + JSON.stringify(summary));
})().catch(error => {
  console.error('INDEPENDENT_LIMIT_REVIEW_FAILURE=' + JSON.stringify({ message: error.message, stack: error.stack, checks, cases }));
  process.exitCode = 1;
}).finally(() => { unsubscribe(); Date.now = originalNow; });
