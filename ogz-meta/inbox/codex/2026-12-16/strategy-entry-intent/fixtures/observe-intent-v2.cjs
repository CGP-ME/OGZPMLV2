'use strict';

// Production producers, selection, planning and submission with synthetic inputs.
// The router below is a recording test double; it cannot contact a broker.
const fs = require('node:fs');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
fs.writeFileSync(__dirname + '/synthetic.env', 'ALPACA_API_KEY=fixture\nALPACA_API_SECRET=fixture\nKRAKEN_API_KEY=fixture\nKRAKEN_API_SECRET=fixture\nWEBSOCKET_AUTH_TOKEN=fixture\n');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = __dirname + '/synthetic.env';
const Config = require(root + '/foundation/ConfigLoader');
Config.load({ role: 'bot', silent: true });
const { StrategyOrchestrator } = require(root + '/core/StrategyOrchestrator');
const OpeningRangeBreakout = require(root + '/modules/OpeningRangeBreakout');
const Executor = require(root + '/core/OrderExecutor');
const state = require(root + '/core/StateManager').getInstance();
const phase = process.argv[2];
assert.ok(['before', 'after'].includes(phase));
const scope = { symbol: 'NVDA', brokerId: 'alpaca', accountId: 'synthetic-intent',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper', timeframe: '5m' };
const now = Date.UTC(2026, 11, 16, 15);
const history = Array.from({ length: 60 }, (_, i) => ({ ...scope,
  t: now - (60 - i) * 300000, etime: now - (59 - i) * 300000,
  o: 104, h: 106, l: 103, c: 105, v: 100 + i, historyComplete: true }));
const indicators = { rsi: 48, ema20: 104, ema50: 103, atr: 2, trend: 'up' };
const observations = [];

(async () => {
  for (const direction of ['bullish', 'bearish']) {
    assert.equal(state.initializeFreshState(10000, { source: 'synthetic-intent' }).success, true);
    const producer = new OpeningRangeBreakout(() => Config.get('strategies.OpeningRangeBreakout'),
      () => Config.get('exitContracts.OpeningRangeBreakout'));
    producer.openingRange = { low: 98, high: 104 };
    const signal = producer._generateSignal({ direction, gapHigh: 102, gapLow: 101,
      midpoint: 101.5, gapPercent: 0.98, firstCandleLow: 99, firstCandleHigh: 104 }, history.at(-1));
    assert.equal(signal.orderType, 'LIMIT');
    const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
    for (const strategy of [...orchestrator.registeredStrategies]) orchestrator.removeStrategy(strategy.name);
    // Isolate selection from unrelated setup generation; use the real generated signal.
    orchestrator.registerStrategy({ name: 'OpeningRangeBreakout', evaluate: () => ({
      direction: signal.direction, confidence: 0.9, reason: signal.reason,
      signalData: signal, orderTypeHint: signal.orderType, limitPrice: signal.limitPrice,
      exitContractHint: signal.exitContractHint,
    }) });
    const output = orchestrator.evaluate(indicators, [], null, history, {
      ...scope, price: 105,
      mtf: { candleEndTime: now, candles: {}, indicators: {}, confluence: null },
    });
    assert.equal(output.winnerStrategy, 'OpeningRangeBreakout');
    const submitted = [];
    const OrderRouter = require(root + '/core/OrderRouter');
    const AlpacaAdapter = require(root + '/brokers/AlpacaAdapter');
    const limitOwner = {
      _normalizeBrokerName: OrderRouter.prototype._normalizeBrokerName,
      getBrokerForSymbol: () => ({ getBrokerName: () => 'alpaca',
        getLimitPriceRules: (asset, requested) => AlpacaAdapter.prototype.getLimitPriceRules.call(
          { toBrokerSymbol: asset => asset }, asset, requested) }),
    };
    const executor = new Executor({ paperTrading: true, backtestMode: false, config: scope,
      orderRouter: {
        resolveLimitPrice: input => OrderRouter.prototype.resolveLimitPrice.call(limitOwner, input),
        executionOrderOwner: () => ({ available: true }),
        sendOrder: async order => { submitted.push(order); return { success: true, orderId: 'synthetic-' + direction }; },
      } });
    executor._reconcileBrokerExecution = async () => ({ success: false, pending: true });
    const decision = { action: direction === 'bullish' ? 'BUY' : 'SELL_SHORT', confidence: output.confidence,
      decisionId: 'synthetic-' + direction, traceId: 'synthetic-intent', signalId: 'synthetic-' + direction };
    const plan = executor._buildEntryPlan({ decision, symbol: scope.symbol, timeframe: scope.timeframe,
      price: 105, priceHistory: history, positionSize: 100, currentBalance: 10000,
      currentEquity: 10000, tradeConfidence: output.confidence / 100,
      confidenceMultiplier: 1, orchResult: output, entryVolatility: 0.01 });
    await executor._submitBrokerExecution({ decision, symbol: scope.symbol, executionScope: scope,
      entryPlan: plan, traceId: decision.traceId, signalId: decision.signalId }, plan);
    assert.equal(submitted.length, 1);
    if (phase === 'before') assert.equal(submitted[0].type, 'market');
    else {
      assert.equal(submitted[0].type, 'limit');
      assert.equal(Number(submitted[0].price), signal.limitPrice);
      assert.equal(submitted[0].price, plan.limitPriceResolution.limitPriceText);
    }
    observations.push({ direction, producer: { type: signal.orderType, price: signal.limitPrice },
      selected: { orderTypeHint: output.orderTypeHint ?? null, limitPrice: output.limitPrice ?? null },
      plan: { orderType: plan.orderType ?? null, limitPrice: plan.limitPrice ?? null },
      submitted: { type: submitted[0].type, price: submitted[0].price ?? null },
      openPositions: state.get('activeTrades').size });
    orchestrator.stop?.();
  }
  const source = Object.fromEntries(['core/StrategyOrchestrator.js', 'core/OrderExecutor.js', 'modules/OpeningRangeBreakout.js']
    .map(name => [name, crypto.createHash('sha256').update(fs.readFileSync(name)).digest('hex')]));
  console.log('ENTRY_INTENT_RECEIPT ' + JSON.stringify({ phase, source, observations,
    limits: ['Synthetic candles and candidate scheduling; actual ORB level producer, selector, planner and submission.',
      'Recording router test double. No real order, paper fill, pending lifecycle or full strategy replay established.'] }));
  process.exit(0);
})().catch(error => { console.error(error.stack); process.exit(1); });
