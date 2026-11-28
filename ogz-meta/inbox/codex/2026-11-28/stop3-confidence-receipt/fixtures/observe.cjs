'use strict';

// Synthetic receipt inputs only. Run through scripts/test-isolated.py.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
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
require(root + '/foundation/ConfigLoader').load({ role: 'bot', silent: true });
const TradingLoop = require(root + '/core/TradingLoop');
const logger = require(root + '/core/DecisionAutopsyLogger');
const { StrategySignalSchema } = require(root + '/core/dto/DecisionLedgerSchema');
const loop = Object.create(TradingLoop.prototype);

// Execute exact production attribution functions without starting a strategy session.
const producerSource = fs.readFileSync('core/StrategyOrchestrator.js', 'utf8');
const names = ['assertBaseConfidence01', 'assertRankingScore', 'boundedConfidenceFromRankingScore',
  'cloneDecisionAttribution', 'refreshDecisionAttribution', 'createDecisionAttribution',
  'addDecisionContributor', 'recordRankingScoreChange', 'publicResult'];
const declarations = require('acorn').parse(producerSource, { ecmaVersion: 'latest' }).body
  .filter(node => node.type === 'FunctionDeclaration' && names.includes(node.id.name));
assert.equal(declarations.length, names.length);
const producer = vm.runInNewContext(declarations.map(node => producerSource.slice(node.start, node.end)).join('\n')
  + '\n({ assertBaseConfidence01, createDecisionAttribution, recordRankingScoreChange, publicResult })');
const indicators = { rsi: 48, ema20: 100, ema50: 99, atr: 2, trend: 'up' };
const rows = [];
const autopsySignals = [];
for (const example of [
  { name: 'penalty', base: 0.8, score: 0.782, direction: 'buy' },
  { name: 'boost', base: 0.6, score: 0.72, direction: 'sell' },
  { name: 'capped_boost', base: 0.8, score: 1.2, direction: 'buy' },
  { name: 'unchanged', base: 0.65, score: 0.65, direction: 'sell' },
]) {
  const original = producer.assertBaseConfidence01(example.base, 'fixture strategy output');
  const candidate = { strategyName: 'SyntheticReceipt', direction: example.direction,
    confidence: original, rankingScore: original, reason: 'Synthetic receipt verification',
    decisionAttribution: producer.createDecisionAttribution('SyntheticReceipt', original) };
  producer.recordRankingScoreChange(candidate, example.score, 'fixture adjustment',
    { name: 'synthetic_adjustment', type: 'multiplier' });
  const published = JSON.parse(JSON.stringify(producer.publicResult(candidate)));
  assert.equal(published.decisionAttribution.baseConfidence, example.base);
  assert.equal(published.decisionAttribution.selectionScore.final, example.score);
  assert.equal(published.confidence, Math.min(example.score, 1));
  const beforeReceipt = JSON.stringify(published);
  const entry = loop._ledgerStrategySignal(published, 0, indicators);
  const autopsy = loop._autopsyStrategySignals({ allResults: [published] }, indicators)[0];
  const competitor = loop._ledgerCompetingStrategy(published, 0, 'SyntheticReceipt', 0);
  const expected = phase === 'before' ? published.confidence : example.base;
  assert.equal(entry.baseConfidence, expected);
  assert.deepEqual(entry, autopsy);
  assert.equal(StrategySignalSchema.safeParse(entry).success, true);
  assert.deepEqual(entry.decisionAttribution, published.decisionAttribution);
  assert.equal(competitor.adjustedConfidence, published.confidence);
  assert.equal(JSON.stringify(published), beforeReceipt);
  autopsySignals.push(autopsy);
  rows.push({ scenario: example.name, original: example.base, selectionScore: example.score,
    adjusted: published.confidence, entryBase: entry.baseConfidence, autopsyBase: autopsy.baseConfidence,
    competitorAdjusted: competitor.adjustedConfidence, inputUnchanged: true, schemaAccepted: true });
}

// An invalid reason takes the existing visible normalization-error path.
const malformed = { strategyName: 'SyntheticReceipt', direction: 'buy', confidence: 0.782,
  reason: null, decisionAttribution: JSON.parse(JSON.stringify(producer.createDecisionAttribution('SyntheticReceipt', 0.8))) };
const raw = loop._autopsyStrategySignals({ allResults: [malformed] }, indicators)[0];
assert.equal(raw.baseConfidence, null);
assert.equal(raw.baseConfidenceRaw, phase === 'before' ? 0.782 : 0.8);
assert.match(raw.normalizationError, /allResults\[0\]\.reason/);
assert.deepEqual(raw.raw, malformed);
assert.deepEqual(loop._autopsyStrategySignals({ allResults: [] }, indicators), []);

const autopsyRecord = { fixture: true, symbol: 'SYNTHETIC-USD', source: 'isolated_receipt_probe',
  strategySignals: autopsySignals,
  normalizationFailure: raw };
const write = logger.writeAutopsy(autopsyRecord);
assert.equal(write.persisted, true);
assert.equal(write.path, logger.fileForDate());
const persisted = JSON.parse(fs.readFileSync(write.path, 'utf8').trim().split('\n').at(-1));
assert.deepEqual(persisted.strategySignals, autopsyRecord.strategySignals);
assert.deepEqual(persisted.normalizationFailure, raw);

const observedFiles = ['core/TradingLoop.js', 'core/StrategyOrchestrator.js',
  'core/dto/DecisionLedgerSchema.js', 'core/DecisionAutopsyLogger.js',
  'foundation/ConfigLoader.js', 'config/settings.json', 'config/internals.json',
  'scripts/test-isolated.py', 'test/helpers/require-isolation.cjs'];
const receipt = { fixture: true, phase, sourceReference, verification: 'isolated production receipt methods',
  limitations: ['Synthetic inputs; no complete strategy evaluation, order submission or live paper activation.'],
  sourceHashes: Object.fromEntries(observedFiles.map(file => [file, sha(fs.readFileSync(file))])),
  rows, errorReceipt: { baseConfidence: raw.baseConfidence, baseConfidenceRaw: raw.baseConfidenceRaw,
    normalizationError: raw.normalizationError, rawInputPreserved: true },
  persisted: { primaryWrite: true, valuesReadBack: true, path: path.relative(root, write.path) } };
process.stdout.write('CONFIDENCE_RECEIPT ' + JSON.stringify(receipt) + '\n');
process.exit(0);
