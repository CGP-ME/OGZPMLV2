'use strict';
// Bounded diagnostic, not a backtester. Run only through scripts/test-isolated.py.
const fs = require('fs');
const path = require('path');
const root = process.cwd();
if (!fs.existsSync('/run/ogz-helper-isolation.json')) throw new Error('isolation marker required');
for (const name of ['WEBSOCKET_AUTH_TOKEN', 'ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET']) {
  process.env[name] = 'synthetic-lifecycle-diagnostic-not-a-real-credential';
}
const Config = require(path.join(root, 'foundation/ConfigLoader'));
const snapshot = Config.load({ loadDotenv: false, silent: true });
const results = [];
function probe(name, run) {
  try { results.push({ name, status: 'observed', ...run() }); }
  catch (error) { results.push({ name, status: 'diagnostic_error', error: error.stack }); }
}
const bar = (index, price = 100, tfMs = 900000, start = Date.UTC(2026, 10, 30, 14, 30)) => ({
  t: start + index * tfMs, timestamp: start + index * tfMs,
  etime: start + (index + 1) * tfMs, o: price - 0.2, h: price + 0.4,
  l: price - 0.4, c: price, v: 1000,
});
probe('resolved_source_configuration', () => ({
  profile: snapshot.config.mode.launchProfile, direction: snapshot.config.tradingDirection,
  engineEmaPeriods: snapshot.config.indicators.engine.emaPeriods,
  candleStoreCap: snapshot.config.internals.candleStore.maxCandles,
  strategyFlags: snapshot.config.pipeline,
  traiMode: snapshot.config.trai.mode, pidEnabled: snapshot.config.pid.enabled,
}));
const { StrategyOrchestrator: Orchestrator } = require(path.join(root, 'core/StrategyOrchestrator'));
const orch = new Orchestrator({ mtfBaseTimeframe: '1m' });
probe('registered_inventory', () => ({ registeredNames: orch.registeredStrategies.map(x => x.name), activeNames: orch.strategies.map(x => x.name) }));
probe('regime_producer_consumer', () => {
  const { RegimeDetector: Regime } = require(path.join(root, 'core/RegimeDetector'));
  const detector = new Regime(Config.get('regimeDetection'));
  const history = Array.from({ length: 40 }, (_, i) => bar(i, 100 + i));
  const actual = detector.detect({ atrPercent: 0.5 }, history);
  const strategy = orch.registeredStrategies.find(x => x.name === 'MarketRegime');
  const actualVote = strategy.evaluate({ regime: { currentRegime: actual.regime, confidence: actual.confidence }, indicators: { trend: 'bullish' } });
  const vocabularyControl = strategy.evaluate({ regime: { currentRegime: 'bullish', confidence: actual.confidence }, indicators: { trend: 'bullish' } });
  return { actualProducer: actual, actualVote, vocabularyControl, boundary: 'direct registered evaluator; does not enable disabled strategy in runtime' };
});
probe('ema_snapshot_and_exit_invalidation', () => {
  const IndicatorEngine = require(path.join(root, 'core/indicators/IndicatorEngine'));
  const engine = new IndicatorEngine({ ...Config.get('indicators.engine'), symbol: 'TSLA', tf: '15m' });
  for (let i = 0; i < 220; i++) engine.updateCandle(bar(i, 100 + Math.sin(i / 10) + i / 100));
  const indicators = engine.getSnapshot().indicators;
  const ecm = require(path.join(root, 'core/ExitContractManager')).getInstance();
  const missing = ecm.checkInvalidationConditions(['ema_cross_reversal'], { direction: 'long', entryIndicators: { ema9: indicators.ema9, ema20: 100 } }, { ema9: indicators.ema9, ema20: 100 });
  const positiveControl = ecm.checkInvalidationConditions(['ema_cross_reversal'], { direction: 'long', entryIndicators: { ema9: 101, ema20: 100 } }, { ema9: 99, ema20: 100 });
  const regimeMissing = ecm.checkInvalidationConditions(['regime_change'], { direction: 'long', entryIndicators: indicators, regimeAtEntry: 'trending_up' }, { ...indicators, regimeAtEntry: 'trending_down' });
  const regimeControl = ecm.checkInvalidationConditions(['regime_change'], { direction: 'long', entryIndicators: { regime: 'trending_up' } }, { regime: 'trending_down' });
  return { actualEma9: indicators.ema9, actualEma20: indicators.ema20, actualRegimeKeyPresent: Object.hasOwn(indicators, 'regime'), missing, positiveControl, regimeMissing, regimeControl };
});
probe('break_retest_duplicate_candle', () => {
  const BR = require(path.join(root, 'modules/BreakAndRetest'));
  const br = new BR(() => Config.get('strategies.BreakRetest'), () => Config.get('exitContracts.BreakRetest'));
  // Predetermined setup; disable unrelated level reconstruction only.
  br._updateKeyLevels = () => {};
  br._updateNTZ = () => {};
  br.activeBreak = { level: 100, direction: 'bullish', breakBar: 0, breakoutHigh: 103, levelTests: 2 };
  const history = Array.from({ length: 35 }, (_, i) => bar(i));
  const candle = { ...bar(35), o: 100.1, h: 100.3, l: 99.9, c: 100.2 };
  history.push(candle);
  const signal = br.update(candle, history);
  return { inputTimestamp: candle.t, signal, battleTimestamps: br.battleZone?.candles.map(x => x.t), stubbed: ['_updateKeyLevels', '_updateNTZ'], actualMethods: ['update', '_detectRetest', '_calcATR', '_isInvalidated'] };
});
probe('break_retest_flag_includes_current', () => {
  const BR = require(path.join(root, 'modules/BreakAndRetest'));
  const br = new BR(() => Config.get('strategies.BreakRetest'), () => Config.get('exitContracts.BreakRetest'));
  br.atr = 1;
  br.activeBreak = { levelTests: 2 };
  const first = { ...bar(0), o: 100.4, h: 101, l: 100.3, c: 100.6 };
  const second = { ...bar(1), o: 100.7, h: 101.1, l: 100.5, c: 100.9 };
  const current = { ...bar(2), o: 101, h: 103.2, l: 100.8, c: 103 };
  br.battleZone = { direction: 'bullish', level: 100, flagHigh: 101.1, flagLow: 100.3, candles: [first, second, current], breakoutHigh: 104 };
  const priorFlagHigh = br.battleZone.flagHigh;
  const signal = br._readBattleZone(current, [first, second, current]);
  return { priorFlagHigh, close: current.c, currentHigh: current.h, resultingFlagHigh: br.battleZone?.flagHigh, signal, stubbed: [], injected: 'existing battle-zone state; valid OHLC breakout, no defending wick alternative' };
});
probe('sms_fixed_length_freshness', () => {
  const SMS = require(path.join(root, 'modules/SmartMoneySweep'));
  const sms = new SMS(() => ({ ...Config.get('strategies.SmartMoneySweep'), vpLookbackBars: 30 }));
  const stubbed = {
    _buildVpSlice: x => x, _computeVolumeProfile: () => ({ vah: 102, val: 98, poc: 100, profileBias: 1 }),
    _updateIVB: () => {}, _smaVolume: () => 1000, _computeATR: () => 1,
    _inCashSession: () => true, _inValidSession: () => true,
    _classifyCandle: () => ({}), _updateCVD: () => {}, _computeCVDDivergence: () => ({}),
    _detectExhaustion: () => ({}), _detectSweeps: () => ({ 1: { long: true, short: false } }),
    _scoreLong: () => ({ conditionsMet: 7, rawConfidence: 100, details: ['synthetic scoring boundary'] }),
    _computeExitLevels: () => ({ stopLoss: 99, takeProfit: 102 }),
  };
  Object.assign(sms, stubbed);
  const first = Array.from({ length: 250 }, (_, i) => bar(i));
  const shifted = Array.from({ length: 250 }, (_, i) => bar(i + 1));
  const growing = Array.from({ length: 251 }, (_, i) => bar(i));
  const a = sms.update(first.at(-1), first);
  const b = sms.update(shifted.at(-1), shifted);
  const c = sms.update(growing.at(-1), growing);
  return { firstTimestamp: first.at(-1).t, shiftedTimestamp: shifted.at(-1).t, firstSignal: !!a, shiftedWindowSignal: !!b, growingWindowControl: !!c, lastLongSweepBar: sms.lastLongSweepBar, stubbed: Object.keys(stubbed), actualMethods: ['_update freshness, consumption and normalization', '_detectTimeframe'], limit: 'isolates freshness identity; does not prove natural sweep scoring' };
});
probe('selection_tie_and_intent_boundary', () => {
  const history = Array.from({ length: 220 }, (_, i) => ({ ...bar(i), symbol: 'TSLA', timeframe: '15m' }));
  const indicators = { atr: 1, rsi: 50, trend: 'bullish' };
  const extras = { price: 100, symbol: 'TSLA', timeframe: '15m', mtf: { confluence: null, indicators: {}, candles: {} } };
  const originalRegistered = orch.registeredStrategies;
  const originalActive = orch.strategies;
  const originalBuiltin = orch.builtinStrategies;
  const runCandidates = candidates => {
    orch.registeredStrategies = candidates;
    orch.strategies = candidates;
    orch.builtinStrategies = new Set();
    return orch.evaluate(indicators, [], null, history, extras);
  };
  try {
    const make = (name, direction, target) => ({ name, evaluate: () => ({ direction, confidence: 0.8, reason: 'synthetic candidate boundary', timeframe: '15m', potentialUpside: target, exitContractHint: { stopLossPercent: -1, takeProfitPercent: target } }) });
    const candidates = [make('RSI', 'sell', 1), make('CandlePattern', 'buy', 4), make('MarketRegime', 'buy', 5)];
    const first = runCandidates(candidates);
    const reordered = runCandidates([...candidates].reverse());
    let consumed = 0;
    orch.symbolStrategyModules.set('OpeningRangeBreakout', new Map([['TSLA', new Map([['15m', {
      update: () => ({ direction: 'buy', confidence: 0.9, reason: 'synthetic FVG setup output', orderType: 'LIMIT', limitPrice: 99, exitContractHint: { stopLossPercent: -1, takeProfitPercent: 2 } }),
      consumeSignal: () => { consumed += 1; },
    }]])]]));
    const actualWrapper = originalRegistered.find(x => x.name === 'OpeningRangeBreakout');
    const orb = runCandidates([actualWrapper]);
    return {
      tieFirst: { winner: first.winnerStrategy, confluence: first.confluence, candidates: first.allResults.map(x => ({ name: x.strategyName, score: x.rankingScore, reason: x.rejectReason })) },
      tieReordered: { winner: reordered.winnerStrategy, confluence: reordered.confluence },
      orb: { winner: orb.winnerStrategy, candidateOrderType: orb.allResults[0]?.orderTypeHint, candidateLimit: orb.allResults[0]?.limitPrice, outputHasOrderType: Object.hasOwn(orb, 'orderTypeHint'), outputHasLimit: Object.hasOwn(orb, 'limitPrice'), consumed, contractStopPercent: orb.exitContract?.stopLossPercent },
      stubbed: ['candidate evaluators for tie', 'scoped ORB module update/consumeSignal'], actualMethods: ['StrategyOrchestrator.evaluate', 'registered OpeningRangeBreakout evaluator'], limit: 'proves arbitration and intent propagation; does not prove natural signal generation or broker execution',
    };
  } finally {
    orch.registeredStrategies = originalRegistered;
    orch.strategies = originalActive;
    orch.builtinStrategies = originalBuiltin;
  }
});
probe('leaderboard_partial_duplicate_events', () => {
  const vm = require('vm');
  const ogz = { register: () => {} };
  const sandbox = { window: { OGZ: ogz }, document: { getElementById: () => null, addEventListener: () => {} }, console };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'public/js/panels/strategy-leaderboard.js'), 'utf8'), sandbox);
  const board = sandbox.window.OGZStrategyLeaderboard;
  const first = { action: 'SELL', strategy: 'RSI', pnl: 5, tradeId: 'synthetic-trade', fillId: 'first', isPartialClose: true };
  const final = { action: 'SELL', strategy: 'RSI', pnl: -1, tradeId: 'synthetic-trade', fillId: 'final', isPartialClose: false };
  board.record(first); board.record(final);
  const afterTwoFills = { ...board._book.get('RSI') };
  board.record(final);
  const afterDuplicate = { ...board._book.get('RSI') };
  board.record({ action: 'SELL', strategy: 'RSI', pnl: 0, tradeId: 'synthetic-zero', fillId: 'zero' });
  return { afterTwoFills, afterDuplicate, afterZeroPnlClose: { ...board._book.get('RSI') }, actualMethod: 'StrategyLeaderboard.record', stubbed: ['DOM absent; rendering returns without a mount'], limit: 'actual browser consumer in a VM with synthetic frames; no browser connection or real trade data' };
});
console.log('LIFECYCLE_DIAGNOSTIC_JSON=' + JSON.stringify({ createdAt: new Date().toISOString(), results }, null, 2));
process.exit(results.some(x => x.status === 'diagnostic_error') ? 2 : 0);
