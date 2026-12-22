'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const pin = JSON.parse(fs.readFileSync(path.join(__dirname, 'execution-pin.json')));
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
for (const [file, identity] of Object.entries(pin.manifest)) {
  assert.equal(sha(fs.readFileSync(path.join(root, file))), identity.snapshotSha256, `snapshot drift: ${file}`);
}
for (const [file, bytes] of Object.entries(pin.overrides)) {
  fs.writeFileSync(path.join(root, file), Buffer.from(bytes, 'base64'));
}
for (const [file, identity] of Object.entries(pin.manifest)) {
  assert.equal(sha(fs.readFileSync(path.join(root, file))), identity.targetSha256, `target mismatch: ${file}`);
}
console.log('SOURCE_IDENTITY ' + JSON.stringify({ base: pin.base, candidate: pin.candidate,
  variant: pin.variant, verifiedFiles: Object.keys(pin.manifest).length, restoredPaths: Object.keys(pin.overrides) }));
module.exports = pin;
