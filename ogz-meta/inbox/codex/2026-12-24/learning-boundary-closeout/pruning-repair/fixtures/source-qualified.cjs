'use strict';
const fs = require('fs');
const crypto = require('crypto');
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const files = ['core/UnifiedPatternMemory.js', 'core/FeatureExtractor.js', 'core/StrategyOrchestrator.js',
  'core/indicators/IndicatorEngine.js', 'core/RegimeDetector.js', 'core/PatternScope.js',
  'modules/EMASMACrossoverSignal.js', 'foundation/ConfigLoader.js', 'config/settings.json', 'config/internals.json'];
const sources = Object.fromEntries(files.map(file => [file,
  crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')]));
fs.writeSync(1, 'SOURCE_IDENTITY ' + JSON.stringify(sources) + '\n');
require('./pruning.cjs');
