'use strict';
const fs = require('fs');
const path = require('path');
require(path.resolve('test/helpers/require-isolation.cjs'))();
// Restore only staged-tree differences inside the disposable source snapshot.
// No trading modules are loaded before authority.cjs verifies every source hash.
const files = require('./candidate-files.json');
for (const [file, contents] of Object.entries(files)) {
  fs.writeFileSync(path.resolve(file), contents);
}
process.argv = [process.execPath, path.join(__dirname, 'authority.cjs'),
  path.join(__dirname, 'candidate-identity.json'), 'after'];
require('./authority.cjs');
