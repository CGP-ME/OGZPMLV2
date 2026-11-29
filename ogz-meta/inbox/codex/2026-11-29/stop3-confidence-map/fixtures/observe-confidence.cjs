'use strict';

// Diagnostic only: real configuration and score consumers, synthetic inputs.
// Run through scripts/test-isolated.py; no broker, live state or learned bank.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
const env = path.join(__dirname, 'synthetic.env');
fs.writeFileSync(env, 'ALPACA_API_KEY=fixture\nALPACA_API_SECRET=fixture\nKRAKEN_API_KEY=fixture\nKRAKEN_API_SECRET=fixture\nWEBSOCKET_AUTH_TOKEN=fixture\n');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = env;
const ConfigLoader = require(root + '/foundation/ConfigLoader');
ConfigLoader.load({ role: 'bot', silent: true });
const { StrategyOrchestrator } = require(root + '/core/StrategyOrchestrator');
const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '15m' });
const files = ['core/StrategyOrchestrator.js', 'foundation/ConfigLoader.js',
  'config/settings.json', 'config/internals.json'];
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex');
const controls = {};
for (const key of ['confidence', 'strategies.soloFilter', 'orchestrator.entryTimeframes',
  'orchestrator.mtfTimeframes', 'orchestrator.mtfConfluenceBooster',
  'orchestrator.strategyMtfConfluence', 'orchestrator.emaCrossoverMtf',
  'orchestrator.maDynamicSRMtf', 'orchestrator.rsiMtf', 'orchestrator.ogzTpoMtf']) {
  controls[key] = ConfigLoader.get(key);
}
const registered = orchestrator.registeredStrategies.map(s => s.name);
const active = orchestrator.strategies.map(s => s.name);
const perStrategyBooster = Object.fromEntries(registered.map(name =>
  [name, ConfigLoader.get(`strategies.${name}.confluenceBoost`)]));

function context(timeframe, indicators, signedScore = 0.8) {
  const interval = timeframe === '4h' ? 14400000 : 900000;
  return {
    priceHistory: Array.from({ length: 40 }, (_, i) => ({
      symbol: 'SYNTHETIC-USD', timeframe, timestamp: 1795800000000 + i * interval,
      o: 99, h: 102, l: 98, c: 100, v: 10,
    })),
    extras: { symbol: 'SYNTHETIC-USD', timeframe, mtf: {
      indicators, candles: {}, confluence: { available: true, confluenceScore: signedScore,
        confidence: 0.9, direction: signedScore > 0 ? 'buy' : 'sell',
        readyTimeframes: ['1h', '4h'], totalTimeframes: 7 },
    } },
  };
}
function candidate(name, timeframe) {
  return { strategyName: name, direction: 'buy', timeframe,
    confidence: 0.8, rankingScore: 0.8, signalData: {} };
}
function observe(name, timeframe, indicators) {
  const result = candidate(name, timeframe);
  orchestrator.mtfEvaluationCache = null;
  orchestrator._applyStrategyMtfConfluence(result, context(timeframe, indicators));
  return { strategy: name, entryTimeframe: timeframe, suppliedIndicators: indicators,
    before: 0.8, after: result.rankingScore,
    contributors: result.decisionAttribution?.contributors || [] };
}
const conflictAndOversold = {
  '1h': { trend: 'bearish', rsi: 25 },
  '4h': { trend: 'bearish', macd: { bullish: true } },
};
const cases = {
  ema_context_only: observe('EMASMACrossover', '15m', conflictAndOversold),
  rsi_penalty_and_boost: observe('RSI', '15m', conflictAndOversold),
  rsi_lower_frame_boost: observe('RSI', '4h', {
    '1h': { trend: 'bullish', rsi: 25 }, '4h': { trend: 'bullish' },
  }),
};
assert.equal(cases.ema_context_only.after, 0.8);
assert.ok(Math.abs(cases.rsi_penalty_and_boost.after - 0.86) < 1e-12);
assert.equal(cases.rsi_lower_frame_boost.after, 0.9);
const commonBooster = [0.8, -0.8].map(signedScore => {
  const candidates = registered.map(name => candidate(name, '15m'));
  orchestrator.mtfEvaluationCache = null;
  const changed = orchestrator._applyMtfConfluenceBooster(candidates, context('15m', {}, signedScore));
  assert.equal(changed, false);
  assert.ok(candidates.every(c => c.rankingScore === 0.8));
  return { signedScore, changed, candidateCount: candidates.length,
    scores: Object.fromEntries(candidates.map(c => [c.strategyName, c.rankingScore])) };
});
console.log('CONFIDENCE_OBSERVATION_JSON=' + JSON.stringify({
  scope: 'Isolated paper-profile configuration and real score consumers with synthetic candidates/indicators; no complete evaluation or live outcome claim.',
  observedAtUtc: new Date().toISOString(), sourceHashes: Object.fromEntries(files.map(f => [f, hash(f)])),
  registered, active, controls, perStrategyBooster, cases, commonBooster,
}));
