'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const candidate = require('./candidate-source-v5.cjs');
for (const file of candidate.files) {
  assert.equal(crypto.createHash('sha256').update(file.content).digest('hex'), file.sha256);
  fs.mkdirSync(path.dirname(file.path), { recursive: true });
  fs.writeFileSync(file.path, file.content);
}
console.log('PINNED_CANDIDATE ' + candidate.tree);
for (const [file, args] of [['observe-intent-v2.cjs', ['after']], ['limit-lifecycle-v5.cjs', []], ['worker-queue-v5.cjs', []], ['venue-limit-lifetime-v5.cjs', []]]) {
  const child = spawnSync(process.execPath, [__dirname + '/' + file, ...args], { stdio: 'inherit' });
  assert.equal(child.status, 0, file + ' failed');
}
