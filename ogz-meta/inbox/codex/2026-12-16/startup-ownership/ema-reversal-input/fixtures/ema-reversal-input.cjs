'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const Module = require('node:module');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
require(root + '/test/fixtures/canonical-config-snapshot')();
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const pin = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-pin.json'), 'utf8'));
for (const [name, expected] of Object.entries(pin.candidateSha256)) {
  assert.equal(hash(fs.readFileSync(root + '/' + name)), expected, name + ' changed after pin');
}
for (const [name, source] of Object.entries(pin.beforeSources)) {
  assert.equal(hash(source), pin.beforeSha256[name], name + ' baseline bytes');
}
const Config = require(root + '/foundation/ConfigLoader');
const originalGet = Config.get;
let alternateEngineSettings = null;
Config.get = function (key, ...args) {
  if (key === 'strategies.soloFilter') return ['EMASMACrossover'];
  if (key === 'indicators.engine' && alternateEngineSettings) return alternateEngineSettings;
  return originalGet.call(Config, key, ...args);
};
const IndicatorEngine = require(root + '/core/indicators/IndicatorEngine');
const state = require(root + '/core/StateManager').getInstance();
const { TradeJournalBridge } = require(root + '/core/TradeJournalBridge');
const { positionEffectFromAction } = require(root + '/core/PositionEffect');
const { freezePolicy, buildPolicyHash } = require(root + '/core/dto/FrozenExitPolicy');
const { subscribeTrace } = require(root + '/core/TraceSpine');
const traces = [];
const unsubscribe = subscribeTrace(event => traces.push(event));
const receipts = [];
let activeCase = null;
let fixtureNow = Date.parse('2026-12-14T00:00:00Z');
Date.now = () => fixtureNow;

function loadVersion(version) {
  const files = Object.keys(pin.beforeSources);
  for (const file of [...files, 'core/OrderExecutor.js', 'core/TradingLoop.js']) {
    delete require.cache[root + '/' + file];
  }
  if (version === 'before') {
    for (const file of files) {
      const filename = root + '/' + file;
      const compiled = new Module(filename, module);
      compiled.filename = filename;
      compiled.paths = Module._nodeModulePaths(path.dirname(filename));
      require.cache[filename] = compiled;
      compiled._compile(pin.beforeSources[file], filename);
      compiled.loaded = true;
    }
  }
  return {
    EMA: require(root + '/modules/EMASMACrossoverSignal'),
    Policy: require(root + '/core/PolicyBuilder'),
    ecm: require(root + '/core/ExitContractManager').getInstance(),
    Orchestrator: require(root + '/core/StrategyOrchestrator').StrategyOrchestrator,
    Executor: require(root + '/core/OrderExecutor'),
    TradingLoop: require(root + '/core/TradingLoop'),
  };
}

function makeEngine(timeframe = '5m') {
  return new IndicatorEngine({ ...Config.get('indicators.engine'),
    ...Config.get('internals.indicators.engine'), symbol: 'TSLA', tf: timeframe });
}

function candle(index, close) {
  const t = Date.parse('2026-12-14T00:00:00Z') + index * 300000;
  return { symbol: 'TSLA', brokerId: 'alpaca', timeframe: '5m', t, etime: t + 300000,
    o: close, h: close + 0.2, l: close - 0.2, c: close, v: 1000 + index,
    historyComplete: true };
}

function findActualWinner(owners, direction) {
  const engine = makeEngine();
  const orchestrator = new owners.Orchestrator({ mtfBaseTimeframe: '5m' });
  const history = [];
  const observed = [];
  for (let index = 0; index < 280; index++) {
    const longClose = index < 210 ? 200 - index * 0.25 : 147.5 + (index - 210) * 1.5;
    const bar = candle(index, direction === 'long' ? longClose : 400 - longClose);
    fixtureNow = bar.etime;
    history.push(bar);
    const indicators = engine.updateCandle(bar).indicators;
    orchestrator.ingestMarketCandle('TSLA', bar);
    if (index < 199) continue;
    const result = orchestrator.evaluate(indicators, [],
      { currentRegime: 'trending', confidence: 1, positionMultiplier: 1 }, history,
      { symbol: 'TSLA', timeframe: '5m', price: bar.c,
        mtf: orchestrator.captureDecisionMtf('TSLA', bar) });
    observed.push({ index, action: result.action, winnerStrategy: result.winnerStrategy,
      filtered: result.filteredResults, unavailable: result.unavailableStrategies });
    if (result.winnerStrategy === 'EMASMACrossover'
        && result.direction === (direction === 'long' ? 'buy' : 'sell')) {
      const signal = result.allResults.find(item => item.strategyName === 'EMASMACrossover').signalData;
      assert.equal(indicators.ema9, null, 'actual generic configuration omits EMA9');
      return { engine, orchestrator, history, result, signal, indicators };
    }
  }
  assert.fail('No real EMA winner: ' + JSON.stringify(observed.slice(-10)));
}

async function persistSelectedEntry(owners, selected, direction, version) {
  const name = version + '-' + direction;
  assert.equal(state.initializeFreshState(10000, { source: 'ema-input:' + name }).success, true);
  const scope = { symbol: 'TSLA', timeframe: '5m', brokerId: 'alpaca', accountId: 'fixture-alpaca',
    accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper' };
  const price = selected.history.at(-1).c;
  const action = direction === 'long' ? 'BUY' : 'SELL_SHORT';
  const frozenExitPolicy = owners.Policy.buildForTrade({ strategyName: 'EMASMACrossover',
    configuration: Config.getReceipt(), exitContract: selected.result.exitContract,
    nowMs: fixtureNow, volatility: selected.indicators.atrPercent ?? 0,
    confidence: selected.result.confidence / 100, marketCondition: 'trending', entryDirection: direction,
    mtfConfluenceSnapshot: selected.result.mtfConfluenceSnapshot });
  const plan = { ...scope, side: direction === 'long' ? 'buy' : 'sell', entryStrategy: 'EMASMACrossover',
    sizingMultiplier: selected.result.sizingMultiplier, exitContract: selected.result.exitContract,
    frozenExitPolicy, orderQuantity: 2, quantityUnit: 'shares', sizeUsd: 2 * price,
    currentEquity: 10000, configuredBasePercent: 0.05, orderType: 'market' };
  const context = { replayTimestamp: fixtureNow, decision: { action,
    confidence: selected.result.confidence, decisionId: name, traceId: name, signalId: name },
    symbol: scope.symbol, entryPlan: plan, exitPlan: null, exitIntent: null, executionScope: scope,
    positionEffect: positionEffectFromAction(action), traceId: name, signalId: name, price,
    positionSize: plan.sizeUsd, patterns: [], indicators: selected.indicators, traiDecision: null,
    currentBalance: 10000, tradeConfidence: selected.result.confidence / 100, confidenceMultiplier: 1,
    orchResult: selected.result, executionRoute: 'simulated', executionVenue: 'alpaca',
    marketDataBrokerId: 'alpaca', isWebhookExecutionRoute: false };
  const bridge = new TradeJournalBridge({ readState: () => state.getState(),
    readReplayHistory: () => ({ ok: true, priceHistory: selected.history }),
    readRuntimeScope: () => scope, send: () => {}, emitTrace: () => {},
    readDashboardSocket: () => null }, {
    journalRoot: root + '/data/ema-input-journals/' + name, startingBalance: 10000,
    maxInMemoryTrades: 100, maxEquityPoints: 100, replayCandlesBefore: 3,
    replayCandlesAfter: 0, maxPendingVisibilityErrors: 20,
  });
  const executor = new owners.Executor({ config: { tradingMode: 'PAPER' }, paperTrading: true,
    backtestMode: true, backtestFast: true, runner: { journalBridge: bridge },
    logTrade: () => {}, notifyTrade: async () => {}, notifyTradeClose: async () => {},
    discordNotifier: { notifyTrade: () => {} }, performanceAnalyzer: { processTrade: () => {} },
    safetyNet: { updateTradeResult: () => {} } });
  const execution = await executor._completeTradeExecution(context, {
    success: true, orderId: 'SIM_' + name, amount: plan.sizeUsd,
    orderQuantity: 2, quantityUnit: 'shares', price,
  });
  assert.equal(execution.success, true, JSON.stringify(execution));
  const saved = [...state.get('activeTrades').values()];
  assert.equal(saved.length, 1);
  assert.equal(saved[0].direction, direction);
  assert.equal(saved[0].entryIndicators.ema9, null);
  const savedPolicy = structuredClone(saved[0].frozenExitPolicy);
  state.load();
  const reloaded = [...state.get('activeTrades').values()];
  assert.equal(reloaded.length, 1);
  assert.deepEqual(reloaded[0].frozenExitPolicy, savedPolicy, 'entry policy survives real StateManager load');
  assert.equal(buildPolicyHash(reloaded[0].frozenExitPolicy), savedPolicy.policyHash);
  return { trade: reloaded[0], execution };
}

function reversalHistory(selected, direction) {
  const history = selected.history.slice();
  const entry = history.at(-1).c;
  const sign = direction === 'long' ? 1 : -1;
  for (let i = 0; i < 30; i++) history.push(candle(history.length, entry * (1 + sign * 0.008)));
  for (let i = 0; i < 20; i++) history.push(candle(history.length, entry * (1 + sign * 0.001)));
  return history;
}

function exitContext(history, indicators, extra = {}) {
  return { symbol: 'TSLA', timeframe: '5m', priceHistory: history, indicators,
    currentTime: history.at(-1)?.etime ?? fixtureNow, initialBalance: 10000, accountBalance: 10000,
    traceId: 'ema-exit-input-proof', ...extra };
}

function withChangedInput(trade, change) {
  const policy = structuredClone(trade.frozenExitPolicy);
  change(policy.contract);
  return { ...trade, frozenExitPolicy: freezePolicy(policy) };
}

function checkUnavailable(owners, name, trade, context, expected) {
  activeCase = { name, expected };
  const start = traces.length;
  const result = owners.ecm.checkInvalidationConditions(['ema_cross_reversal'], trade,
    context.indicators, context);
  assert.equal(result.triggered, false, JSON.stringify(result));
  assert.equal(result.emaCrossReversal.available, false);
  assert.equal(result.emaCrossReversal.reason, expected);
  const alarms = traces.slice(start).filter(event => event.event === 'EXIT_POLICY_ALARM');
  assert.equal(alarms.length, 1);
  assert.equal(alarms[0].fields.reason, expected);
  receipts.push({ name, result, alarm: alarms[0] });
}

async function main() {
  const versions = {};
  for (const version of ['before', 'after']) {
    const owners = loadVersion(version);
    versions[version] = {};
    for (const direction of ['long', 'short']) {
      activeCase = { name: version + '-' + direction + '-owner-chain' };
      const selected = findActualWinner(owners, direction);
      const { trade, execution } = await persistSelectedEntry(owners, selected, direction, version);
      const history = reversalHistory(selected, direction);
      const currentIndicators = selected.engine.updateCandles(history).indicators;
      fixtureNow = history.at(-1).etime;
      const context = exitContext(history, currentIndicators);
      const invalidation = owners.ecm.checkInvalidationConditions(['ema_cross_reversal'], trade,
        currentIndicators, context);
      const coordinated = owners.ecm.checkExitConditions(trade, history.at(-1).c, context);
      assert.equal(currentIndicators.ema9, null);
      if (version === 'before') {
        assert.equal(trade.frozenExitPolicy.contract.emaCrossReversal, undefined);
        assert.equal(invalidation.triggered, false);
        assert.notEqual(coordinated.exitReason, 'invalidation');
      } else {
        const input = trade.frozenExitPolicy.contract.emaCrossReversal;
        assert.deepEqual(input.definition, owners.EMA.EMA_REVERSAL_DEFINITION);
        assert.equal(input.timeframe, '5m');
        assert.equal(input.entry.fastValue, selected.signal.maValues.ema9);
        assert.equal(input.entry.slowValue, selected.signal.maValues.ema20);
        assert.equal(input.entry.historyLength, selected.history.length);
        assert.equal(invalidation.triggered, true, JSON.stringify(invalidation));
        assert.equal(invalidation.emaCrossReversal.available, true);
        assert.equal(coordinated.exitReason, 'invalidation', JSON.stringify(coordinated));
        assert.equal(coordinated.shouldExit, true);
        for (const [label, period] of [['fastValue', 9], ['slowValue', 20]]) {
          assert.equal(invalidation.emaCrossReversal.current[label],
            owners.EMA.calculateEMA(history.map(bar => bar.c), period));
        }
        assert.deepEqual(selected.signal.maValues, versions.before[direction].selected.signal.maValues);
        assert.equal(selected.history.length, versions.before[direction].selected.history.length);
        assert.equal(selected.result.confidence, versions.before[direction].selected.result.confidence);
        const aligned = owners.ecm.checkInvalidationConditions(['ema_cross_reversal'], trade,
          selected.indicators, exitContext(selected.history, selected.indicators));
        assert.equal(aligned.triggered, false);
        assert.equal(aligned.emaCrossReversal.available, true);
        receipts.push({ name: direction + '-unchanged-entry-alignment', result: aligned });
      }
      receipts.push({ name: activeCase.name, direction, execution,
        entryHistoryLength: selected.history.length, genericPeriods: Config.get('indicators.engine').emaPeriods,
        genericEntryEma9: trade.entryIndicators.ema9, genericCurrentEma9: currentIndicators.ema9,
        strategyEntryMaValues: selected.signal.maValues, policyHash: trade.frozenExitPolicy.policyHash,
        frozenInput: trade.frozenExitPolicy.contract.emaCrossReversal ?? null, invalidation, coordinated,
        profitPercentAtEvaluation: (direction === 'long' ? 1 : -1) * (history.at(-1).c / trade.entryPrice - 1) * 100,
        holdMinutes: (fixtureNow - trade.entryTime) / 60000 });
      versions[version][direction] = { selected, trade, history, context, invalidation };
    }
    if (version !== 'after') continue;
    const { trade, history, context, selected } = versions.after.long;
    checkUnavailable(owners, 'legacy-trade-missing-input', withChangedInput(trade,
      contract => delete contract.emaCrossReversal), context, 'missing_entry_ema_reversal_input');
    checkUnavailable(owners, 'unsupported-definition', withChangedInput(trade,
      contract => { contract.emaCrossReversal.definition.seed = 'different_seed'; }), context,
    'unsupported_entry_ema_definition');
    checkUnavailable(owners, 'missing-entry-measurement', withChangedInput(trade,
      contract => { contract.emaCrossReversal.entry.fastValue = null; }), context, 'missing_entry_ema_values');
    checkUnavailable(owners, 'wrong-current-timeframe', trade,
      { ...context, timeframe: '1m' }, 'ema_reversal_timeframe_mismatch');
    checkUnavailable(owners, 'wrong-frozen-timeframe', withChangedInput(trade,
      contract => { contract.emaCrossReversal.timeframe = '15m'; }), context, 'ema_reversal_timeframe_mismatch');
    checkUnavailable(owners, 'nineteen-current-candles', trade,
      { ...context, priceHistory: history.slice(-19) }, 'insufficient_ema_reversal_history');
    checkUnavailable(owners, 'non-array-current-history', trade,
      { ...context, priceHistory: null }, 'insufficient_ema_reversal_history');
    const malformed = history.map(bar => ({ ...bar }));
    malformed.at(-1).c = NaN;
    checkUnavailable(owners, 'invalid-current-close', trade,
      { ...context, priceHistory: malformed }, 'invalid_ema_reversal_history');

    activeCase = { name: 'legacy-other-exit-still-active' };
    const legacy = withChangedInput(trade, contract => delete contract.emaCrossReversal);
    const stopped = owners.ecm.checkExitConditions(legacy, trade.entryPrice * 0.98, context);
    assert.equal(stopped.shouldExit, true);
    assert.equal(stopped.exitReason, 'stop_loss');
    receipts.push({ name: activeCase.name, result: stopped });

    activeCase = { name: 'flat-current-pair-does-not-reverse' };
    const flatHistory = history.map((bar, index) => candle(index, 150));
    const flat = owners.ecm.checkInvalidationConditions(['ema_cross_reversal'], trade, {},
      exitContext(flatHistory, {}));
    assert.equal(flat.triggered, false);
    assert.equal(flat.emaCrossReversal.current.fastValue, flat.emaCrossReversal.current.slowValue);
    receipts.push({ name: activeCase.name, result: flat });

    activeCase = { name: 'generic-period-change-preserves-frozen-owner' };
    const originalPolicy = JSON.stringify(trade.frozenExitPolicy);
    alternateEngineSettings = { ...originalGet.call(Config, 'indicators.engine'), emaPeriods: [50, 200] };
    const changedEngine = makeEngine();
    const changedIndicators = changedEngine.updateCandles(history).indicators;
    const afterConfig = owners.ecm.checkInvalidationConditions(['ema_cross_reversal'], trade,
      changedIndicators, { ...context, indicators: changedIndicators });
    alternateEngineSettings = null;
    assert.equal(changedIndicators.ema9, null);
    assert.equal(changedIndicators.ema20, null);
    assert.deepEqual(afterConfig, versions.after.long.invalidation);
    assert.equal(JSON.stringify(trade.frozenExitPolicy), originalPolicy);
    receipts.push({ name: activeCase.name, genericEma9: changedIndicators.ema9,
      genericEma20: changedIndicators.ema20, result: afterConfig, policyHash: trade.frozenExitPolicy.policyHash });

    activeCase = { name: 'existing-loop-selects-trade-timeframe' };
    const requested = [];
    const scopedEngine = makeEngine();
    scopedEngine.updateCandles(history);
    const frame = { timeframe: '5m', priceHistory: history, indicatorEngine: scopedEngine,
      fibonacciDetector: null, marketData: { symbol: 'TSLA', price: history.at(-1).c,
        eventTimeMs: history.at(-1).etime, priceSource: 'fixture-scoped-market-data' } };
    const loop = Object.create(owners.TradingLoop.prototype);
    loop.ctx = { marketData: { symbol: 'TSLA', price: 999 }, priceHistory: flatHistory,
      getSymbolTimeframeContext(symbol, timeframe) {
        requested.push({ symbol, timeframe });
        assert.equal(timeframe, '5m');
        return frame;
      } };
    const exit = loop._getTradeExitContext('TSLA', trade);
    assert.deepEqual(requested, [{ symbol: 'TSLA', timeframe: '5m' }]);
    assert.equal(exit.priceHistory, history);
    const scopedResult = owners.ecm.checkInvalidationConditions(['ema_cross_reversal'], trade,
      exit.indicators, exitContext(exit.priceHistory, exit.indicators, { timeframe: exit.exitTimeframe }));
    assert.equal(scopedResult.triggered, true);
    assert.deepEqual(scopedResult.emaCrossReversal.current, afterConfig.emaCrossReversal.current);
    receipts.push({ name: activeCase.name, requested, result: scopedResult });

    activeCase = { name: 'normalization-detaches-input-from-signal' };
    const unfrozen = structuredClone(selected.result.exitContract);
    const normalized = owners.Policy.normalizeContract('EMASMACrossover', unfrozen);
    unfrozen.emaCrossReversal.entry.fastValue = 999;
    assert.equal(normalized.emaCrossReversal.entry.fastValue, selected.signal.maValues.ema9);
    assert.equal(Object.isFrozen(selected.result.exitContract), false);
    receipts.push({ name: activeCase.name, retainedEntry: normalized.emaCrossReversal.entry });
  }
  const loadedSourceSha256 = Object.fromEntries(Object.keys(require.cache)
    .filter(filename => filename.startsWith(root + '/') && !filename.includes('/node_modules/'))
    .map(filename => [path.relative(root, filename), hash(fs.readFileSync(filename))]));
  console.log('EMA_INPUT_RESULT=' + JSON.stringify({ complete: true, caseCount: receipts.length,
    source: { candidateSha256: pin.candidateSha256, beforeSha256: pin.beforeSha256,
      proofBaseHead: pin.proofBaseHead, loadedSourceSha256 }, receipts }));
}

main().then(() => { Config.get = originalGet; unsubscribe(); process.exit(0); }).catch(error => {
  console.error('EMA_INPUT_PARTIAL_RESULT=' + JSON.stringify({ complete: false,
    activeCase, completedCaseCount: receipts.length, receipts,
    candidateSha256: pin.candidateSha256, error: { message: error.message, stack: error.stack } }));
  Config.get = originalGet;
  unsubscribe();
  process.exit(1);
});
