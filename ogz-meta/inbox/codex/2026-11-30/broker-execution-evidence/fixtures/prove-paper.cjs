'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
if (process.argv.includes('--candidate')) {
  for (const file of JSON.parse(fs.readFileSync(path.join(__dirname, 'candidate-overlay.json'), 'utf8'))) {
    const bytes = fs.readFileSync(file.fixture);
    assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'), file.sha256);
    fs.copyFileSync(file.fixture, file.target);
  }
}
// Reuse the existing paper entry/partial-exit/full-exit observation. It invokes
// the complete production executor, StateManager, strategy and journal methods.
process.argv.push('--current');
require('./paper-boundary.cjs');
