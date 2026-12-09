'use strict';

// Actual production selection and MTF calculations, with synthetic candidate
// callbacks and scoped candles. This fixture neither submits nor simulates fills.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const phase = process.argv[2] || 'before';
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-manifest.json')));
for (const [file, expected] of Object.entries(manifest)) {
  assert.equal(hash(fs.readFileSync(path.join(root, file))), expected, `source identity: ${file}`);
}
const envPath = path.join(__dirname, 'synthetic.env');
fs.writeFileSync(envPath, 'ALPACA_API_KEY=fixture\nALPACA_API_SECRET=fixture\nKRAKEN_API_KEY=fixture\nKRAKEN_API_SECRET=fixture\nWEBSOCKET_AUTH_TOKEN=fixture\n');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = envPath;
Date.now = () => 1796774400000;
const ConfigLoader = require(root + '/foundation/ConfigLoader');
ConfigLoader.load({ role: 'bot', silent: true });
const { StrategyOrchestrator } = require(root + '/core/StrategyOrchestrator');
const TradingLoop = require(root + '/core/TradingLoop');
const MultiTimeframeAdapter = require(root + '/modules/MultiTimeframeAdapter');
const { TIMEFRAME_MS } = require(root + '/core/TimeframeEngine');
const autopsyWriter = require(root + '/core/DecisionAutopsyLogger');
const { OrchestratorDecisionSchema } = require(root + '/core/dto/DecisionLedgerSchema');
const scope = { symbol: 'SYNTHETIC-USD', brokerId: 'fixture', accountId: 'fixture-paper',
  accountIdSource: 'fixture', assetClass: 'crypto', executionMode: 'paper' };
const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
const mtf = new MultiTimeframeAdapter(orchestrator._buildMtfAdapterConfig());
const frames = ConfigLoader.get('orchestrator.mtfTimeframes');
const candles = {};
for (const timeframe of frames) {
  const duration = TIMEFRAME_MS[timeframe];
  candles[timeframe] = Array.from({ length: 90 }, (_, i) => {
    const end = Date.now() - (89 - i) * duration;
    const price = 100 + i * 0.25 + Math.sin(i * 1.7) * 2;
    return { ...scope, timeframe, t: end - duration, timestamp: end - duration,
      etime: end, o: price - 0.15, h: price + 0.3, l: price - 0.3, c: price, v: 100 + i };
  });
  for (const candle of candles[timeframe]) mtf.ingestCandle(candle, timeframe);
}
const snapshot = mtf.captureDecisionSnapshot(candles['15m'].at(-1));
assert.equal(snapshot.confluence.available, true);
assert.ok(['30m', '1h', '4h', '1d'].every(tf => snapshot.confluence.timeframeSignals[tf].signal === 'bullish'),
  'Synthetic higher-frame candles must produce bullish confluence through the real MTF calculator');
const indicators = { rsi: 48, ema20: 120, ema50: 119, atr: 2, trend: 'bullish' };
const candidate = (name, direction, target, confidence = 0.8, timeframe = '15m') => ({
  name, direction, confidence, timeframe,
  reason: `Synthetic ${name} ${direction} candidate`,
  ...(target !== null ? { exitContractHint: { stopLossPercent: -1, takeProfitPercent: target } } : {}),
});
const cases = [
  { name: 'higher_score_wins', candidates: [candidate('CandlePattern', 'sell', 1, 0.9), candidate('MarketRegime', 'buy', 3)] },
  { name: 'opposite_directions_equal_score', candidates: [candidate('CandlePattern', 'sell', 1), candidate('MarketRegime', 'buy', 1)] },
  { name: 'opposite_directions_reversed', candidates: [candidate('MarketRegime', 'buy', 1), candidate('CandlePattern', 'sell', 1)] },
  { name: 'same_direction_different_targets', candidates: [candidate('CandlePattern', 'buy', 1), candidate('MarketRegime', 'buy', 3)] },
  { name: 'same_direction_targets_reversed', candidates: [candidate('MarketRegime', 'buy', 3), candidate('CandlePattern', 'buy', 1)] },
  { name: 'short_direction_different_targets', candidates: [candidate('CandlePattern', 'sell', 1), candidate('MarketRegime', 'sell', 3)] },
  { name: 'no_fixed_target', candidates: [candidate('TimeSeriesMomentum', 'buy', null), candidate('CandlePattern', 'buy', 1)] },
  { name: 'missing_mtf', candidates: [candidate('CandlePattern', 'sell', 1), candidate('MarketRegime', 'buy', 3)], mtf: { confluence: null, indicators: {}, candles: {} } },
  { name: 'everything_equal', candidates: [candidate('CandlePattern', 'buy', 1), candidate('MarketRegime', 'buy', 1)] },
  { name: 'below_threshold', candidates: [candidate('CandlePattern', 'sell', 1, 0.2), candidate('MarketRegime', 'buy', 3, 0.1)] },
];
const loop = Object.create(TradingLoop.prototype);
const observations = [];
for (const example of cases) {
  for (const strategy of [...orchestrator.registeredStrategies]) orchestrator.removeStrategy(strategy.name);
  for (const supplied of example.candidates) {
    const { name, ...signal } = supplied;
    orchestrator.registerStrategy({ name, evaluate: () => structuredClone(signal) });
  }
  const output = orchestrator.evaluate(indicators, [], null, candles['15m'], {
    ...scope, timeframe: '15m', price: candles['15m'].at(-1).c,
    mtf: structuredClone(example.mtf || snapshot),
  });
  assert.deepEqual(output.unavailableStrategies, [], example.name);
  const attribution = loop._ledgerWinnerAttribution(output.allResults, output.winnerStrategy);
  const rows = output.allResults.map((r, i) => loop._ledgerCompetingStrategy(r, i, attribution.winnerIndex));
  assert.deepEqual(rows, loop._autopsyCompetingStrategies(output));
  const ledger = { winnerStrategy: output.winnerStrategy, finalConfidence: output.confidence / 100,
    winnerAttribution: attribution, reason: output.reasons.join('; '), competingStrategies: rows };
  const parsed = OrchestratorDecisionSchema.safeParse(ledger);
  assert.equal(parsed.success, true, parsed.error?.message);
  assert.deepEqual(parsed.data.competingStrategies.map(r => r.rejectReason), rows.map(r => r.rejectReason));
  if (phase === 'before') {
    assert.equal(output.winnerStrategy, example.name === 'below_threshold' ? null : example.candidates[0].name, example.name);
    if (example.name !== 'below_threshold' && example.name !== 'higher_score_wins') {
      assert.match(output.allResults[1].rejectReason, /existing candidate order/);
    }
  }
  observations.push({ name: example.name, inputs: example.candidates, action: output.action,
    winner: output.winnerStrategy, exitContract: output.exitContract, reasons: output.reasons,
    candidates: rows, selection: output.selection || null });
}
const record = { fixture: true, source: 'stop3_selector_reproduction', observations };
const write = autopsyWriter.writeAutopsy(record);
assert.equal(write.persisted, true);
const persisted = JSON.parse(fs.readFileSync(write.path, 'utf8').trim().split('\n').at(-1));
assert.deepEqual(persisted.observations, observations);
for (const [file, expected] of Object.entries(manifest)) assert.equal(hash(fs.readFileSync(path.join(root, file))), expected, `unchanged source: ${file}`);
process.stdout.write('WINNER_RECEIPT ' + JSON.stringify({ phase, fixtureSha256: hash(fs.readFileSync(__filename)),
  verifiedSourceCount: Object.keys(manifest).length, sourceManifestSha256: hash(fs.readFileSync(path.join(__dirname, 'source-manifest.json'))),
  higherTimeframeEvidence: snapshot.confluence, observations,
  proof: { realSelector: true, realMtfProducer: true, entryAutopsyAgreement: true, persistedAndReadBack: true },
  limits: ['Synthetic candidate callbacks and candles; no built-in signal-generation or fill proof.', 'No broker, runtime process, credentials, journals or learned banks accessed.'],
}) + '\n');
process.exit(0);
