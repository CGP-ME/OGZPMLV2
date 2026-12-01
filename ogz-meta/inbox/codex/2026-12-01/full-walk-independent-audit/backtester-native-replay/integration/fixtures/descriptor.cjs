'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const descriptorPath = process.argv[2];
const descriptor = JSON.parse(fs.readFileSync(descriptorPath));
const worker = require(path.join(process.cwd(), 'tools/backtest-worker-env'));
const options = {
  projectRoot: process.cwd(), instrumentIdentity: descriptor.identity,
  stateFile: descriptor.state.stateFile, dataDir: descriptor.state.dataDir,
  reportTag: descriptor.report.tag, outputDir: descriptor.report.outputDir,
  profileName: descriptor.tuningProfile, feeProfileName: descriptor.feeProfile,
  overrides: descriptor.overrides, freshStart: descriptor.state.freshStart,
  descriptorPath: path.join(path.dirname(descriptorPath), 'built-descriptor.json'),
};
if (Object.hasOwn(descriptor.data, 'streams')) options.streams = descriptor.data.streams;
else options.dataFile = descriptor.data.candleFile;
const env = worker.buildBacktestWorkerEnv(options);
const built = JSON.parse(fs.readFileSync(env.BACKTEST_RUN_DESCRIPTOR_PATH));
assert.deepEqual(built.data, descriptor.data);
assert.deepEqual(built.identity, descriptor.identity);
const summary = worker.summarizeWorkerEnv(env);
assert.equal(summary.validation.errors.length, 0);
fs.writeFileSync(path.join(path.dirname(descriptorPath), 'worker-receipt.json'), JSON.stringify({ env, summary }, null, 2));
console.log(JSON.stringify({ validated: true, data: summary.data, symbols: summary.identity.symbols }));
