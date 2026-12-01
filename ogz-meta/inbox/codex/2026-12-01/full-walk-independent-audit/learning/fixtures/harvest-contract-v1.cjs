'use strict';
const path = require('path');
const fs = require('fs');
const assert = require('assert/strict');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const internals = JSON.parse(fs.readFileSync(path.join(root, 'config/internals.json'), 'utf8'));
const configPath = require.resolve(path.join(root, 'foundation/ConfigLoader.js'));
require.cache[configPath] = { id: configPath, filename: configPath, loaded: true, exports: {
  getMatrixSweepConfig() { return internals.tooling.matrixSweep; }
} };
const { aggregateReports, buildPatternPack } = require(path.join(root, 'tools/harvest-pattern-pack.js'));
const Pack = require(path.join(root, 'core/TRAIPatternIntegration.js'));
const scratch = fs.mkdtempSync('/tmp/learning-harvest-v1-');
const common = { strategyName: 'Synthetic', dayOfWeek: 'Tue', session: 'morning', holdBucket: 'scalp', confidenceTier: 'high', exitType: 'trailing' };
// Identical underlying trade IDs in two simulated worker reports, with intentionally
// differing scope/direction. Only synthetic reports are created or read.
const trades = Array.from({length: 10}, (_,i) => ({ ...common,
  tradeId: 'parent-'+i, symbol:'SYNTH-A', executionMode:'backtest', direction:'long',
  netPnlDollars: i < 8 ? 1 : -20,
}));
fs.writeFileSync(path.join(scratch,'worker-a.json'),JSON.stringify({trades}));
fs.writeFileSync(path.join(scratch,'worker-b.json'),JSON.stringify({trades:trades.map(t=>({...t,symbol:'SYNTH-B',direction:'short'}))}));
const opts = { ...internals.tooling.matrixSweep.harvestDefaults, afterTimestamp:null, reportTags:null, source:'synthetic-contract-v1' };
const aggregation = aggregateReports(scratch,opts);
assert.equal(aggregation.totalTrades,20);
assert.equal(aggregation.agg.size,1);
const pack = buildPatternPack(aggregation.agg,opts,aggregation.totalTrades);
assert.equal(pack.patterns.length,1);
assert.ok(pack.patterns[0].stats.avgPnl<0);
const consumer = new Pack();
consumer.loaded=true;consumer.patterns=pack.patterns;consumer.antiPatterns=pack.antiPatterns;
const signal = { strategy:'Synthetic',direction:'long',confidence:80 };
const context = { session:'morning',dayOfWeek:'Tue',holdMins:10,confidenceTier:'high',exitType:'trailing',entryPrice:100 };
const actualDimensions = consumer._extractDimensions(signal,context);
const result = consumer.evaluate(signal,context);
assert.equal(result.matchedPatterns.length,0);
assert.equal(result.confidenceMultiplier,1);
console.log(JSON.stringify({case:'duplicated-worker-identities-and-mixed-scope-aggregate',totalTrades:aggregation.totalTrades,uniqueSuppliedTradeIds:10,dimensionCount:aggregation.agg.size,slot:[...aggregation.agg.values()][0]}));
console.log(JSON.stringify({case:'positive-win-rate-negative-expectancy-boost',pattern:pack.patterns[0]}));
console.log(JSON.stringify({case:'harvester-consumer-dimension-contract',producedDimensions:pack.patterns[0].dimensions,consumerDimensions:actualDimensions,result}));
console.log('SYNTHETIC_DIAGNOSTICS_COMPLETE '+JSON.stringify({cases:3,realRuntimeInputs:false,configStub:true}));
