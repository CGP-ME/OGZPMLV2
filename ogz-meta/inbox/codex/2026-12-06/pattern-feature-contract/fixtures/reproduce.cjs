'use strict';
// Synthetic observations only; imports and disk writes run inside test-isolated.py.
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const req = name => require(path.resolve(name));
req('test/helpers/require-isolation.cjs')();
let sourceIdentity = null;
if (process.argv[3]) {
  const crypto = require('crypto');
  const source = req(process.argv[3]);
  for (const [f, text] of Object.entries(source.overlays)) fs.writeFileSync(f, text);
  for (const [f, hash] of Object.entries(source.hashes)) {
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'), hash, f);
  }
  sourceIdentity = { tree: source.tree, verifiedPaths: Object.keys(source.hashes).length };
}
const scratch = fs.mkdtempSync('/tmp/pattern-feature-contract-');
process.env.DOTENV_CONFIG_PATH = path.join(scratch, 'synthetic.env');
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH,
  'ALPACA_API_KEY=synthetic-offline-key\nALPACA_API_SECRET=synthetic-offline-secret\nKRAKEN_API_KEY=synthetic-offline-key\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic-offline-token\n');
process.env.PROFILE = 'paper';
const Config = req('foundation/ConfigLoader');
Config.load({ silent: true });
const Canonical = req('core/FeatureExtractor');
const { FeatureExtractor: Embedded, EnhancedPatternChecker } = req('core/EnhancedPatternRecognition');
const TRAI = req('core/TRAIDecisionModule');
const checker = new EnhancedPatternChecker();
clearInterval(checker.memory._saveTimer);
const now = Date.now();
const candles = Array.from({ length: 120 }, (_, i) => {
  const close = 100 - i * 0.02;
  return { t: now - (120 - i) * 60000, o: close + 0.01,
    h: close + 0.05, l: close - 0.04, c: close, v: 1000 + i,
    symbol: 'MARA', timeframe: '1m' };
});
const indicators = { rsi: 45, macd: -0.2, macdSignal: -0.1,
  trend: 'downtrend', superTrendDirection: 'downtrend', atrPercent: 0.1,
  bbPercentB: 25, bbWidth: 0.01 };
const scope = { symbol: 'MARA', brokerId: 'alpaca', accountId: 'synthetic-feature-account',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper', timeframe: '1m' };
const canonical = Canonical.extract({ indicators, candles });
assert.equal(canonical.available, true);
const embedded = Embedded.extract({ candles, trend: indicators.trend,
  rsi: indicators.rsi, macd: indicators.macd, signal: indicators.macdSignal });
const trai = TRAI.prototype._extractPatternMemoryFeatures({
  indicators, trend: indicators.trend, volatility: 0.02 });
assert(Array.isArray(embedded));
assert(Array.isArray(trai));
assert.notDeepEqual(canonical.features, embedded);
assert.notDeepEqual(canonical.features, trai);
assert.equal(Object.keys(checker.memory.patterns).length, 0);
for (let i = 0; i < 20; i++) {
  assert(checker.memory.recordOutcome(canonical.features, { ...scope,
    outcomeStatus: 'complete', tradeId: `synthetic-${i}`, direction: 'long',
    netPnlDollars: 1, pnl: 1, pnlPercent: 1, holdTimeMs: 60000,
    exitReason: 'fixture_close', strategy: 'Fixture', timestamp: now }));
}
const lookup = checker.memory.getConfidence(embedded, scope);
const traiLookup = checker.memory.getConfidence(trai, scope);
assert.equal(lookup?.source, 'dtw_success');
assert.equal(traiLookup?.source, 'dtw_success');
const actualChecker = checker.analyzePatterns({ ...scope, candles,
  trend: indicators.trend, rsi: indicators.rsi, macd: indicators.macd,
  macdSignal: indicators.macdSignal });
assert.equal(actualChecker.length, 1);
assert.equal(actualChecker[0].reason, lookup.source);
const result = { sourceIdentity, synthetic: true, orders: 0, canonical, embedded, trai,
  stored: Object.values(checker.memory.patterns), lookup, traiLookup, actualChecker };
fs.writeFileSync(process.argv[2], JSON.stringify(result, null, 2) + '\n');
console.log('FEATURE_REPRODUCTION_JSON=' + JSON.stringify(result));
console.log('REPRODUCED: two incompatible queries read canonical outcomes through DTW. No orders placed.');
process.exitCode = 0;
