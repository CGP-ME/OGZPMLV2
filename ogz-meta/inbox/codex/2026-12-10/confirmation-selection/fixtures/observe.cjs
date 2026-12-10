'use strict';
// Real production selection, MTF, narration, planner and persisted serializers.
// Candidate callbacks and candles are synthetic; no broker/order assertion.
const fs = require('node:fs');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
const phase = process.argv[2];
assert.ok(['before', 'after'].includes(phase));
const source = JSON.parse(fs.readFileSync(__dirname + '/sources-' + phase + '.json'));
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
for (const [name, digest] of Object.entries(source)) assert.equal(sha(fs.readFileSync(name)), digest, name);
const originalSettings = fs.readFileSync('config/settings.json');
fs.writeFileSync(__dirname + '/synthetic.env', 'ALPACA_API_KEY=fixture\nALPACA_API_SECRET=fixture\nKRAKEN_API_KEY=fixture\nKRAKEN_API_SECRET=fixture\nWEBSOCKET_AUTH_TOKEN=fixture\n');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = __dirname + '/synthetic.env';
Date.now = () => Date.UTC(2026, 11, 10, 9);
const Config = require(root + '/foundation/ConfigLoader');
Config.load({ role: 'bot', silent: true });
const { StrategyOrchestrator } = require(root + '/core/StrategyOrchestrator');
const { getNarrator } = require(root + '/core/TradeNarrator');
const Mtf = require(root + '/modules/MultiTimeframeAdapter');
const { TIMEFRAME_MS } = require(root + '/core/TimeframeEngine');
const TradingLoop = require(root + '/core/TradingLoop');
const Executor = require(root + '/core/OrderExecutor');
const state = require(root + '/core/StateManager').getInstance();
const writer = require(root + '/core/DecisionAutopsyLogger');
const { OrchestratorDecisionSchema } = require(root + '/core/dto/DecisionLedgerSchema');
const orch = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
const narrator = getNarrator();
assert.equal(narrator.user, true);
const emitted = [];
narrator.setWebSocketClient({ readyState: 1, bufferedAmount: 0, send: text => emitted.push(JSON.parse(text)) });
const scope = { symbol: 'SYNTHETIC-USD', brokerId: 'kraken', accountId: 'synthetic-selector',
  accountIdSource: 'fixture', assetClass: 'crypto', executionMode: 'paper' };
const histories = {};
const bullish = new Mtf(orch._buildMtfAdapterConfig());
const bearish = new Mtf(orch._buildMtfAdapterConfig());
for (const timeframe of Config.get('orchestrator.mtfTimeframes')) {
  const duration = TIMEFRAME_MS[timeframe];
  histories[timeframe] = Array.from({ length: 90 }, (_, i) => {
    const etime = Date.now() - (89 - i) * duration;
    const c = 100 + i * 0.25 + Math.sin(i * 1.7) * 2;
    return { ...scope, timeframe, t: etime - duration, timestamp: etime - duration,
      etime, o: c - 0.15, h: c + 0.3, l: c - 0.3, c, v: 100 + i, historyComplete: true };
  });
  for (const row of histories[timeframe]) {
    bullish.ingestCandle(row, timeframe);
    bearish.ingestCandle({ ...row, o: 300 - row.o, h: 300 - row.l, l: 300 - row.h, c: 300 - row.c }, timeframe);
  }
}
const closed = histories['15m'].at(-1);
const snapshots = { bullish: bullish.captureDecisionSnapshot(closed), bearish: bearish.captureDecisionSnapshot(closed),
  absent: { candleEndTime: closed.etime, candles: {}, indicators: {}, confluence: null } };
const indicators = { rsi: 48, ema20: 120, ema50: 119, atr: 2, trend: 'bullish' };
const loop = Object.create(TradingLoop.prototype);
assert.equal(state.initializeFreshState(10000, { source: 'synthetic-selection' }).success, true);
const executor = new Executor({ paperTrading: true, backtestMode: false, config: scope });
const owners = ['CandlePattern', 'MarketRegime'];
const originalThreshold = Config.get('confidence.minStrategyConfidence');
function save(changes) {
  const view = Config.getSettingsView();
  const result = Config.saveSettings({ requestId: 'isolated-confirmation-selection',
    expectedRevision: view.configuration.settings, expectedSettingsHash: view.configuration.settingsHash, changes });
  assert.equal(result.success, true, JSON.stringify(result));
}
const cases = [
  { name: 'score_before_confirmation', proposals: [['CandlePattern', 'sell', 0.9], ['MarketRegime', 'buy', 0.8]], winner: 'CandlePattern', basis: 'ranking_score' },
  { name: 'long_more_confirmed', proposals: [['CandlePattern', 'sell', 0.8], ['MarketRegime', 'buy', 0.8]], winner: 'MarketRegime', basis: 'higher_timeframe_confirmations' },
  { name: 'registration_order_reversed', proposals: [['MarketRegime', 'buy', 0.8], ['CandlePattern', 'sell', 0.8]], winner: 'MarketRegime', basis: 'higher_timeframe_confirmations' },
  { name: 'short_more_confirmed', snapshot: 'bearish', proposals: [['CandlePattern', 'buy', 0.8], ['MarketRegime', 'sell', 0.8]], winner: 'MarketRegime', basis: 'higher_timeframe_confirmations' },
  { name: 'same_direction_owner_controls', proposals: [['CandlePattern', 'buy', 0.8], ['MarketRegime', 'buy', 0.8]],
    changes: { 'strategies.CandlePattern.entryConfirmation.timeframes': ['1h'], 'strategies.MarketRegime.entryConfirmation.baseSizeMultiplier': 1.25 },
    winner: 'MarketRegime', basis: 'higher_timeframe_confirmations' },
  { name: 'unresolved_equal_count_different_targets', proposals: [['CandlePattern', 'buy', 0.8], ['MarketRegime', 'buy', 0.8]], winner: 'CandlePattern', basis: 'candidate_order_unresolved_upside' },
  { name: 'missing_higher_evidence_explicit', snapshot: 'absent', proposals: [['CandlePattern', 'buy', 0.8], ['MarketRegime', 'sell', 0.8]], winner: 'CandlePattern', basis: 'candidate_order_unresolved_upside' },
  { name: 'no_qualified_winner', proposals: [['CandlePattern', 'buy', 0.8], ['MarketRegime', 'sell', 0.8]],
    changes: { 'confidence.minStrategyConfidence': 0.95 }, winner: null, basis: 'no_qualified_candidate' },
];
const observations = [];
for (const example of cases) {
  const reset = { 'confidence.minStrategyConfidence': originalThreshold };
  for (const owner of owners) Object.assign(reset, {
    [`strategies.${owner}.entryConfirmation.timeframes`]: ['1h', '4h', '1d'],
    [`strategies.${owner}.entryConfirmation.baseSizeMultiplier`]: 1,
  });
  save({ ...reset, ...example.changes });
  for (const strategy of [...orch.registeredStrategies]) orch.removeStrategy(strategy.name);
  for (const [name, direction, confidence] of example.proposals) {
    orch.registerStrategy({ name, evaluate: () => ({ confidence, direction, timeframe: '15m',
      reason: 'Synthetic selection proposal for ' + name,
      exitContractHint: { stopLossPercent: -1, takeProfitPercent: name === 'CandlePattern' ? 2 : 3 } }) });
  }
  const beforeEvents = emitted.length;
  const output = orch.evaluate(indicators, [], null, histories['15m'], {
    ...scope, timeframe: '15m', price: closed.c, mtf: snapshots[example.snapshot || 'bullish'],
  });
  const expectedWinner = phase === 'before' && example.winner !== null ? example.proposals[0][0] : example.winner;
  assert.equal(output.winnerStrategy, expectedWinner, example.name);
  assert.equal(output.allResults.length, 2, example.name);
  const event = emitted.slice(beforeEvents).find(row => row.event === 'strategy_eval');
  assert.ok(event, example.name + ' narrator event');
  if (phase === 'after') {
    if (output.winnerStrategy === null) {
      assert.equal(event.winner, null);
      assert.match(event.text, /No strategy qualified/);
    } else assert.equal(event.winner.label, narrator.labelFor(output.winnerStrategy));
  }
  const winnerIndex = output.allResults.findIndex(row => row.strategyName === output.winnerStrategy);
  const competitors = output.allResults.map((row, i) => loop._ledgerCompetingStrategy(row, i, winnerIndex < 0 ? null : winnerIndex));
  assert.deepEqual(competitors, loop._autopsyCompetingStrategies(output));
  const record = OrchestratorDecisionSchema.parse({ winnerStrategy: output.winnerStrategy,
    finalConfidence: output.confidence / 100, reason: output.reasons.join('; '), competingStrategies: competitors,
    ...(winnerIndex < 0 ? {} : { decisionAttribution: loop._ledgerDecisionAttribution(output.allResults[winnerIndex], winnerIndex) }) });
  const persisted = writer.writeAutopsy({ fixture: true, case: example.name, orchestratorDecision: record });
  assert.equal(persisted.persisted, true);
  const disk = JSON.parse(fs.readFileSync(persisted.path, 'utf8').trim().split('\n').at(-1));
  assert.deepEqual(disk.orchestratorDecision, record);
  let plan = null;
  if (winnerIndex >= 0) {
    const action = output.direction === 'buy' ? 'BUY' : 'SELL_SHORT';
    const planned = executor._buildEntryPlan({ decision: { action, confidence: output.confidence },
      symbol: scope.symbol, timeframe: '15m', price: closed.c, priceHistory: histories['15m'], positionSize: 100,
      currentBalance: 10000, currentEquity: 10000, tradeConfidence: output.confidence / 100,
      confidenceMultiplier: 1, orchResult: output, entryVolatility: 0.01 });
    assert.equal(planned.entryStrategy, output.winnerStrategy);
    assert.equal(planned.exitContract.strategyName, output.winnerStrategy);
    assert.equal(planned.requestedSizeUsd, 100 * output.sizingMultiplier);
    assert.deepEqual(planned.entryConfirmation, output.entryConfirmation);
    plan = { action, owner: planned.entryStrategy, exitContract: planned.exitContract,
      requestedSizeUsd: planned.requestedSizeUsd, sizingContributors: planned.sizingContributors };
  }
  if (phase === 'after') {
    for (const row of output.allResults) {
      const selection = row.decisionAttribution.selection;
      assert.equal(selection.basis, example.basis, example.name);
      assert.equal(selection.selected, row.strategyName === example.winner);
      assert.equal(selection.winnerStrategy, example.winner);
      assert.equal(selection.pendingTieBreaker, example.basis === 'candidate_order_unresolved_upside' ? 'potential_upside' : null);
    }
    if (example.name === 'same_direction_owner_controls') {
      assert.ok(output.reasons.some(reason => reason.includes('Supporting: CandlePattern')));
      assert.ok(!output.reasons.some(reason => reason.includes('Supporting: MarketRegime')));
      assert.equal(plan.sizingContributors.strategyEntryMultiplier, 1.25);
      assert.equal(plan.exitContract.takeProfitPercent, 3);
    }
    if (example.snapshot === 'absent') for (const row of output.allResults) {
      const receipt = row.entryConfirmation;
      assert.equal(receipt.confirmedCount, 0);
      assert.equal(receipt.unavailableCount, 3);
      assert.ok(receipt.checks.every(check => check.values === null && check.status === 'unavailable'));
    }
  }
  observations.push({ name: example.name, intendedWinner: example.winner, actualWinner: output.winnerStrategy,
    action: output.action, narrator: event, reasons: output.reasons, competitors: disk.orchestratorDecision.competingStrategies,
    plan, fixtureChanges: example.changes || {} });
}
fs.writeFileSync('config/settings.json', originalSettings);
for (const [name, digest] of Object.entries(source)) assert.equal(sha(fs.readFileSync(name)), digest, name);
console.log('CONFIRMATION_SELECTION_RECEIPT ' + JSON.stringify({ phase, source, observations,
  limits: ['Synthetic native-shaped candles and candidate callbacks; not built-in signal generation.',
    'Actual MTF, selector, narrator, ledger serializers and entry planner; no order submission or live browser.'] }));
process.exit(0);
