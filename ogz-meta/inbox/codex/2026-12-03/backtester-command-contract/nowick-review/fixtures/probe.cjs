'use strict';
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const assert = require('assert/strict');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
const records = [];
const record = (name, value) => {
  records.push({ name, ...value });
  console.log('REVIEW_OBSERVATION ' + JSON.stringify(records.at(-1)));
};

// Deliberate fixture market geometry, not trading settings or indicator authority.
// The falling sequence is the exact price reflection of the rising sequence.
const centers = [100, 104, 102, 106, 104, 108, 106, 110, 108, 112,
  110, 114, 112, 116, 114, 118, 116, 120, 118, 122];
function market(direction) {
  const candles = centers.map(center => ({ o: center - 0.25, h: center + 2,
    l: center - 2, c: center + 0.25 }));
  candles.push({ o: 121, h: 124, l: 121, c: 123 });
  candles.push({ o: 122, h: 125, l: 122, c: 124 });
  candles.push({ o: 122, h: 124, l: 120, c: 123 });
  return candles.map((candle, index) => ({
    ...(direction === 'buy' ? candle : { o: 250 - candle.o, h: 250 - candle.l,
      l: 250 - candle.h, c: 250 - candle.c }),
    v: 1000, t: 1700000000000 + index * 900000, symbol: 'TSLA', timeframe: '15m',
  }));
}

// Use the existing descriptor consumer to select the credential-free offline
// profile. No ambient env behavior or canonical files are changed by the probe.
const dataFile = path.join(__dirname, 'alpaca-tsla-15m-review.json');
fs.writeFileSync(dataFile, JSON.stringify(market('buy')) + '\n');
const { buildBacktestRunDescriptor } = require(path.join(root, 'tools/backtest-worker-env'));
const descriptor = buildBacktestRunDescriptor({ projectRoot: root, dataFile,
  stateFile: path.join(__dirname, 'account.json'), dataDir: path.join(__dirname, 'state'),
  reportTag: 'independent-nowick-method-review', outputDir: path.join(__dirname, 'output'),
  profileName: 'current-eval', feeProfileName: 'ttp_real', freshStart: true, overrides: {},
});
const descriptorPath = path.join(__dirname, 'run.json');
fs.writeFileSync(descriptorPath, JSON.stringify(descriptor) + '\n');
ConfigLoader.load({ silent: true, loadDotenv: false, runDescriptorPath: descriptorPath });
const { StrategyOrchestrator } = require(path.join(root, 'core/StrategyOrchestrator'));
const TradingLoop = require(path.join(root, 'core/TradingLoop'));
const OrderExecutor = require(path.join(root, 'core/OrderExecutor'));
const stateManager = require(path.join(root, 'core/StateManager')).getInstance();

async function checkDirection(direction) {
  stateManager.state.activeTrades = new Map();
  const scope = { symbol: 'TSLA', brokerId: 'alpaca', accountId: 'fixture-review',
    accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'backtest', timeframe: '15m' };
  const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '15m' });
  const registered = orchestrator.registeredStrategies.find(item => item.name === 'NoWickImbalance');
  assert(registered, 'real NoWick registration exists');
  // Limit this review fixture to the real NoWick registration. No strategy method,
  // selection rule, exit contract, config getter or sizing policy is substituted.
  orchestrator.registeredStrategies = [registered];
  orchestrator.strategies = [registered];
  orchestrator.builtinStrategies = new Set([registered]);
  const calls = [];
  const traces = [];
  const indicators = { atr: 2, rsi: 50, volatility: 2, trend: direction === 'buy' ? 'up' : 'down' };
  const regime = { currentRegime: direction === 'buy' ? 'uptrend' : 'downtrend', confidence: 1 };
  const ctx = {
    backtestMode: true, paperTrading: false, config: { ...scope, enableBacktestMode: true },
    candleTimeframe: '15m', strategyOrchestrator: orchestrator,
    getSymbolTimeframeContext: (_symbol, timeframe) => ({ timeframe }),
    executeTrade: async (...args) => {
      calls.push(args);
      return { success: false, reason: 'fixture_observed_handoff', orderAccepted: false,
        stateMutationSucceeded: false };
    },
  };
  const loop = new TradingLoop(ctx);
  // Input producers and observational sinks are fixture boundaries; _analyze,
  // real registered strategy, selector, decision and handoff remain production.
  loop._gatherData = () => ({ indicators, patterns: [], regime });
  loop._dashboardScope = () => scope;
  loop._patternScope = () => scope;
  loop._runTRAI = () => {};
  loop._writeDecisionAutopsy = value => traces.push(value);
  loop._broadcastDecision = () => {};
  loop._broadcastAndReturn = () => {};
  loop._broadcastGateEvent = () => {};
  const candles = market(direction);
  for (let count = 20; count <= 23; count += 1) {
    const history = candles.slice(0, count);
    const latest = history.at(-1);
    const decisionInput = { priceHistory: history, indicators,
      marketData: { ...latest, price: latest.c, timestamp: latest.t, etime: latest.t + 900000 },
      mtf: null };
    await loop.analyzeAndTrade('TSLA', `review-${direction}-${count}`, '15m', decisionInput);
    const pending = orchestrator.noWickModule.scopedState.get('TSLA:15M')?.pendingLevels || [];
    record(`${direction}-bar-${count}`, { pending: pending.map(level => level.level),
      handoffs: calls.length, winner: orchestrator.lastEvaluation.winnerStrategy || null,
      emittedDirection: orchestrator.lastEvaluation.direction || null });
    if (count === 22) assert.equal(pending.length, 2, 'two real formations await retrace');
  }
  assert.equal(calls.length, 1, 'one handoff on simultaneous retrace');
  const [decision, , price, , , , result, symbol, timeframe, input] = calls[0];
  assert.equal(decision.action, direction === 'buy' ? 'BUY' : 'SELL_SHORT');
  assert.equal(result.winnerStrategy, 'NoWickImbalance');
  assert.equal(result.exitContract.maxConcurrentEntries, 1);
  assert.equal(result.entryFanout, undefined);
  assert.equal(decision.fanoutCount, undefined);
  assert.equal(orchestrator.noWickModule.scopedState.get('TSLA:15M').pendingLevels.length, 1);
  record(`${direction}-single-handoff`, {
    action: decision.action, symbol, timeframe, price, confidence: decision.confidence,
    sizingMultiplier: result.sizingMultiplier, maxConcurrentEntries: result.exitContract.maxConcurrentEntries,
    stopLossPercent: result.exitContract.stopLossPercent, takeProfitPercent: result.exitContract.takeProfitPercent,
    noFanout: !('entryFanout' in result), signalId: decision.signalId,
    trigger: result.entryTriggerClass,
  });
  // Direct production executor call with a fixture-owned active position. It must
  // return at the existing occupied-symbol gate before sizing or any order call.
  let submissions = 0;
  const executor = new OrderExecutor({ ...ctx, orderRouter: { sendOrder: async () => {
    submissions += 1; throw new Error('fixture reached forbidden order boundary');
  } } });
  for (const existingAction of ['BUY', 'SELL_SHORT']) {
    stateManager.state.activeTrades = new Map([['occupied', {
      symbol, action: existingAction, direction: existingAction === 'BUY' ? 'long' : 'short',
      orderId: 'occupied', entryStrategy: 'NoWickImbalance', timeframe: '5m',
    }]]);
    const blocked = await executor.executeTrade({ ...decision }, { totalConfidence: decision.confidence },
      price, indicators, [], null, result, symbol, timeframe, input);
    assert.equal(blocked.success, false);
    assert.equal(blocked.reason, 'asset_already_open');
    assert.equal(submissions, 0);
    record(`${direction}-occupied-${existingAction}`, { reason: blocked.reason,
      existingTimeframe: '5m', attemptedTimeframe: timeframe, submissions });
  }
  stateManager.state.activeTrades = new Map();
}

(async () => {
  record('canonical-inputs', {
    strategy: ConfigLoader.get('strategies.NoWickImbalance'),
    enabled: ConfigLoader.get('pipeline.enableNoWickImbalance'),
    maxConcurrentEntries: ConfigLoader.get('exitContracts.NoWickImbalance.maxConcurrentEntries'),
    directionFilter: ConfigLoader.get('pipeline.directionFilter'),
    strategyThreshold: ConfigLoader.get('confidence.minStrategyConfidence'),
    entryThreshold: ConfigLoader.get('confidence.minTradeConfidence'),
  });
  await checkDirection('buy');
  await checkDirection('sell');
  const modules = Object.keys(require.cache).filter(file => file.startsWith(root + path.sep)
    && !file.includes('/node_modules/')).map(file => ({ path: path.relative(root, file),
    sha256: crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') }));
  console.log('REVIEW_MODULES ' + JSON.stringify(modules));
  console.log('REVIEW_COMPLETE ' + JSON.stringify({ observations: records.length, productionOrderSubmissions: 0,
    scope: 'production setup/selector/TradingLoop handoff plus occupied-symbol executor refusal; no fills or accounting' }));
  process.exit(0);
})().catch(error => { console.error(error.stack); process.exit(1); });
