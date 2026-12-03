'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
require(path.resolve('test/helpers/require-isolation.cjs'))();

// Explicitly supplied Git candidate payload replaces this file only in the
// disposable helper snapshot. Every other source keeps its working-tree bytes.
const candidate = fs.readFileSync(path.join(__dirname, '../private/fixtures/TradingLoop.candidate.js'));
assert.equal(crypto.createHash('sha256').update(candidate).digest('hex'), '5d0ea471490a4b49b0fcb6ff51e16d6044f5685f785768c7168df76479245a7f');
fs.writeFileSync(path.resolve('core/TradingLoop.js'), candidate);
process.argv[2] = 'after';
require('./emitters.cjs');
