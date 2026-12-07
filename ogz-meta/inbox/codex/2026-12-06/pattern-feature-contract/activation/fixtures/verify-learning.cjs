// Read fixed/runtime JSON artifacts only. No production module imports or writes to bot data.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const packet = path.resolve(__dirname, '..');
const root = '/opt/ogzprime/OGZPMLV2';
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const read = filename => JSON.parse(fs.readFileSync(filename, 'utf8'));
const settings = read(path.join(root, 'config/settings.json'));
const internals = read(path.join(root, 'config/internals.json'));
// ConfigLoader.js:1126 combines these two canonical owners in this order.
const normalization = { ...settings.featureExtraction, ...internals.featureExtraction };
const labels = ['rsiNormalized', 'trendStrength', 'volatilityLevel', 'bbPosition',
  'volumeProfile', 'priceAction', 'structureType', 'momentumScore', 'directionBias'];
const banks = [];
for (const filename of fs.readdirSync(path.join(packet, 'private')).filter(n => n.startsWith('before-unified-patterns.'))) {
  const name = filename.slice('before-'.length);
  const before = read(path.join(packet, 'private', filename));
  const bytes = fs.readFileSync(path.join(root, 'data', name));
  const after = JSON.parse(bytes);
  fs.writeFileSync(path.join(packet, 'private', 'observed-' + name), bytes, { mode: 0o600 });
  const classified = Object.entries(after.patterns).filter(([, value]) => value.featureSchema);
  const schemas = new Set();
  const frames = new Set();
  for (const [key, value] of classified) {
    assert.equal(hash(JSON.stringify(value.featureDefinition)), value.featureSchema);
    assert.equal(value.featureDefinition.version, 'ogz-normalized-features-v1');
    assert.deepEqual(value.featureDefinition.labels, labels);
    for (const [key, number] of Object.entries(value.featureDefinition.normalization)) {
      assert.equal(number, normalization[key]);
    }
    assert(key.includes(':' + value.featureSchema + ':'));
    assert.equal(value.features.length, labels.length);
    assert(value.features.every(v => Number.isFinite(v) && v >= 0 && v <= 1));
    schemas.add(value.featureSchema); frames.add(value.timeframe);
  }
  const missingOutcomes = [], changedOutcomeRecords = [], removedObservations = [];
  let preservedOutcomeRecords = 0;
  for (const [key, value] of Object.entries(before.patterns)) {
    const current = after.patterns[key];
    if (value.outcomes?.length) {
      if (!current) missingOutcomes.push(hash(key));
      else if (JSON.stringify(value) !== JSON.stringify(current)) changedOutcomeRecords.push(hash(key));
      else preservedOutcomeRecords++;
    } else if (!current) removedObservations.push(hash(key));
  }
  banks.push({ file: name, capturedSha256: hash(bytes),
    beforeCount: Object.keys(before.patterns).length, afterCount: Object.keys(after.patterns).length,
    beforeClassified: Object.values(before.patterns).filter(v => v.featureSchema).length,
    classifiedCount: classified.length, featureSchemas: [...schemas], timeframes: [...frames],
    classifiedWithOutcomes: classified.filter(([, v]) => v.outcomes?.length).length,
    preservedOutcomeRecords, missingOutcomeRecords: missingOutcomes,
    changedOutcomeRecords, removedOutcomeFreeObservations: removedObservations.length });
}
const bytes = fs.readFileSync(path.join(root, 'data/state-paper.json'));
const state = JSON.parse(bytes);
fs.writeFileSync(path.join(packet, 'private', 'learning-observed-state.json'), bytes, { mode: 0o600 });
const activePositions = state.activeTrades.map(([, t]) => ({ symbol: t.symbol, direction: t.direction,
  executionMode: t.executionMode, patternCount: t.patterns?.length ?? 0,
  classifiedPatterns: (t.patterns || []).filter(p => p.featureSchema).length,
  featureSchemas: [...new Set((t.patterns || []).map(p => p.featureSchema).filter(Boolean))] }));
const result = { capturedAt: new Date().toISOString(), banks, activePositions,
  limits: 'Read-only natural paper artifacts. Schema checks cover captured classified records. Counts do not establish a new completed trade, exactly-once delivery, browser rendering or profitability. Outcome-free records can rotate under the existing retention policy.' };
fs.writeFileSync(path.join(packet, 'learning-verification.json'), JSON.stringify(result, null, 2) + '\n');
process.stdout.write(JSON.stringify(result) + '\n');
