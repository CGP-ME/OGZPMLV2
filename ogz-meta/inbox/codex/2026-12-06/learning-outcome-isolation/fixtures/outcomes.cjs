'use strict';
// Diagnostic only: current production methods, synthetic data, isolated filesystem.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const req = name => require(path.join(process.cwd(), name));
req('test/helpers/require-isolation.cjs')();
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const source = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-identity.json')));
for (const [name, expected] of Object.entries(source.paths)) {
  assert.equal(sha(fs.readFileSync(name)), expected, `source changed: ${name}`);
}
const scratch = fs.mkdtempSync('/tmp/learning-outcomes-');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = path.join(scratch, 'synthetic.env');
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH,
  'ALPACA_API_KEY=synthetic-offline-key\nALPACA_API_SECRET=synthetic-offline-secret\nKRAKEN_API_KEY=synthetic-offline-key\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline-token\n');
const Config = req('foundation/ConfigLoader');
Config.load({ silent: true });
const { UnifiedPatternMemory } = req('core/UnifiedPatternMemory');
const { EnhancedPatternChecker, FeatureExtractor } = req('core/EnhancedPatternRecognition');
const CoreFeatures = req('core/FeatureExtractor');
const Executor = req('core/OrderExecutor');
const { StrategyOrchestrator } = req('core/StrategyOrchestrator');
const state = req('core/StateManager').getInstance();
const PerformanceAnalyzer = req('core/PerformanceAnalyzer');
let now = Date.UTC(2026, 11, 5, 19);
Date.now = () => now;
const scope = { symbol: 'MARA', brokerId: 'alpaca', accountId: 'synthetic-learning-account',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper', timeframe: '1m' };
const candles = Array.from({ length: 120 }, (_, i) => {
  const close = 20 - i * 0.02;
  return { t: now - (120 - i) * 60000, o: close + 0.01,
    h: close + 0.05, l: close - 0.04, c: close, v: 1000 + i };
});
const market = { ...scope, candles, trend: -1, macd: -0.2, macdSignal: -0.1, rsi: 45 };
const features = FeatureExtractor.extract({ candles, trend: -1, macd: -0.2, signal: -0.1, rsi: 45 });
const coreFeatures = CoreFeatures.extractArray({ candles,
  indicators: { trend: 'down', rsi: 45, atrNormalized: 0.2, bbPercentB: 40, macd: -0.2, macdSignal: -0.1 } });
assert.ok(Array.isArray(features) && features.every(Number.isFinite));
assert.ok(Array.isArray(coreFeatures) && coreFeatures.every(Number.isFinite));
const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
const candleStrategy = orchestrator.registeredStrategies.find(item => item.name === 'CandlePattern');
assert.ok(candleStrategy);
const minimum = Config.get('patternMemory.minSamples');
const rows = [];
function emit(row) { rows.push(row); console.log('OUTCOME_CASE ' + JSON.stringify(row)); }
function setup() {
  const tradeLogs = [];
  const checker = new EnhancedPatternChecker();
  clearInterval(checker.memory._saveTimer);
  checker.memory = new UnifiedPatternMemory();
  clearInterval(checker.memory._saveTimer);
  assert.equal(Object.keys(checker.memory.patterns).length, 0);
  // These point only to this disposable fixture's filesystem.
  checker.memory.dataDir = fs.mkdtempSync(path.join(scratch, 'bank-'));
  checker.memory.storagePath = path.join(checker.memory.dataDir, 'synthetic.json');
  const executor = new Executor({ config: { ...scope, tradingMode: 'PAPER' },
    patternChecker: checker, paperTrading: true, backtestMode: false, backtestFast: true,
    performanceAnalyzer: new PerformanceAnalyzer(), logTrade: item => tradeLogs.push(item) });
  return { checker, memory: checker.memory, executor, tradeLogs };
}
function trade(direction = 'short', strategy = 'CandlePattern', id = 'synthetic-trade', patterns) {
  return { ...scope, direction, action: direction === 'long' ? 'BUY' : 'SELL_SHORT',
    id, orderId: id, entryStrategy: strategy,
    patterns: patterns || [{ name: 'synthetic-entry', confidence: 0.9, direction: 'sell', features }] };
}
function record(context, { direction = 'short', pnl = 1, count = minimum,
  strategy = 'CandlePattern', duplicate = false, patterns } = {}) {
  for (let i = 0; i < count; i++) {
    assert.equal(context.executor._recordClosedTradePatternOutcome(
      trade(direction, strategy, duplicate ? 'same-trade' : `trade-${i}`, patterns),
      { exitReason: 'manual_close', exitTime: now }, pnl, 60000), true);
  }
}
function stored(memory) {
  return Object.values(memory.patterns).map(p => ({ features: p.features, scopeKey: p.scopeKey,
    wins: p.wins, losses: p.losses, timesSeen: p.timesSeen, totalPnL: p.totalPnL, outcomes: p.outcomes }));
}
function query(checker) {
  const patterns = checker.analyzePatterns(market);
  const candidate = candleStrategy.evaluate({ patterns });
  return { patterns, candidate: candidate && { direction: candidate.direction, confidence: candidate.confidence, reason: candidate.reason } };
}
async function memoryCases() {
  for (const direction of ['long', 'short']) for (const pnl of [1, -1, 0]) {
    const c = setup(); record(c, { direction, pnl });
    emit({ id: `sign-${direction}-${pnl}`, kind: 'writer-sign', suppliedDirection: direction,
      suppliedPnl: pnl, stored: stored(c.memory), confidence: c.memory.getConfidence(features, scope), output: query(c.checker) });
  }
  {
    const c = setup(); record(c, { count: minimum - 1 });
    emit({ id: 'minimum-minus-one', kind: 'sample-boundary', count: minimum - 1, output: query(c.checker) });
  }
  {
    const c = setup(); record(c);
    for (const [name, fields] of Object.entries({ same: {}, direction: { direction: 'long' },
      strategy: { strategy: 'RSI' }, symbol: { symbol: 'TSLA' }, timeframe: { timeframe: '5m' },
      account: { accountId: 'different-synthetic-account' }, mode: { executionMode: 'live' } })) {
      emit({ id: `query-${name}`, kind: 'identity-boundary', query: { ...scope, direction: 'short', strategy: 'CandlePattern', ...fields },
        result: c.memory.getConfidence(features, { ...scope, direction: 'short', strategy: 'CandlePattern', ...fields }) });
    }
  }
  {
    const c = setup(); record(c, { duplicate: true });
    emit({ id: 'repeated-trade-id', kind: 'callable-writer-duplicate', suppliedUniqueTradeIds: 1,
      calls: minimum, stored: stored(c.memory), output: query(c.checker) });
  }
  for (const coreFirst of [true, false]) {
    const c = setup();
    const weaker = { name: 'synthetic-weaker-candle', confidence: 0.7, direction: 'buy', features: coreFeatures };
    const winner = { name: 'synthetic-stronger-memory', confidence: 0.95, direction: 'sell', features };
    const patterns = coreFirst ? [weaker, winner] : [winner, weaker];
    const selected = candleStrategy.evaluate({ patterns });
    assert.equal(selected.direction, 'sell');
    assert.equal(selected.confidence, 0.95);
    record(c, { count: 1, patterns });
    emit({ id: `feature-order-${coreFirst ? 'core-first' : 'memory-first'}`, kind: 'feature-attribution',
      suppliedPatterns: patterns, selected, stored: stored(c.memory),
      recordedFeaturesEqualSelected: JSON.stringify(stored(c.memory)[0].features) === JSON.stringify(selected.signalData.features) });
  }
  {
    const c = setup(); record(c);
    // Equal shape but a different quantized signature takes the actual DTW branch.
    const near = features.map(x => x + 0.013);
    const before = { ...c.memory.stats };
    const confidence = c.memory.getConfidence(near, scope);
    const after = { ...c.memory.stats };
    assert.equal(after.dtwMatches - before.dtwMatches, 1, 'must exercise DTW, not an exact hit');
    emit({ id: 'dtw-short-winner', kind: 'fuzzy-retrieval', near, confidence,
      output: c.memory.evaluatePattern(near, scope), exactMatchesAdded: after.exactMatches - before.exactMatches,
      dtwMatchesAdded: after.dtwMatches - before.dtwMatches });
    emit({ id: 'different-feature-length', kind: 'feature-boundary', result: c.memory.getConfidence(features.slice(0, -1), scope) });
  }
  for (const observations of [0, 2, 10]) {
    const c = setup(); record(c);
    for (let i = 0; i < observations; i++) c.memory.recordObservation(features, scope);
    emit({ id: `optional-fastpath-${observations}`, kind: 'optional-fastpath', observations,
      completedOutcomes: minimum, stats: c.memory.getPatternStats(features, scope),
      output: c.checker.evaluatePatternFastPath(features, { ...scope, confidenceThreshold: 0 }) });
  }
  {
    const c = setup(); record(c); c.memory.saveOrThrow();
    const reloaded = setup();
    const load = reloaded.memory._loadWithRollbackOrThrow(c.memory.storagePath);
    assert.equal(load.loaded, true);
    emit({ id: 'disposable-save-reload', kind: 'persistence', load,
      stored: stored(reloaded.memory), output: query(reloaded.checker) });
  }
  {
    const c = setup(); record(c);
    const switched = c.memory.switchSessionScope({ ...scope, executionMode: 'backtest' }, { reason: 'synthetic-harvest-control' });
    assert.equal(switched.switched, true);
    emit({ id: 'backtest-decision-read-control', kind: 'mode-boundary', switched,
      decisionReadsEnabled: c.memory.decisionReadsEnabled,
      result: c.memory.getConfidence(features, { ...scope, executionMode: 'backtest' }),
      output: c.memory.evaluatePattern(features, { ...scope, executionMode: 'backtest' }) });
  }
}
async function exitCases() {
  const cases = [
    { name: 'full-win', moves: [[10, 10]] },
    { name: 'full-loss', moves: [[10, -10]] },
    { name: 'flat', moves: [[10, 0]] },
    { name: 'net-win-final-loss', moves: [[6, 10], [2, 5], [2, -10]] },
    { name: 'net-loss-final-win', moves: [[6, -10], [2, -5], [2, 10]] },
    { name: 'gross-win-net-loss', moves: [[10, 0.1]], syntheticEntryFee: 2 }
  ];
  for (const direction of ['long', 'short']) for (const testCase of cases) {
    const c = setup();
    assert.equal(state.initializeFreshState(10000, { source: 'synthetic-learning-outcomes' }).success, true);
    const id = `${direction}-${testCase.name}`;
    const t = { ...trade(direction, 'CandlePattern', id), entryTime: now - 60000,
      entryOrderQuantity: 10, remainingOrderQuantity: 10,
      entryOrderQuantityUnit: 'shares', remainingOrderQuantityUnit: 'shares',
      confidence: 90,
      exitContract: { strategyName: 'CandlePattern', useStructuralExits: false,
        stopLossPercent: -2, takeProfitPercent: 3 } };
    if (testCase.syntheticEntryFee) {
      const clientOrderId = id + '-synthetic-entry';
      assert.equal((await state.saveBrokerOrder({ clientOrderId, ...scope,
        appliedQuantity: 0, appliedNotional: 0, appliedFee: 0, receipts: [], settled: true })).success, true);
      t.brokerExecution = { clientOrderId, previousQuantity: 0, cumulativeQuantity: 10,
        cumulativeNotional: 1000, cumulativeFee: testCase.syntheticEntryFee,
        fee: testCase.syntheticEntryFee, fillId: clientOrderId + '-fill' };
    }
    const opened = await state.openPosition(1000, 100, t);
    assert.equal(opened.success, true, JSON.stringify(opened));
    const initialEntryFee = state.get('activeTrades').get(id).entryFee;
    const steps = [];
    for (const [index, [quantity, move]] of testCase.moves.entries()) {
      now += 60000;
      const active = state.get('activeTrades').get(id);
      const desiredFill = 100 + move * (direction === 'long' ? 1 : -1);
      // Compensate only the supplied quote so production slippage yields the specified fill.
      const quote = desiredFill / (1 + (direction === 'long' ? -1 : 1) * Config.get('fees.slippage'));
      const decision = { action: direction === 'long' ? 'SELL' : 'COVER', confidence: 90,
        tradeId: id, exitFraction: quantity / active.remainingOrderQuantity, exitReason: 'manual_close' };
      const result = await c.executor.executeTrade(decision, {}, quote,
        { volatility: 0.01 }, t.patterns, null, null, scope.symbol, scope.timeframe, { priceHistory: candles });
      assert.equal(result.success, true, `${id} leg ${index}: ${JSON.stringify(result)}`);
      const stillOpen = state.get('activeTrades').get(id);
      steps.push({ index, requestedQuantity: quantity, intendedFill: desiredFill, result,
        remainingQuantity: stillOpen ? stillOpen.remainingOrderQuantity : 0,
        completedPositions: state.get('closedTrades').length,
        accountRealized: state.get('realizedPnL'), memory: stored(c.memory) });
    }
    assert.equal(state.get('activeTrades').size, 0);
    assert.equal(state.get('closedTrades').length, 1);
    const completed = state.get('closedTrades')[0];
    assert.equal(completed.outcomeStatus, 'complete');
    assert.ok(Math.abs(completed.pnl - state.get('realizedPnL')) < 1e-8);
    emit({ id, kind: 'actual-paper-exits', initialEntryFee,
      feeCase: testCase.syntheticEntryFee ? 'explicit synthetic entry expense; no fee configuration change' : 'unchanged canonical fee configuration',
      steps, completed, finalMemory: stored(c.memory), accountRealized: state.get('realizedPnL'),
      capturedTradeLogCalls: c.tradeLogs.length });
  }
}
async function brokerReconciliationCases() {
  // Only the broker transport is synthetic. Submit, reconciliation, fill accounting,
  // exit completion and learning use the unmodified production implementations.
  for (const direction of ['long', 'short']) for (const scenario of ['full', 'incremental', 'delayed']) {
    const partial = scenario === 'incremental';
    const delayMs = scenario === 'delayed' ? 86400000 : 0;
    const c = setup();
    assert.equal(state.initializeFreshState(10000, { source: 'synthetic-broker-learning' }).success, true);
    const id = `broker-${direction}-${scenario}`;
    const scoped = { ...scope, executionMode: 'live' };
    const t = { ...trade(direction, 'CandlePattern', id), ...scoped, entryTime: now - delayMs - 60000,
      entryOrderQuantity: 10, remainingOrderQuantity: 10,
      entryOrderQuantityUnit: 'shares', remainingOrderQuantityUnit: 'shares', confidence: 90,
      exitContract: { strategyName: 'CandlePattern', useStructuralExits: false,
        stopLossPercent: -2, takeProfitPercent: 3 } };
    assert.equal((await state.openPosition(1000, 100, t)).success, true);
    const moves = partial ? [[6, 10], [2, 5], [2, -10]] : [[10, 10]];
    let amount = 0, notional = 0;
    const states = moves.map(([quantity, move], i) => {
      amount += quantity;
      notional += quantity * (100 + move * (direction === 'long' ? 1 : -1));
      return { amount, notional, terminal: i === moves.length - 1 };
    });
    let current = 0;
    const submitted = [];
    c.executor.ctx.paperTrading = false;
    c.executor.ctx.executionMode = 'live';
    c.executor.ctx.config = scoped;
    c.executor.ctx.orderRouter = {
      executionOrderOwner: () => ({ available: true }), normalizeSymbol: symbol => symbol,
      sendOrder: async request => { submitted.push(request); return { success: true, orderId: id + '-order' }; },
      getExecutionOrder: async order => {
        const snapshot = states[current];
        return { available: true, clientOrderId: order.clientOrderId, orderId: order.orderId,
          symbol: order.symbol, side: order.side, brokerId: order.brokerId, accountId: order.accountId,
          orderQuantity: order.requestedQuantity, filledAmount: snapshot.amount, filledNotional: snapshot.notional,
          status: snapshot.terminal ? 'filled' : 'partially_filled', terminal: snapshot.terminal,
          replacedBy: null, eventTimeMs: now - delayMs, observedAtMs: now,
          evidenceSource: 'synthetic-isolated-transport', brokerFee: 0, feeSource: 'synthetic-isolated-transport' };
      },
    };
    const steps = [];
    for (; current < states.length; current++) {
      now += 60000;
      const result = current === 0
        ? await c.executor.executeTrade({ action: direction === 'long' ? 'SELL' : 'COVER',
          confidence: 90, tradeId: id, exitFraction: 1, exitReason: 'manual_close' },
          {}, 100, { volatility: 0.01 }, t.patterns, null, null, scope.symbol, '1m', { priceHistory: candles })
        : (await c.executor.reconcileBrokerOrders({ symbol: scope.symbol }))[0];
      assert.equal(result.success, true, JSON.stringify(result));
      const after = { remainingQuantity: state.get('activeTrades').get(id)?.remainingOrderQuantity || 0,
        completedPositions: state.get('closedTrades').length, accountRealized: state.get('realizedPnL'),
        memory: stored(c.memory) };
      const repeat = await c.executor.reconcileBrokerOrders({ symbol: scope.symbol });
      const afterRepeat = { remainingQuantity: state.get('activeTrades').get(id)?.remainingOrderQuantity || 0,
        completedPositions: state.get('closedTrades').length, accountRealized: state.get('realizedPnL'),
        memory: stored(c.memory) };
      assert.deepEqual(afterRepeat, after, 'polling unchanged cumulative evidence must not reapply accounting or learning');
      steps.push({ cumulativeEvidence: states[current], result, after, unchangedRepeat: true, repeat });
    }
    assert.equal(submitted.length, 1);
    assert.equal(state.get('activeTrades').size, 0);
    assert.equal(state.get('closedTrades').length, 1);
    emit({ id, kind: 'actual-broker-reconciliation-synthetic-transport', submittedOrders: submitted.length,
      suppliedEventDelayMs: delayMs, observedAtMs: now,
      steps, completed: state.get('closedTrades')[0], finalMemory: stored(c.memory),
      journalBoundary: 'No journal bridge attached: pending receipt queue retained; journal delivery is not tested.',
      realBrokerRequests: 0 });
  }
}
(async () => {
  console.log('OUTCOME_IDENTITY ' + JSON.stringify({ source, minimum, features, coreFeatures,
    fees: Config.get('fees'), matching: Config.get('internals.patternMemory.matching'),
    limits: 'Synthetic method and simulated-exit evidence; no broker, live activation, real bank, complete signal pipeline or profitability claim.' }));
  await memoryCases();
  await exitCases();
  await brokerReconciliationCases();
  const root = process.cwd() + path.sep;
  const loaded = Object.keys(require.cache).filter(file => file.startsWith(root) && !file.includes('/node_modules/'))
    .sort().map(file => ({ path: path.relative(process.cwd(), file), sha256: sha(fs.readFileSync(file)) }));
  console.log('OUTCOME_COMPLETE ' + JSON.stringify({ count: rows.length, loaded }));
  process.exit(0);
})().catch(error => { console.error(error.stack); process.exit(1); });
