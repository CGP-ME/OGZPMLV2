'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const assert = require('assert/strict');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const version = process.argv[2], lane = process.argv[3];
assert(['baseline', 'rejected', 'candidate'].includes(version));
assert(['rank-family', 'consumers'].includes(lane));
const pins = require('./pinned-sources.cjs');
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
for (const pin of [pins[version], pins.orchestrator]) {
  const bytes = zlib.gunzipSync(Buffer.from(pin.gzipBase64, 'base64'));
  assert.equal(hash(bytes), pin.sha256);
  fs.writeFileSync(path.join(root, pin.path), bytes);
}
console.log('PINNED_SOURCES ' + JSON.stringify({ version, lane, files: Object.fromEntries([
  'core/UnifiedPatternMemory.js', 'core/StrategyOrchestrator.js', 'core/TradingLoop.js',
  'core/EnhancedPatternRecognition.js', 'core/OrderExecutor.js', 'core/trai_core.js',
  'core/FeatureExtractor.js', 'core/indicators/IndicatorEngine.js', 'core/PatternMaturity.js',
  'config/settings.json', 'config/internals.json', 'scripts/test-isolated.py',
].map(file => [file, hash(fs.readFileSync(path.join(root, file)))])) }));
require('./' + lane + '.cjs');
