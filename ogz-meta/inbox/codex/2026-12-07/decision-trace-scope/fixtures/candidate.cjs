'use strict';
const fs = require('fs');
const path = require('path');
require(path.resolve('test/helpers/require-isolation.cjs'))();
// Restore the pinned candidate before the behavior probe imports production modules.
const files = require('./candidate-files.json');
for (const [file, contents] of Object.entries(files)) fs.writeFileSync(path.resolve(file), contents);
process.argv = [process.execPath, path.join(__dirname, 'trace.cjs'),
  path.join(__dirname, 'candidate-identity.json'), 'after'];
require('./trace.cjs');
