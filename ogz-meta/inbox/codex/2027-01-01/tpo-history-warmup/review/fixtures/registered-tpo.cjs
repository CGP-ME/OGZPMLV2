'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Module = require('module');
const assert = require('assert/strict');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const source = JSON.parse(fs.readFileSync(path.join(__dirname, 'source.json'), 'utf8'));
const version = process.argv[2];
assert(['current', 'baseline'].includes(version));
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
for (const [relative, expected] of Object.entries(source.currentSha256)) {
  assert.equal(sha256(fs.readFileSync(path.join(root, relative))), expected, relative);
}
const loadedJavaScript = {};
const originalLoader = Module._extensions['.js'];
Module._extensions['.js'] = (mod, filename) => {
  const relative = path.relative(root, filename);
  if (!relative.startsWith('..') && !relative.startsWith('node_modules/')) {
    const replacement = version === 'baseline' ? source.baselineSources[relative] : undefined;
    const bytes = replacement === undefined ? fs.readFileSync(filename) : Buffer.from(replacement);
    loadedJavaScript[relative] = sha256(bytes);
    if (replacement !== undefined) {
      assert.equal(sha256(bytes), source.baseSha256[relative]);
      return mod._compile(replacement, filename);
    }
  }
  return originalLoader(mod, filename);
};
// Synthetic credentials only satisfy config validation in the network-isolated helper.
Object.assign(process.env, {
  KRAKEN_API_KEY: 'isolated-fixture-key', KRAKEN_API_SECRET: 'isolated-fixture-secret',
  ALPACA_API_KEY: 'isolated-fixture-key', ALPACA_API_SECRET: 'isolated-fixture-secret',
  WEBSOCKET_AUTH_TOKEN: 'isolated-fixture-dashboard-token',
});
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
const config = ConfigLoader.load({ loadDotenv: false });
const { StrategyOrchestrator } = require(path.join(root, 'core/StrategyOrchestrator'));
const candles = Array.from({ length: 251 }, (_, i) => {
  const close = 100 + i * 0.015 + Math.sin(i / 8) * 3;
  const end = Date.UTC(2026, 11, 25) + (i + 1) * 15 * 60 * 1000;
  return { o: close - 0.1, h: close + 0.5, l: close - 0.5, c: close, v: 1000 + i,
    t: end, etime: end, timestamp: end, time: end, timeframe: '15m', symbol: 'BTC/USD' };
});
Date.now = () => candles.at(-1).etime;
function makeRegistered() {
  const owner = new StrategyOrchestrator({ mtfBaseTimeframe: '15m' });
  const strategy = owner.registeredStrategies.find(s => s.name === 'OGZTPO');
  assert(strategy, 'Actual registered OGZTPO closure must be available');
  return { owner, strategy };
}
function evaluate(pair, history) {
  const result = pair.strategy.evaluate({ priceHistory: history, entriesEnabled: true,
    extras: { symbol: 'BTC/USD', timeframe: '15m' }, indicators: {}, patterns: [], regime: null });
  const integration = pair.owner.symbolStrategyModules.get('OGZTPO')?.get('BTC/USD')?.get('15m');
  const state = integration?.getState();
  return {
    suppliedHistoryCount: history.length,
    latestTimestamp: history.at(-1).etime,
    result: result ?? null,
    ownedSampleCount: integration?.candleHistory.closes.length ?? 0,
    firstOwnedTimestamp: integration?.candleHistory.timestamps[0] ?? null,
    lastOwnedTimestamp: integration?.candleHistory.timestamps.at(-1) ?? null,
    barCounter: integration?.barCounter ?? 0,
    updateCalls: integration?.stats.totalUpdates ?? 0,
    existingOscillatorSamples: integration?.existingTpo.closes.length ?? 0,
    ready: state?.ready ?? false,
    current: state?.current ?? null,
  };
}
const cold = makeRegistered();
const first = evaluate(cold, candles.slice(0, 250));
const sameBar = evaluate(cold, candles.slice(0, 250));
const nextBar = evaluate(cold, candles.slice(0, 251));
const sequential = makeRegistered();
let firstReady = null;
let firstObserved = null;
let finalSequential;
for (let count = 1; count <= 250; count++) {
  finalSequential = evaluate(sequential, candles.slice(0, count));
  if (!firstObserved && finalSequential.ownedSampleCount > 0) firstObserved = finalSequential;
  if (!firstReady && finalSequential.ready) firstReady = finalSequential;
}
assert.equal(first.ownedSampleCount, 1);
assert.equal(first.ready, false);
assert.equal(sameBar.ownedSampleCount, 1);
assert.equal(sameBar.barCounter, 1);
assert.equal(nextBar.ownedSampleCount, 2);
assert.equal(nextBar.ready, false);
assert.equal(finalSequential.ready, true);
assert.equal(finalSequential.latestTimestamp, first.latestTimestamp);
assert(firstReady);
console.log('TPO_HISTORY_RECEIPT ' + JSON.stringify({
  version, head: source.head, productionCommit: source.productionCommit, base: source.base,
  inputSha256: sha256(JSON.stringify(candles)), loadedJavaScript,
  configuration: { fingerprint: config.fingerprint,
    enabled: ConfigLoader.get('pipeline.enableOGZTPO'),
    minimumHistory: ConfigLoader.get('orchestrator.minCandlesTPO'),
    integration: ConfigLoader.get('strategies.OGZTPO'),
    warmupPadding: ConfigLoader.get('internals.indicators.ogzTpoIntegrationPolicy.warmupPadding') },
  first, sameBar, nextBar, firstObserved, firstReady, finalSequential,
}));
