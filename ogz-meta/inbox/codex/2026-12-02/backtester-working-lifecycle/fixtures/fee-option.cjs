'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const {parseArgs} = require(path.join(root, 'tools/single-backtest'));
const {buildBacktestWorkerEnv, summarizeWorkerEnv} = require(path.join(root, 'tools/backtest-worker-env'));
const FeeModel = require(path.join(root, 'core/FeeModel'));
const folder = '/tmp/stock-fee-option';
fs.mkdirSync(folder);
const bin = path.join(folder, 'bin');
fs.mkdirSync(bin);
// This diagnostic intercepts only the launch command to inspect its arguments.
// The actual descriptor resolver and fee arithmetic run below. No simulated trade is claimed here.
fs.writeFileSync(path.join(bin, 'node'), `#!/bin/sh
command -p printf '%s\\n' "$@" > "$OGZ_FEE_ARG_CAPTURE"
`, {mode: 0o755});
fs.mkdirSync(path.join(root, 'tuning'), {recursive:true});
const source = path.join(__dirname, 'history/TSLA-15m.json');
fs.copyFileSync(source, path.join(root, 'tuning/tsla-15m-18mo.json'));
const cases = [{name:'default', flags:[], expected:'zero', expectedFee:0},
 {name:'explicit', flags:['--fee-profile=ttp_real'], expected:'ttp_real', expectedFee:0.75}];
const observations=[];
for (const item of cases) {
 const capture=path.join(folder,item.name+'.argv');
 const launched=spawnSync('bash',['backtest.sh','baseline',...item.flags],{
  cwd:root,env:{...process.env,PATH:bin+':'+process.env.PATH,OGZ_FEE_ARG_CAPTURE:capture},encoding:'utf8'});
 assert.equal(launched.status,0,launched.stderr);
 const argv=fs.readFileSync(capture,'utf8').trim().split('\n');
 assert.equal(argv.shift(),'tools/single-backtest.js');
 const options=parseArgs(argv);
 assert.equal(options.feeProfileName,item.expected);
 const stateDir=path.join(folder,item.name);
 const env=buildBacktestWorkerEnv({projectRoot:root,sourceEnv:{},dataFile:options.dataFile,
  stateFile:path.join(stateDir,'state.json'),dataDir:stateDir,reportTag:item.name,
  outputDir:path.join(stateDir,'reports'),freshStart:true,profileName:options.profileName,
  feeProfileName:options.feeProfileName,overrides:{'strategies.soloFilter':options.soloFilter,'pipeline.directionFilter':options.directionFilter}});
 const receipt=summarizeWorkerEnv(env);
 const fees=new FeeModel(receipt.resolved.fees);
 const entryFee=fees.calculateOrderFee({notionalUsd:1000,quantity:10,side:'entry'});
 const exitFee=fees.calculateOrderFee({notionalUsd:1100,quantity:10,side:'exit'});
 assert.equal(entryFee,item.expectedFee);assert.equal(exitFee,item.expectedFee);
 assert.equal(receipt.resolved.fees.slippage,0.0005);
 observations.push({case:item.name,selectedProfile:receipt.profiles.fee,identity:receipt.identity,
  fees:receipt.resolved.fees,entryFee,exitFee,configurationErrors:receipt.validation.errors,
  launchOutput:launched.stdout,descriptorHash:receipt.descriptorHash});
}
console.log('FEE_OPTION_RESULT '+JSON.stringify({observations,scope:'Actual Bash launcher argument transport, production descriptor resolution and FeeModel arithmetic. Not a trade execution or PowerShell runtime test.'}));
