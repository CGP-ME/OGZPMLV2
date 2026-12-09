'use strict';
// Finite production-method observations in the mandatory disposable sandbox.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const source = JSON.parse(fs.readFileSync(path.join(__dirname, 'sources.json')));
if (process.argv.includes('--candidate')) {
  const bodies = JSON.parse(fs.readFileSync(path.join(__dirname, 'candidate.json')));
  for (const [file, body] of Object.entries(bodies.files)) fs.writeFileSync(file, body);
  Object.assign(source, bodies.hashes);
}
for (const [file, expected] of Object.entries(source)) assert.equal(hash(fs.readFileSync(file)), expected, file);
const env = path.join(__dirname, 'synthetic.env');
fs.writeFileSync(env, 'ALPACA_API_KEY=fixture\nALPACA_API_SECRET=fixture\nKRAKEN_API_KEY=fixture\nKRAKEN_API_SECRET=fixture\nWEBSOCKET_AUTH_TOKEN=fixture\n');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = env;
Date.now = () => Date.UTC(2026, 11, 8, 17);
const Config = require(root + '/foundation/ConfigLoader');
Config.load({ role: 'bot', silent: true });
const { StrategyOrchestrator } = require(root + '/core/StrategyOrchestrator');
const Mtf = require(root + '/modules/MultiTimeframeAdapter');
const { TIMEFRAME_MS } = require(root + '/core/TimeframeEngine');
const TradingLoop = require(root + '/core/TradingLoop');
const Executor = require(root + '/core/OrderExecutor');
const state = require(root + '/core/StateManager').getInstance();
const writer = require(root + '/core/DecisionAutopsyLogger');
const { StrategySignalSchema, PositionSizingSchema } = require(root + '/core/dto/DecisionLedgerSchema');
const orch = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
const names = orch.registeredStrategies.map(item => item.name);
assert.equal(names.length, 16);
const scope = { symbol: 'SYNTHETIC-USD', brokerId: 'kraken', accountId: 'synthetic-confirmation',
  accountIdSource: 'fixture', assetClass: 'crypto', executionMode: 'paper' };
const histories = {};
const mtf = new Mtf(orch._buildMtfAdapterConfig());
for (const timeframe of Config.get('orchestrator.mtfTimeframes')) {
  const duration = TIMEFRAME_MS[timeframe];
  histories[timeframe] = Array.from({ length: 90 }, (_, i) => {
    const etime = Date.now() - (89 - i) * duration;
    const c = 100 + i * 0.25 + Math.sin(i * 1.7) * 2;
    return { ...scope, timeframe, t: etime - duration, timestamp: etime - duration,
      etime, o: c - 0.15, h: c + 0.3, l: c - 0.3, c, v: 100 + i, historyComplete: true };
  });
  for (const candle of histories[timeframe]) mtf.ingestCandle(candle, timeframe);
}
const closed = histories['15m'].at(-1);
const snapshot = mtf.captureDecisionSnapshot(closed);
const ctx = { extras: { ...scope, timeframe: '15m', price: closed.c, mtf: snapshot },
  priceHistory: histories['15m'], indicators: { rsi: 48, ema20: 120, ema50: 119, atr: 2, trend: 'bullish' } };
const makeCandidate = (name, direction = 'buy', timeframe = '15m') => ({ strategyName: name, direction,
  timeframe, confidence: 0.8, rankingScore: 0.8,
  decisionAttribution: { baseConfidence: 0.8, contributors: [] } });
const observations = [];
function save(changes) {
  const view = Config.getSettingsView();
  const result = Config.saveSettings({ requestId: 'isolated-entry-confirmation', expectedRevision: view.configuration.settings,
    expectedSettingsHash: view.configuration.settingsHash, changes });
  assert.equal(result.success, true, JSON.stringify(result));
  return result;
}
const policiesBefore = Object.fromEntries(names.map(name => [name, structuredClone(Config.getStrategyEntryInput(name).policy)]));
for (const name of names) {
  const input = Config.getStrategyEntryInput(name);
  assert.deepEqual(input.issues, []);
  assert.equal(input.policy.calibration, 'provisional');
  for (const direction of ['buy', 'sell']) {
    const candidate = makeCandidate(name, direction);
    const receipt = orch._evaluateEntryConfirmation(candidate, ctx, input);
    assert.equal(receipt.owner, name);
    assert.equal(receipt.eligible, true);
    assert.equal(receipt.scoreBonus, 0);
    assert.equal(candidate.rankingScore, 0.8);
    assert.equal(receipt.sizingMultiplier, 1);
    assert.equal(receipt.unavailableCount, 0);
    observations.push({ kind: 'neutral_owner', receipt });
  }
}
const saveView = Config.getSettingsView();
console.log('SETTINGS_VIEW_KEYS ' + JSON.stringify({ keys: Object.keys(saveView), configuration: saveView.configuration }));
save({ 'strategies.CandlePattern.entryConfirmation.minimumConfirmations': 1,
  'strategies.CandlePattern.entryConfirmation.scoreBonusPerConfirmation': 0.01,
  'strategies.CandlePattern.entryConfirmation.baseSizeMultiplier': 1.25,
  'strategies.CandlePattern.entryConfirmation.sizeBonusPerConfirmation': 0.1 });
for (const name of names.filter(name => name !== 'CandlePattern')) {
  assert.deepEqual(Config.getStrategyEntryInput(name).policy, policiesBefore[name], 'hot update crossed owner: ' + name);
}
for (const example of [
  { name: 'long_confirmed', direction: 'buy', timeframe: '15m', confirmed: 3, eligible: true },
  { name: 'short_conflicts', direction: 'sell', timeframe: '15m', confirmed: 0, eligible: false },
  { name: 'higher_only', direction: 'buy', timeframe: '4h', confirmed: 1, eligible: true },
  { name: 'no_higher_frame', direction: 'buy', timeframe: '1d', confirmed: 0, eligible: false },
]) {
  const candidate = makeCandidate('CandlePattern', example.direction, example.timeframe);
  const receipt = orch._evaluateEntryConfirmation(candidate, ctx, Config.getStrategyEntryInput('CandlePattern'));
  assert.equal(receipt.confirmedCount, example.confirmed, example.name);
  assert.equal(receipt.eligible, example.eligible, example.name);
  assert.equal(receipt.sizingMultiplier, 1.25 + 0.1 * example.confirmed);
  observations.push({ kind: example.name, receipt });
}
const absentCtx = { ...ctx, extras: { ...ctx.extras, mtf: { candleEndTime: closed.etime, candles: {}, indicators: {}, confluence: null } } };
const missing = orch._evaluateEntryConfirmation(makeCandidate('CandlePattern'), absentCtx, Config.getStrategyEntryInput('CandlePattern'));
assert.equal(missing.eligible, false);
assert.equal(missing.unavailableCount, 3);
assert.ok(missing.checks.every(check => check.values === null));
observations.push({ kind: 'missing_evidence', receipt: missing });

// Use the real producer to verify a future native update cannot enter this decision.
mtf.ingestCandle({ ...histories['1h'].at(-1), t: closed.etime, etime: closed.etime + TIMEFRAME_MS['1h'], c: 1 }, '1h');
assert.deepEqual(mtf.captureDecisionSnapshot(closed).indicators['1h'], snapshot.indicators['1h']);

function evaluate(evaluationContext = ctx, direction = 'buy') {
  for (const strategy of [...orch.registeredStrategies]) orch.removeStrategy(strategy.name);
  for (const [name, confidence] of [['CandlePattern', 0.8], ['MarketRegime', 0.9]]) {
    orch.registerStrategy({ name, evaluate: () => ({ confidence,
      direction: name === 'CandlePattern' ? direction : (direction === 'buy' ? 'sell' : 'buy'), timeframe: '15m',
      reason: `Synthetic ${name} proposal`, exitContractHint: { stopLossPercent: -1, takeProfitPercent: 2 } }) });
  }
  return orch.evaluate(evaluationContext.indicators, [], null, evaluationContext.priceHistory, evaluationContext.extras);
}
const beforeRequired = evaluate();
assert.equal(beforeRequired.winnerStrategy, 'MarketRegime');
save({ 'strategies.MarketRegime.entryConfirmation.minimumConfirmations': 1 });
const output = evaluate();
assert.equal(output.winnerStrategy, 'CandlePattern');
assert.equal(output.filteredResults.find(row => row.strategyName === 'MarketRegime').rejectedBy, 'strategy_entry_confirmation');
assert.equal(output.sizingContributors.strategyEntryMultiplier, 1.55);
assert.equal(output.sizingMultiplier, output.sizingContributors.sameDirectionMultiplier * output.sizingContributors.regimeMultiplier * 1.55);
const loop = Object.create(TradingLoop.prototype);
const signals = output.allResults.map((row, i) => loop._ledgerStrategySignal(row, i, ctx.indicators));
const parsed = StrategySignalSchema.parse(signals[0]);
assert.deepEqual(parsed.decisionAttribution.entryConfirmation, output.entryConfirmation);
const persisted = writer.writeAutopsy({ fixture: true, source: 'entry_scaffolding_probe', signals,
  filtered: loop._autopsyCompetingStrategies(output), sizingContributors: output.sizingContributors });
assert.equal(persisted.persisted, true);
const disk = JSON.parse(fs.readFileSync(persisted.path, 'utf8').trim().split('\n').at(-1));
assert.deepEqual(disk.signals, signals);
observations.push({ kind: 'qualification_before_selection', originalWinner: beforeRequired.winnerStrategy,
  winner: output.winnerStrategy, rejected: output.filteredResults,
  sizingContributors: output.sizingContributors, persistedSignals: disk.signals });

assert.equal(state.initializeFreshState(10000, { source: 'synthetic-entry-scaffold' }).success, true);
const executor = new Executor({ paperTrading: true, backtestMode: false, config: scope });
for (const action of ['BUY', 'SELL_SHORT']) {
  const bearishMtf = new Mtf(orch._buildMtfAdapterConfig());
  for (const [tf, rows] of Object.entries(histories)) for (const row of rows) {
    bearishMtf.ingestCandle({ ...row, o: 300 - row.o, h: 300 - row.l,
      l: 300 - row.h, c: 300 - row.c }, tf);
  }
  const bearish = { ...ctx, extras: { ...ctx.extras, mtf: bearishMtf.captureDecisionSnapshot(closed) } };
  const selected = action === 'BUY' ? output : evaluate(bearish, 'sell');
  assert.equal(selected.entryConfirmation.direction, action === 'BUY' ? 'buy' : 'sell');
  const plan = executor._buildEntryPlan({ decision: { action, confidence: selected.confidence },
    symbol: scope.symbol, timeframe: '15m', price: closed.c, priceHistory: ctx.priceHistory,
    positionSize: 100, currentBalance: 10000, currentEquity: 10000, tradeConfidence: output.confidence / 100,
    confidenceMultiplier: 1, orchResult: selected, entryVolatility: 0.01 });
  assert.equal(plan.requestedSizeUsd, 100 * selected.sizingMultiplier);
  assert.deepEqual(plan.sizingContributors, selected.sizingContributors);
  assert.deepEqual(plan.entryConfirmation, selected.entryConfirmation);
  const sizing = PositionSizingSchema.parse({ basePercent: 0.01, confidenceMultiplier: 1,
    confluenceMultiplier: plan.sizingMultiplier, finalPercent: plan.sizeUsd / 10000,
    finalSizeUsd: plan.sizeUsd, formula: 'fixture', sizingContributors: plan.sizingContributors,
    entryConfirmation: plan.entryConfirmation });
  assert.deepEqual(sizing.entryConfirmation, plan.entryConfirmation);
  observations.push({ kind: 'actual_entry_planner', action, size: sizing, requestedSizeUsd: plan.requestedSizeUsd,
    cap: plan.absoluteCapSizeUsd, entryStrategy: plan.entryStrategy, exitOwner: plan.exitContract.strategyName });
}
const invalidView = Config.getSettingsView();
const invalid = Config.saveSettings({ requestId: 'isolated-invalid-confirmation', expectedRevision: invalidView.configuration.settings,
  expectedSettingsHash: invalidView.configuration.settingsHash,
  changes: { 'strategies.CandlePattern.entryConfirmation.timeframes': ['1h', '1h'] } });
assert.equal(invalid.success, false);
assert.equal(invalid.reason, 'invalid_strategy_entry_confirmation');
assert.deepEqual(Config.getStrategyEntryInput('CandlePattern').policy.timeframes, ['1h', '4h', '1d']);
observations.push({ kind: 'invalid_edit_rejected_without_publication', result: invalid });
console.log('ENTRY_SCAFFOLD_RECEIPT ' + JSON.stringify({ source, observations,
  proof: { ownerCount: names.length, realMtfProducer: true, realSelector: true, persistedAndReadBack: true,
    hotConfigurationIsolation: true, realEntryPlanner: true },
  limits: ['Synthetic candles and candidate callbacks; no built-in signal or broker-fill claim.',
    'Planner cases do not submit orders. Native replay and paper activation are separate.'] }));
process.exit(0);
