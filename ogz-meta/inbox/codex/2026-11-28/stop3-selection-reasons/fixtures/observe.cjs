'use strict';

// Synthetic strategy callbacks; real selection, receipt methods and autopsy writer.
// Run only through scripts/test-isolated.py. No broker or operator state is used.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const root = process.cwd();
const phase = process.argv[2];
assert.ok(['before', 'after'].includes(phase));
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const capsulePath = process.argv[3];
let sourceReference = 'working-snapshot';
if (capsulePath) {
  const capsule = JSON.parse(fs.readFileSync(path.resolve(root, capsulePath), 'utf8'));
  sourceReference = capsule.sourceRef;
  for (const [file, item] of Object.entries(capsule.files)) {
    assert.ok(!path.isAbsolute(file) && !file.split('/').includes('..'));
    assert.equal(sha(item.content), item.sha256);
    fs.writeFileSync(path.join(root, file), item.content);
  }
}
const env = path.join(__dirname, 'synthetic.env');
fs.writeFileSync(env, 'ALPACA_API_KEY=fixture\nALPACA_API_SECRET=fixture\nKRAKEN_API_KEY=fixture\nKRAKEN_API_SECRET=fixture\nWEBSOCKET_AUTH_TOKEN=fixture\n');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = env;
// Keep production contract creation timestamps comparable across before/after runs.
Date.now = () => 1795896000000;
const ConfigLoader = require(root + '/foundation/ConfigLoader');
ConfigLoader.load({ role: 'bot', silent: true });
const { StrategyOrchestrator } = require(root + '/core/StrategyOrchestrator');
const TradingLoop = require(root + '/core/TradingLoop');
const logger = require(root + '/core/DecisionAutopsyLogger');
const { OrchestratorDecisionSchema } = require(root + '/core/dto/DecisionLedgerSchema');
const loop = Object.create(TradingLoop.prototype);
const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '15m' });
for (const strategy of [...orchestrator.registeredStrategies]) orchestrator.removeStrategy(strategy.name);
const indicators = { rsi: 48, ema20: 100, ema50: 99, atr: 2, trend: 'bullish' };
const candles = Array.from({ length: 40 }, (_, i) => ({ symbol: 'SYNTHETIC-USD', timeframe: '15m',
  timestamp: Date.now() - (40 - i) * 900000, o: 99, h: 102, l: 98, c: 100, v: 10 }));
const extras = { symbol: 'SYNTHETIC-USD', timeframe: '15m', price: 100,
  mtf: { confluence: null, indicators: {}, candles: {} } };
const cases = [
  { name: 'lower_rank', signals: [['CandlePattern', 0.6, 'sell'], ['MarketRegime', 0.8, 'buy']], winner: 'MarketRegime' },
  { name: 'exact_tie', signals: [['CandlePattern', 0.8, 'buy'], ['MarketRegime', 0.8, 'sell']], winner: 'CandlePattern' },
  { name: 'reversed_exact_tie', signals: [['MarketRegime', 0.8, 'sell'], ['CandlePattern', 0.8, 'buy']], winner: 'MarketRegime' },
  { name: 'no_qualified_winner', signals: [['CandlePattern', 0.2, 'buy'], ['MarketRegime', 0.1, 'sell']], winner: null },
  { name: 'below_threshold_competitor', signals: [['CandlePattern', 0.8, 'buy'], ['MarketRegime', 0.2, 'sell']], winner: 'CandlePattern' },
  { name: 'capped_public_scores', signals: [['EMASMACrossover', 0.95, 'buy'], ['MarketRegime', 1, 'sell']], winner: 'EMASMACrossover',
    regime: { currentRegime: 'trending', confidence: 0.9 }, volumeProfile: { poc: 90, vah: 95, val: 85 } },
  { name: 'contract_filtered', signals: [['CandlePattern', 0.8, 'buy'], ['RSI', 0.5, 'buy']], winner: 'CandlePattern' },
  { name: 'no_signals', signals: [], winner: null },
];
const rows = [];
const decisions = [];
let errorReceipt;
for (const example of cases) {
  for (const strategy of [...orchestrator.registeredStrategies]) orchestrator.removeStrategy(strategy.name);
  for (const [name, confidence, direction] of example.signals) {
    orchestrator.registerStrategy({ name, evaluate: () => ({ confidence, direction,
      timeframe: '15m', reason: `Synthetic ${example.name} input` }) });
  }
  const output = orchestrator.evaluate(indicators, [], example.regime || null, candles,
    { ...extras, volumeProfile: example.volumeProfile });
  assert.equal(output.winnerStrategy, example.winner, example.name);
  assert.deepEqual(output.unavailableStrategies, [], example.name);
  const beforeReceipt = JSON.stringify(output);
  const attribution = loop._ledgerWinnerAttribution(output.allResults, output.winnerStrategy);
  const entry = output.allResults.map((candidate, index) => phase === 'before'
    ? loop._ledgerCompetingStrategy(candidate, index, output.winnerStrategy, attribution.winnerIndex)
    : loop._ledgerCompetingStrategy(candidate, index, attribution.winnerIndex));
  const autopsy = loop._autopsyCompetingStrategies(output);
  assert.deepEqual(autopsy, entry, example.name);
  const filtered = output.filteredResults.map((candidate, index) => loop._ledgerFilteredStrategy(candidate, index));
  const decision = { winnerStrategy: output.winnerStrategy, finalConfidence: output.confidence / 100,
    winnerAttribution: attribution, reason: output.reasons.join('; '), competingStrategies: entry };
  const parsed = OrchestratorDecisionSchema.safeParse(decision);
  assert.equal(parsed.success, true, parsed.error?.message);
  assert.deepEqual(parsed.data.competingStrategies.map(({ rejected, rejectReason }) => ({ rejected, rejectReason })),
    entry.map(({ rejected, rejectReason }) => ({ rejected, rejectReason })));
  assert.equal(JSON.stringify(output), beforeReceipt, 'recording must not mutate the decision');
  if (phase === 'before') {
    for (const row of entry) assert.equal(row.rejectReason, row.name === output.winnerStrategy ? null : 'Lower confidence than winner');
  } else {
    const winner = output.allResults.find(candidate => candidate.rejected === false);
    assert.equal(winner?.strategyName || null, output.winnerStrategy);
    for (const [index, row] of entry.entries()) {
      assert.equal(row.rejected, output.allResults[index].rejected);
      assert.equal(row.rejectReason, output.allResults[index].rejectReason);
    }
    if (example.name.includes('exact_tie')) assert.match(entry[1].rejectReason, /Equal ranking score.*existing candidate order/);
    if (example.name === 'no_qualified_winner') for (const row of entry) assert.match(row.rejectReason, /did not meet selection threshold/);
    if (example.name === 'below_threshold_competitor') assert.match(entry[1].rejectReason, /did not meet selection threshold/);
    if (['lower_rank', 'capped_public_scores'].includes(example.name)) assert.match(entry[1].rejectReason, /Lower ranking score/);
  }
  if (example.name === 'capped_public_scores') {
    assert.equal(entry[0].adjustedConfidence, 1);
    assert.equal(entry[1].adjustedConfidence, 1);
    assert.ok(output.allResults[0].decisionAttribution.selectionScore.final > output.allResults[1].decisionAttribution.selectionScore.final);
  }
  if (example.name === 'contract_filtered') {
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].name, 'RSI');
    assert.equal(filtered[0].rejectedBy, 'exit_contract_confidence_gate');
    assert.equal(filtered[0].rejectReason, output.filteredResults[0].rejectReason);
  }
  if (example.name === 'lower_rank') {
    const malformed = JSON.parse(JSON.stringify(output));
    malformed.allResults[1].confidence = 'invalid';
    errorReceipt = loop._autopsyCompetingStrategies(malformed)[1];
    assert.match(errorReceipt.normalizationError, /confidence/);
    assert.deepEqual(errorReceipt.raw, malformed.allResults[1]);
    assert.equal(errorReceipt.rejected, true);
  }
  rows.push({ scenario: example.name, action: output.action, winner: output.winnerStrategy,
    candidates: entry.map(({ name, adjustedConfidence, rejected, rejectReason, decisionAttribution }) =>
      ({ name, adjustedConfidence, rankingScore: decisionAttribution.selectionScore.final, rejected, rejectReason })),
    filtered: filtered.map(({ name, rejectedBy, rejectReason }) => ({ name, rejectedBy, rejectReason })),
    entryAndAutopsyAgree: true, schemaPreservesOutcome: true, recordingDoesNotMutateDecision: true });
  decisions.push(JSON.parse(JSON.stringify(output)));
}
const record = { fixture: true, symbol: extras.symbol, source: 'isolated_selection_probe', rows, errorReceipt };
const write = logger.writeAutopsy(record);
assert.equal(write.persisted, true);
assert.equal(write.path, logger.fileForDate());
const persisted = JSON.parse(fs.readFileSync(write.path, 'utf8').trim().split('\n').at(-1));
assert.deepEqual(persisted.rows, rows);
assert.deepEqual(persisted.errorReceipt, errorReceipt);
const observedFiles = ['core/TradingLoop.js', 'core/StrategyOrchestrator.js', 'core/ExitContractManager.js',
  'core/dto/DecisionLedgerSchema.js', 'core/DecisionAutopsyLogger.js', 'foundation/ConfigLoader.js',
  'config/settings.json', 'config/internals.json', 'scripts/test-isolated.py', 'test/helpers/require-isolation.cjs'];
const receipt = { fixture: true, phase, sourceReference,
  verification: 'Real StrategyOrchestrator.evaluate, shared entry/autopsy receipt methods, schema and autopsy persistence',
  limitations: ['Synthetic strategy callbacks and market inputs, including explicit unavailable MTF input.',
    'No built-in signal-generation acceptance, broker submission, full entry journal or live runtime activation.'],
  sourceHashes: Object.fromEntries(observedFiles.map(file => [file, sha(fs.readFileSync(file))])),
  fixtureSha256: sha(fs.readFileSync(__filename)), rows, decisions,
  errorReceipt: { normalizationError: errorReceipt.normalizationError, rawInputPreserved: true, rejected: errorReceipt.rejected },
  persisted: { primaryWrite: true, valuesReadBack: true, path: path.relative(root, write.path) } };
process.stdout.write('SELECTION_RECEIPT ' + JSON.stringify(receipt) + '\n');
process.exit(0);
