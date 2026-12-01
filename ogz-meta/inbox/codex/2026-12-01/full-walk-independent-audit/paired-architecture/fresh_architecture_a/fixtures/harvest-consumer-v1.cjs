'use strict';
// Actual producer and consumer, synthetic aggregate only, isolated launcher required.
const path = require('path');
const fs = require('fs');
const assert = require('assert/strict');
require(path.join(process.cwd(), 'test/helpers/require-isolation.cjs'))();
const { buildPatternPack } = require(path.join(process.cwd(), 'tools/harvest-pattern-pack'));
const TRAIPatternIntegration = require(path.join(process.cwd(), 'core/TRAIPatternIntegration'));
const generated = path.join(__dirname, 'generated-harvest-consumer-v1');
fs.mkdirSync(generated, { recursive: true });
const aggregate = new Map([['fixture', {
  strategy: 'RSI2MeanReversion', dayOfWeek: 'Tue', session: 'morning',
  holdBucket: 'scalp', confidenceTier: 'high', exitType: 'take_profit',
  count: 20, wins: 20, losses: 0, totalPnl: 20
}]]);
const pack = buildPatternPack(aggregate, { minTrades: 10, boostThreshold: 0.6, penaltyThreshold: 0.3, source: 'synthetic-fixture' }, 20);
assert.equal(pack.patterns.length, 1);
const packPath = path.join(generated, 'pattern-pack.json');
fs.writeFileSync(packPath, JSON.stringify(pack, null, 2));
const consumer = new TRAIPatternIntegration(packPath);
assert.equal(consumer.loaded, true);
const signal = { strategy: 'RSI2MeanReversion', direction: 'buy', confidence: 80, price: 100 };
const context = { timestamp: 1796137200000, session: 'morning', dayOfWeek: 'Tue', holdMins: 10, confidenceTier: 'high', exitType: 'take_profit' };
const dimensions = consumer._extractDimensions(signal, context);
const result = consumer.evaluate(signal, context);
assert.equal(result.matchedPatterns.length, 0);
assert.equal(result.confidenceMultiplier, 1);
console.log('EXPERIMENT_RESULT ' + JSON.stringify({ experiment: 'harvest-consumer-v1', producerDimensions: pack.patterns[0].dimensions, consumerDimensions: dimensions, result, mockedProductionMethods: [], scope: 'actual pack builder/load/evaluate; synthetic aggregate; no runner, broker or model' }));
