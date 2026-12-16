'use strict';
const fs=require('node:fs'), crypto=require('node:crypto'), assert=require('node:assert/strict');
require(process.cwd()+'/test/helpers/require-isolation.cjs')();
const pack=require('./candidate-source.cjs');
for (const file of pack.files) {assert.equal(crypto.createHash('sha256').update(file.content).digest('hex'),file.sha256);fs.writeFileSync(file.path,file.content);}
fs.writeFileSync(__dirname+'/source-pin.json',JSON.stringify(pack.pin));
console.log('PINNED_EMA_CANDIDATE '+pack.tree);
require('./ema-reversal-input.cjs');
