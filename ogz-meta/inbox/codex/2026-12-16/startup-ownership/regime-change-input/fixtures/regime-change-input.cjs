'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const pin = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-pin.json')));
const phase = process.argv[2];
if (!phase) {
  const phases = {};
  for (const name of ['before', 'after']) {
    for (const [file, source] of Object.entries(pin.candidateSources)) {
      const content = name === 'before' && pin.beforeSources[file] !== undefined ? pin.beforeSources[file] : source;
      assert.equal(hash(content), name === 'before' && pin.beforeSha256[file]
        ? pin.beforeSha256[file] : pin.candidateSha256[file], file);
      fs.writeFileSync(root + '/' + file, content);
    }
    const child = spawnSync(process.execPath, [__filename, name], { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
    process.stdout.write(child.stdout || '');
    process.stderr.write(child.stderr || '');
    if (child.status !== 0) process.exit(child.status || 1);
    const line = child.stdout.split('\n').find(row => row.startsWith('REGIME_PHASE_RESULT='));
    phases[name] = JSON.parse(line.slice('REGIME_PHASE_RESULT='.length));
  }
  assert.deepEqual(phases.after.classifierReadings, phases.before.classifierReadings, 'existing classifier calculations remain exact');
  assert.deepEqual(phases.after.entrySignal, phases.before.entrySignal, 'actual RSI2 entry remains unchanged');
  console.log('REGIME_INPUT_RESULT=' + JSON.stringify({ complete: true, proofBaseHead: pin.proofBaseHead,
    beforeSha256: pin.beforeSha256, candidateSha256: pin.candidateSha256, phases }));
  process.exit(0);
}

require(root + '/test/fixtures/canonical-config-snapshot')();
const Config = require(root + '/foundation/ConfigLoader');
const getOriginal = Config.get;
let alternativeEngine = null;
let alternativeRegime = null;
Config.get = function (key, ...args) {
  if (key === 'strategies.soloFilter') return ['RSI2MeanReversion'];
  if (key === 'indicators.engine' && alternativeEngine) return alternativeEngine;
  if (key === 'regimeDetection' && alternativeRegime) return alternativeRegime;
  return getOriginal.call(Config, key, ...args);
};
const IndicatorEngine = require(root + '/core/indicators/IndicatorEngine');
const { RegimeDetector } = require(root + '/core/RegimeDetector');
const { StrategyOrchestrator } = require(root + '/core/StrategyOrchestrator');
const TradingLoop = require(root + '/core/TradingLoop');
const Policy = require(root + '/core/PolicyBuilder');
const ecm = require(root + '/core/ExitContractManager').getInstance();
const Executor = require(root + '/core/OrderExecutor');
const state = require(root + '/core/StateManager').getInstance();
const { TradeJournalBridge } = require(root + '/core/TradeJournalBridge');
const { positionEffectFromAction } = require(root + '/core/PositionEffect');
const { freezePolicy, buildPolicyHash } = require(root + '/core/dto/FrozenExitPolicy');
const { subscribeTrace } = require(root + '/core/TraceSpine');
const traces = [];
subscribeTrace(event => traces.push(event));
const receipts = [];
let activeCase = 'initialization';
let fixtureNow = Date.parse('2026-12-14T14:30:00Z');
Date.now = () => fixtureNow;
const scope = { symbol: 'TSLA', timeframe: '5m', brokerId: 'alpaca', accountId: 'fixture-regime',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper' };

function bar(index, close, tf = '5m') {
  const t = Date.parse('2026-12-14T14:30:00Z') + index * 300000;
  return { ...scope, timeframe: tf, t, etime: t + 300000,
    o: close, h: close + 1, l: close - 1, c: close, v: 1000 + index, historyComplete: true };
}
function engine(tf = '5m') {
  return new IndicatorEngine({ ...Config.get('indicators.engine'), ...Config.get('internals.indicators.engine'),
    symbol: scope.symbol, tf });
}
function measure(history, indicators, inputContext = { timeframe: '5m', atrPeriod: Config.get('indicators.engine').atrPeriod }) {
  return new RegimeDetector(Config.get('regimeDetection')).detect(indicators, history, inputContext);
}
function resultReading(result) {
  return { regime: result.regime, confidence: result.confidence, details: result.details };
}
function makeFrame(history, indicatorEngine, timeframe = '5m') {
  const last = history.at(-1);
  return { timeframe, priceHistory: history, retainedHistory: history, indicatorEngine,
    marketData: { ...last, symbol: 'TSLA', price: last.c, timestamp: last.t, eventTimeMs: last.etime,
      receivedAtMs: last.etime, priceSource: 'fixture_closed_bar' },
    fibonacciDetector: null, volumeProfile: { getProfile: () => null }, emaCrossoverSignal: null, maDynamicSRSignal: null };
}
function makeLoop(frame, orchestrator, calls) {
  const ctx = { config: { ...scope, tradingMode: 'PAPER' }, backtestMode: true, backtestFast: true,
    paperTrading: true, marketData: { symbol: 'OTHER', price: 9999 },
    get regimeDetection() { return Config.get('regimeDetection'); },
    getSymbolTimeframeContext: (symbol, timeframe) => {
      assert.equal(symbol, 'TSLA'); assert.equal(timeframe, frame.timeframe);
      return frame;
    },
    strategyOrchestrator: orchestrator, orderExecutor: new Executor({ config: { ...scope }, paperTrading: true }),
    patternChecker: { analyzePatterns: () => [], memory: null }, broadcastPatternAnalysis: () => {},
    executeTrade: async (...args) => { calls.push(args); return { success: true, reason: 'fixture_capture_only' }; },
    runner: { getCandleScopeEnvelope: ({ timeframe }) => ({ ...scope, timeframe }),
      isSessionRoutingActive: () => false },
  };
  const loop = new TradingLoop(ctx);
  // Off-path observability endpoints are excluded; decision/exit owners remain actual.
  loop._writeDecisionAutopsy = () => {};
  loop._broadcastDecision = () => {};
  loop._broadcastGateEvent = () => {};
  return loop;
}
async function persistEntry(loop, calls, history, indicatorEngine, orchestrator) {
  assert.equal(state.initializeFreshState(10000, { source: 'regime-owner-' + phase }).success, true);
  const input = loop.captureDecisionInput('TSLA', '5m');
  input.executionEventTimeMs = history.at(-1).etime;
  fixtureNow = input.executionEventTimeMs;
  await loop._analyze('TSLA', phase + '-entry', '5m', input);
  const handoff = calls.find(args => args[0].action === 'BUY');
  assert.ok(handoff, 'real RSI2 entry reached executeTrade boundary');
  const decision = handoff[0];
  // This fixed-fill probe starts below executeTrade, which normally creates this identity.
  decision.decisionId = 'fixture-regime-decision-' + phase;
  const selected = orchestrator.lastEvaluation;
  assert.equal(selected.winnerStrategy, 'RSI2MeanReversion');
  const indicators = indicatorEngine.getSnapshot().indicators;
  const frozenExitPolicy = Policy.buildForTrade({ strategyName: 'RSI2MeanReversion', configuration: Config.getReceipt(),
    exitContract: selected.exitContract, nowMs: fixtureNow, volatility: indicators.atrPercent,
    confidence: selected.confidence / 100, marketCondition: selected.marketCondition, entryDirection: 'long',
    mtfConfluenceSnapshot: selected.mtfConfluenceSnapshot });
  const price = history.at(-1).c;
  const plan = { ...scope, side: 'buy', entryStrategy: 'RSI2MeanReversion', sizingMultiplier: selected.sizingMultiplier,
    exitContract: selected.exitContract, frozenExitPolicy, orderQuantity: 2, quantityUnit: 'shares',
    sizeUsd: price * 2, currentEquity: 10000, configuredBasePercent: 0.05, orderType: 'market' };
  const bridge = new TradeJournalBridge({ readState: () => state.getState(),
    readReplayHistory: () => ({ ok: true, priceHistory: history }), readRuntimeScope: () => scope,
    send: () => {}, emitTrace: () => {}, readDashboardSocket: () => null },
    { journalRoot: root + '/data/regime-fixture-journals/' + phase, startingBalance: 10000,
      maxInMemoryTrades: 100, maxEquityPoints: 100, replayCandlesBefore: 3, replayCandlesAfter: 0, maxPendingVisibilityErrors: 20 });
  const executor = new Executor({ config: { tradingMode: 'PAPER' }, paperTrading: true,
    backtestMode: true, backtestFast: true, runner: { journalBridge: bridge },
    logTrade: () => {}, notifyTrade: async () => {}, notifyTradeClose: async () => {},
    discordNotifier: { notifyTrade: () => {} }, performanceAnalyzer: { processTrade: () => {} },
    safetyNet: { updateTradeResult: () => {} } });
  const context = { replayTimestamp: fixtureNow, decision, symbol: 'TSLA', entryPlan: plan,
    exitPlan: null, exitIntent: null, executionScope: scope, positionEffect: positionEffectFromAction('BUY'),
    traceId: decision.traceId, signalId: decision.signalId, price, positionSize: plan.sizeUsd,
    patterns: [], indicators, traiDecision: null, currentBalance: 10000,
    tradeConfidence: selected.confidence / 100, confidenceMultiplier: 1, orchResult: selected,
    executionRoute: 'simulated', executionVenue: 'alpaca', marketDataBrokerId: 'alpaca', isWebhookExecutionRoute: false };
  const execution = await executor._completeTradeExecution(context, { success: true,
    orderId: 'SIM_REGIME_' + phase, amount: plan.sizeUsd, price, orderQuantity: 2, quantityUnit: 'shares', filled: true });
  assert.equal(execution.success, true, JSON.stringify(execution));
  state.save();
  const saved = [...state.get('activeTrades').values()];
  assert.equal(saved.length, 1);
  assert.equal(saved[0].decisionId, decision.decisionId);
  const journalEntries = [...bridge._journalBundles.values()]
    .map(bundle => bundle.journal?.openTrades.get(saved[0].orderId)).filter(Boolean);
  assert.equal(journalEntries.length, 1, 'actual entry journal recorded the confirmed synthetic fill');
  assert.deepEqual(bridge._pendingVisibilityErrors, [], 'entry reporting has no visibility failure');
  assert.equal(saved[0].regimeAtEntry, decision.regimeAtEntry);
  assert.equal(saved[0].entryIndicators.regime, undefined);
  const savedPolicy = structuredClone(saved[0].frozenExitPolicy);
  state.load();
  const trade = [...state.get('activeTrades').values()][0];
  assert.equal(trade.decisionId, decision.decisionId);
  assert.deepEqual(trade.frozenExitPolicy, savedPolicy);
  assert.equal(buildPolicyHash(trade.frozenExitPolicy), savedPolicy.policyHash);
  return { trade, selected, decision, execution, input,
    reporting: { decisionId: trade.decisionId, journalEntryRecorded: true, visibilityErrorCount: bridge._pendingVisibilityErrors.length } };
}
function contextFor(loop, trade) {
  const exit = loop._getTradeExitContext('TSLA', trade);
  return { ...exit, timeframe: exit.exitTimeframe, symbol: 'TSLA', currentTime: fixtureNow,
    initialBalance: 10000, accountBalance: 10000, traceId: phase + '-exit-proof' };
}
function mutatedTrade(trade, change) {
  const copy = structuredClone(trade);
  const policy = structuredClone(copy.frozenExitPolicy);
  change(copy, policy.contract);
  copy.frozenExitPolicy = freezePolicy(policy);
  return copy;
}
function unavailable(name, trade, context, reason) {
  activeCase = name;
  const start = traces.length;
  const beforeTrade = structuredClone(trade);
  const result = ecm.checkInvalidationConditions(['regime_change'], trade, context.indicators, context);
  assert.equal(result.triggered, false);
  assert.equal(result.regimeChange.available, false);
  assert.equal(result.regimeChange.reason, reason, JSON.stringify(result));
  assert.deepEqual(trade, beforeTrade, 'unavailable evaluation does not rewrite saved evidence');
  const alarms = traces.slice(start).filter(event => event.event === 'EXIT_POLICY_ALARM');
  assert.equal(alarms.length, 1); assert.equal(alarms[0].fields.reason, reason);
  receipts.push({ name, result, alarm: alarms[0] });
}

async function main() {
  const classifierReadings = {};
  for (const [name, history, indicators] of [
    ['trend-up-engine-atr', Array.from({ length: 30 }, (_, i) => bar(i, 100 + i)), { atrPercent: 2 }],
    ['trend-down-engine-atr', Array.from({ length: 30 }, (_, i) => bar(i, 150 - i)), { atrPercent: 2 }],
    ['range-engine-atr', Array.from({ length: 30 }, (_, i) => bar(i, 100)), { atrPercent: 0.5 }],
    ['volatile-engine-atr', Array.from({ length: 30 }, (_, i) => bar(i, 100)), { atrPercent: 2 }],
    ['trend-up-manual-tr', Array.from({ length: 30 }, (_, i) => bar(i, 100 + i)), { atrPercent: null }],
    ['flat-manual-tr', Array.from({ length: 30 }, (_, i) => bar(i, 100)), { atrPercent: 0 }],
    ['insufficient-history', [bar(0, 100)], { atrPercent: 2 }],
  ]) {
    activeCase = name;
    const result = measure(history, indicators);
    classifierReadings[name] = resultReading(result);
    if (phase === 'after') {
      assert.equal(result.input.available, name !== 'insufficient-history');
      if (name === 'insufficient-history') assert.equal(result.input.reason, 'insufficient_regime_history');
      else assert.equal(result.input.definition.volatility.source,
        name.includes('manual-tr') ? 'RegimeDetector.manualTrueRangeMean' : 'IndicatorEngine.atrPercent');
    }
    receipts.push({ name, result });
  }
  activeCase = 'actual-entry-owner-persistence';
  const history = Array.from({ length: 240 }, (_, i) => bar(i, i < 232 ? 100 + i * 0.4 : 192.4 - (i - 231) * 0.15));
  const indicatorEngine = engine();
  indicatorEngine.computeBatch(history);
  const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '5m' });
  for (const candle of history) orchestrator.ingestMarketCandle('TSLA', candle);
  const frame = makeFrame(history, indicatorEngine);
  const calls = [];
  const loop = makeLoop(frame, orchestrator, calls);
  const entry = await persistEntry(loop, calls, history, indicatorEngine, orchestrator);
  const { trade, selected, decision } = entry;
  const entrySignal = { regimeAtEntry: trade.regimeAtEntry, confidence: selected.confidence,
    signalData: selected.allResults.find(row => row.strategyName === 'RSI2MeanReversion').signalData };
  if (phase === 'after') {
    assert.equal(trade.frozenExitPolicy.contract.regimeChange.regime, trade.regimeAtEntry);
    assert.equal(trade.frozenExitPolicy.contract.regimeChange.timeframe, '5m');
    assert.equal(trade.frozenExitPolicy.contract.regimeChange.definition.volatility.atrPeriod, indicatorEngine.config.atrPeriod);
    const holdContext = contextFor(loop, trade);
    const unchanged = ecm.checkInvalidationConditions(['regime_change'], trade, holdContext.indicators, holdContext);
    assert.equal(unchanged.triggered, false); assert.equal(unchanged.regimeChange.available, true);
    receipts.push({ name: 'same-regime-holds', result: unchanged });
  } else assert.equal(trade.frozenExitPolicy.contract.regimeChange, undefined);
  receipts.push({ name: activeCase, entrySignal, policy: trade.frozenExitPolicy,
    decisionRegime: decision.regimeAtEntry, reporting: entry.reporting });

  for (let i = 0; i < 20; i++) history.push(bar(history.length, trade.entryPrice));
  indicatorEngine.updateCandles(history);
  Object.assign(frame, makeFrame(history, indicatorEngine));
  fixtureNow = history.at(-1).etime;
  const current = measure(history, indicatorEngine.getSnapshot().indicators);
  assert.notEqual(current.regime, trade.regimeAtEntry, 'synthetic market sequence changes actual detector classification');
  const context = contextFor(loop, trade);
  const coordinated = ecm.checkExitConditions(trade, trade.entryPrice, context);
  assert.equal(coordinated.shouldExit, phase === 'after', JSON.stringify(coordinated));
  if (phase === 'after') assert.equal(coordinated.exitReason, 'invalidation');
  receipts.push({ name: 'full-exit-coordinator', entryRegime: trade.regimeAtEntry, current, result: coordinated });

  for (const caller of ['exit_only', 'candle_exit']) {
    activeCase = caller;
    calls.length = 0;
    if (caller === 'exit_only') await loop._checkExitsOnly('TSLA');
    else {
      const input = loop.captureDecisionInput('TSLA', '5m');
      input.executionEventTimeMs = history.at(-1).etime;
      await loop._analyze('TSLA', phase + '-candle-exit', '5m', input);
    }
    const exits = calls.filter(args => args[0].action === 'SELL');
    assert.equal(exits.length, phase === 'after' ? 1 : 0, JSON.stringify(calls.map(args => args[0])));
    if (phase === 'after') { assert.equal(exits[0][0].exitReason, 'invalidation'); assert.equal(exits[0][8], '5m'); }
    receipts.push({ name: caller, exitDecisions: exits.map(args => ({ decision: args[0], symbol: args[7], timeframe: args[8] })) });
  }
  if (phase === 'after') {
    const legacy = mutatedTrade(trade, (_copy, contract) => { delete contract.regimeChange; });
    unavailable('legacy-missing-provenance', legacy, context, 'missing_entry_regime_provenance');
    unavailable('missing-current-input', trade, { ...context, regimeInput: null }, 'missing_current_regime_input');
    unavailable('wrong-current-timeframe', trade, { ...context, regimeInput: { ...context.regimeInput, timeframe: '1h' } }, 'regime_timeframe_mismatch');
    unavailable('saved-entry-label-mismatch', { ...trade, regimeAtEntry: 'unrelated' }, context, 'entry_regime_record_mismatch');
    unavailable('unsupported-saved-definition', mutatedTrade(trade, (_copy, contract) => { contract.regimeChange.definition.version++; }), context, 'unsupported_regime_definition');
    const insufficient = measure(history.slice(-2), context.indicators).input;
    unavailable('insufficient-current-history', trade, { ...context, regimeInput: insufficient }, 'current_insufficient_regime_history');
    unavailable('insufficient-entry-history', mutatedTrade(trade, (_copy, contract) => { contract.regimeChange = insufficient; }), context, 'entry_insufficient_regime_history');

    const originalSettings = Config.get('regimeDetection');
    alternativeRegime = { ...originalSettings, trendThreshold: originalSettings.trendThreshold * 10 };
    unavailable('hot-classifier-settings', trade, contextFor(loop, trade), 'regime_definition_changed');
    alternativeRegime = null;
    const capturedBeforePeriodChange = loop.captureDecisionInput('TSLA', '5m');
    const originalEngine = Config.get('indicators.engine');
    alternativeEngine = { ...originalEngine, atrPeriod: originalEngine.atrPeriod * 2 };
    const changedPeriodContext = contextFor(loop, trade);
    assert.equal(indicatorEngine.config.atrPeriod, alternativeEngine.atrPeriod, 'actual engine rebuild adopts new period');
    assert.equal(capturedBeforePeriodChange.regimeInputContext.atrPeriod, originalEngine.atrPeriod);
    const gatheredCaptured = loop._gatherData(trade.entryPrice, frame, 'TSLA', capturedBeforePeriodChange.marketData,
      '5m', capturedBeforePeriodChange);
    assert.equal(gatheredCaptured.regime.input.definition.volatility.atrPeriod, originalEngine.atrPeriod,
      'queued old snapshot keeps actual ATR definition');
    unavailable('hot-atr-period', trade, changedPeriodContext, 'regime_definition_changed');
    alternativeEngine = null;
    indicatorEngine.getSnapshot();

    const manualCurrent = measure(history, { atrPercent: null }).input;
    unavailable('volatility-source-branch-change', trade, { ...context, regimeInput: manualCurrent }, 'regime_definition_changed');
    const manualEntry = measure(entry.input.priceHistory, { atrPercent: null }).input;
    const manualTrade = mutatedTrade(trade, (copy, contract) => { contract.regimeChange = manualEntry; copy.regimeAtEntry = manualEntry.regime; });
    const manualResult = ecm.checkInvalidationConditions(['regime_change'], manualTrade, context.indicators,
      { ...context, regimeInput: manualCurrent });
    assert.equal(manualResult.triggered, true); assert.equal(manualResult.regimeChange.available, true);
    receipts.push({ name: 'same-manual-definition-compares-real-labels', result: manualResult });
    const missingAtr = measure(history, context.indicators, { timeframe: '5m' }).input;
    unavailable('missing-atr-source-definition', trade, { ...context, regimeInput: missingAtr }, 'current_regime_atr_definition_unavailable');
    const legacyStop = ecm.checkExitConditions(legacy, trade.entryPrice * 0.9, context);
    assert.equal(legacyStop.shouldExit, true); assert.notEqual(legacyStop.exitReason, 'invalidation');
    receipts.push({ name: 'legacy-stop-remains-active', result: legacyStop });
  }
  const loadedSourceSha256 = Object.fromEntries(Object.keys(require.cache)
    .filter(filename => filename.startsWith(root + '/') && !filename.includes('/node_modules/'))
    .map(filename => [path.relative(root, filename), hash(fs.readFileSync(filename))]));
  console.log('REGIME_PHASE_RESULT=' + JSON.stringify({ complete: true, phase, caseCount: receipts.length,
    classifierReadings, entrySignal, loadedSourceSha256, receipts }));
}
main().then(() => process.exit(0)).catch(error => {
  console.error('REGIME_PHASE_PARTIAL=' + JSON.stringify({ complete: false, phase, activeCase,
    completedCaseCount: receipts.length, receipts, error: { message: error.message, stack: error.stack } }));
  process.exit(1);
});
