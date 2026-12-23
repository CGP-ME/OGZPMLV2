'use strict';
// Read JSON only; no trading imports. Match the canonical JSON numeric representation.
const fs = require('node:fs'), crypto = require('node:crypto');
function ordered(value) {
  if (Array.isArray(value)) return value.map(ordered);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, ordered(value[key])]));
}
const hashes = Object.fromEntries(['settings', 'internals'].map(name => [name,
  crypto.createHash('sha256').update(JSON.stringify(ordered(JSON.parse(fs.readFileSync('config/' + name + '.json'))))).digest('hex')]));
process.stdout.write(JSON.stringify(hashes) + '\n');
