'use strict';

// Synthetic component experiment. Run only through scripts/test-isolated.py.
// No network client or trading runner is constructed. No production method is mocked.
const path = require('path');
const fs = require('fs');
const assert = require('assert/strict');
require(path.join(process.cwd(), 'test/helpers/require-isolation.cjs'))();

async function main() {
  const generated = path.join(__dirname, 'generated-bank-read-v1');
  fs.mkdirSync(generated, { recursive: true });
  const candleFile = path.join(generated, 'TSLA_15m_synthetic.json');
  fs.writeFileSync(candleFile, '[]\n');
  const descriptor = {
    schemaVersion: 1,
    launchProfile: 'backtest-all',
    identity: { broker: 'alpaca', assetClass: 'stocks', tradingPair: 'TSLA', symbols: ['TSLA'], candleTimeframe: '15m' },
    data: { candleFile },
    report: { tag: 'synthetic-bank-read-v1', outputDir: path.join(generated, 'reports') },
    state: { stateFile: path.join(generated, 'state.json'), dataDir: generated, freshStart: true },
    services: { dashboard: false, notifications: false, sentry: false, webhookOrders: false },
    feeProfile: 'zero',
    overrides: {}
  };
  const descriptorPath = path.join(generated, 'run-descriptor.json');
  fs.writeFileSync(descriptorPath, JSON.stringify(descriptor, null, 2));
  const ConfigLoader = require(path.join(process.cwd(), 'foundation/ConfigLoader'));
  const loaded = ConfigLoader.load({ role: 'bot', silent: true, loadDotenv: false, runDescriptorPath: descriptorPath });
  assert.equal(loaded.config.mode.backtest, true);
  const { UnifiedPatternMemory } = require(path.join(process.cwd(), 'core/UnifiedPatternMemory'));
  const scope = { executionMode: 'backtest', brokerId: 'alpaca', accountId: 'synthetic-account', accountIdSource: 'fixture', assetClass: 'stocks', symbol: 'TSLA', timeframe: '15m' };
  const features = [0.51, 0.61, 0.31, 0.41, 0.71, 0.81, 0.21, 0.91, 0.11];

  // Create valid synthetic learned records with actual production write methods.
  const first = new UnifiedPatternMemory();
  assert.equal(first.config.persistToDisk, false);
  assert.equal(Object.keys(first.patterns).length, 0);
  assert.ok(first.recordObservation(features, { ...scope, strategy: 'synthetic-fixture', price: 100 }));
  for (let i = 0; i < 10; i++) {
    assert.equal(first.recordOutcome(features, { ...scope, pnl: 1, pnlPercent: 0.01, holdTimeMs: 60000, exitReason: 'synthetic', strategy: 'synthetic-fixture' }), true);
  }
  // The supplied bank is entirely fixture-owned synthetic input.
  fs.writeFileSync(first.storagePath, JSON.stringify({ version: 2, patterns: first.patterns, stats: first.stats }, null, 2));
  await first.cleanup();

  // Exercise the actual constructor load path and actual confidence reader.
  const second = new UnifiedPatternMemory();
  const confidence = second.getConfidence(features, scope);
  const result = {
    experiment: 'backtest-bank-read-v1',
    freshStart: descriptor.state.freshStart,
    mode: loaded.config.mode.execution,
    persistenceEnabled: second.config.persistToDisk,
    loadedPatterns: Object.keys(second.patterns).length,
    confidence,
    mockedProductionMethods: [],
    syntheticInputs: ['run descriptor', 'empty candle input (not consumed by a runner)', 'ten winning pattern outcomes', 'version 2 learned-bank JSON'],
    boundaries: ['isolated namespaces', 'no broker constructed', 'no model client constructed', 'no real state or banks']
  };
  assert.equal(result.loadedPatterns, 1);
  assert.equal(confidence.source, 'learned_success');
  assert.ok(confidence.confidence > 0.99);
  await second.cleanup();
  console.log('EXPERIMENT_RESULT ' + JSON.stringify(result));
}

main().catch(error => { console.error(error.stack || String(error)); process.exitCode = 1; });
