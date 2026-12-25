'use strict';
// Evidence-only loader observer. It does not change module bytes or exports.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Module = require('module');
require(path.join(process.cwd(), 'test/helpers/require-isolation.cjs'))();
const loaded = new Map();
const compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  const relative = path.relative(process.cwd(), filename);
  if (!relative.startsWith('..') && !relative.startsWith('node_modules/')) {
    loaded.set(relative, {
      sha256: crypto.createHash('sha256').update(content).digest('hex'),
      bytes: Buffer.byteLength(content),
      equalsDisk: fs.existsSync(filename) && content === fs.readFileSync(filename, 'utf8')
    });
  }
  return compile.call(this, content, filename);
};
process.on('exit', () => {
  process.stdout.write('\nVERIFIER_B_LOADED_SOURCE ' + JSON.stringify(Object.fromEntries([...loaded].sort())) + '\n');
});
