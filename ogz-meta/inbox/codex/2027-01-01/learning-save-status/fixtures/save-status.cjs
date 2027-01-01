'use strict';
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = process.cwd();
const phase = process.argv[2];
assert.ok(['before', 'after'].includes(phase));
const timers = new Map();
const originalInterval = global.setInterval, originalClear = global.clearInterval;
global.setInterval = (callback, ms) => { const id = { callback, ms, unref() {} }; timers.set(id, id); return id; };
global.clearInterval = id => timers.delete(id);
const snapshot = require(root + '/test/fixtures/canonical-config-snapshot')();
const { EnhancedPatternChecker } = require(root + '/core/EnhancedPatternRecognition');
const { UnifiedPatternMemory } = require(root + '/core/UnifiedPatternMemory');
const checker = new EnhancedPatternChecker();
const memory = checker.memory;
const scope = { symbol: snapshot.config.execution.tradingPair,
  brokerId: snapshot.config.execution.broker, accountId: 'synthetic-save-status',
  assetClass: snapshot.config.execution.assetClass, executionMode: 'paper',
  timeframe: '15m', featureSchema: 'save-status-fixture-v1' };
const features = [0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9];
const result = { phase, seams: ['Synthetic canonical configuration; disposable filesystem',
  'Capture existing scheduled callback to execute without a five-minute wait',
  'Real filesystem error: a directory at the temporary snapshot file path'], cases: [] };
function capture(name, extra = {}) {
  const row = { name, stats: checker.getMemoryStats(), health: memory.healthCheck(), ...extra };
  result.cases.push(row); return row;
}
async function main() {
  assert.equal(memory.config.persistToDisk, true);
  assert.equal(memory._saveTimer.ms, memory.config.saveIntervalMs);
  capture('empty-before-any-write');
  assert.equal(checker.recordPatternResult(features, { ...scope, outcomeStatus: 'complete',
    tradeId: 'synthetic-completed-1', direction: 'long', netPnlDollars: 1, pnl: 1,
    timestamp: Date.now(), holdTimeMs: 60000, exitReason: 'fixture', strategy: 'EMASMACrossover' }), true);
  capture('accepted-in-memory');
  const unsavedReload = new UnifiedPatternMemory();
  assert.equal(unsavedReload.getStats().totalOutcomes, 0);
  clearInterval(unsavedReload._saveTimer);
  const first = memory.save(); assert.equal(first.success, true);
  const saved = capture('successful-explicit-write', { returned: first });
  const bank = JSON.parse(fs.readFileSync(memory.storagePath, 'utf8'));
  const reload = new UnifiedPatternMemory();
  assert.equal(reload.getStats().totalOutcomes, 1); clearInterval(reload._saveTimer);
  result.reload = reload.getStats();
  const blocked = memory.storagePath + '.tmp'; fs.mkdirSync(blocked);
  const failed = memory.save(); assert.equal(failed.success, false);
  const failure = capture('failed-explicit-write', { returned: failed });
  assert.equal(failure.health.healthy, phase === 'before');
  memory._saveTimer.callback();
  const scheduled = capture('failed-scheduled-write');
  assert.equal(scheduled.health.healthy, phase === 'before');
  assert.deepEqual(JSON.parse(fs.readFileSync(memory.storagePath, 'utf8')).patterns, bank.patterns);
  fs.rmdirSync(blocked);
  memory._saveTimer.callback();
  const recovered = capture('successful-scheduled-recovery');
  assert.equal(recovered.health.healthy, true);
  assert.equal(memory.getStats().totalOutcomes, 1);
  if (phase === 'after') {
    assert.equal(result.cases[0].stats.persistence.status, 'not_attempted');
    assert.equal(result.cases[1].stats.persistence.status, 'not_attempted');
    assert.equal(saved.stats.persistence.status, 'saved');
    assert.equal(saved.stats.persistence.lastSuccessfulWrite.totalOutcomes, 1);
    assert.equal(failure.stats.persistence.status, 'failed');
    assert.equal(failure.stats.persistence.lastAttempt.errorCode, 'EISDIR');
    assert.deepEqual(failure.stats.persistence.lastSuccessfulWrite, saved.stats.persistence.lastSuccessfulWrite);
    assert.equal(recovered.stats.persistence.status, 'saved');
    assert.equal(recovered.stats.persistence.lastAttempt.errorCode, null);
    assert.equal(result.reload.persistence.status, 'not_attempted');
  }
  fs.mkdirSync(blocked);
  const cleanupFailure = await memory.cleanup();
  assert.equal(cleanupFailure.success, false);
  const shutdown = capture('failed-shutdown-write', { returned: cleanupFailure });
  assert.equal(shutdown.health.healthy, phase === 'before');
  fs.rmdirSync(blocked);
  assert.equal(memory.save().success, true);
  capture('successful-explicit-recovery');
  result.sources = Object.fromEntries(Object.keys(require.cache).filter(p => p.startsWith(root + '/') && !p.includes('/node_modules/'))
    .map(p => [path.relative(root, p), crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')]));
  console.log('SAVE_STATUS_RESULT ' + JSON.stringify(result));
}
main().catch(error => { console.error(error.stack); process.exitCode = 1; }).finally(() => {
  global.setInterval = originalInterval; global.clearInterval = originalClear;
});
