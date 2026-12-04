'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const { parseArgs } = require(path.join(root, 'tools/single-backtest'));
const { buildBacktestWorkerEnv, summarizeWorkerEnv } = require(path.join(root, 'tools/backtest-worker-env'));
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
const FeeModel = require(path.join(root, 'core/FeeModel'));
const work = fs.mkdtempSync('/tmp/opt-in-fees-');
const before = fs.readFileSync('config/settings.json');
const observations = [];
for (const [assetClass, file, selected, expected, fees] of [
  ['stocks', 'TSLA-15m.json', undefined, 'zero', [0, 0]],
  ['crypto', 'BTC-USD-15m.json', undefined, 'zero', [0, 0]],
  ['stocks', 'TSLA-15m.json', 'ttp_real', 'ttp_real', [0.75, 0.75]],
  ['crypto', 'BTC-USD-15m.json', 'crypto_placeholder', 'crypto_placeholder', [5, 5.5]],
]) {
  const data = path.join(work, file);
  fs.writeFileSync(data, JSON.stringify([{ t: 1735830000000, o: 100, h: 101, l: 99, c: 100, v: 1000 }]));
  const flags = ['--data', data, '--solo', 'CandlePattern', '--direction', 'both', '--profile', 'current-eval', '--output-dir', path.join(work, `out-${observations.length}`)];
  if (selected !== undefined) flags.push('--fee-profile', selected);
  const options = parseArgs(flags);
  const dataDir = path.join(work, `state-${observations.length}`);
  const environment = buildBacktestWorkerEnv({ projectRoot: root, sourceEnv: {}, dataFile: options.dataFile,
    stateFile: path.join(dataDir, 'state.json'), dataDir, reportTag: `fee-${observations.length}`,
    outputDir: options.outputDir, freshStart: true, profileName: options.profileName, feeProfileName: options.feeProfileName });
  const receipt = summarizeWorkerEnv(environment);
  const model = new FeeModel(receipt.resolved.fees);
  const actual = [model.calculateOrderFee({notionalUsd: 1000, quantity: 10, side: 'entry'}),
    model.calculateOrderFee({notionalUsd: 1100, quantity: 10, side: 'exit'})];
  assert.equal(receipt.profiles.fee, expected);
  assert.equal(receipt.identity.assetClass, assetClass);
  assert.deepEqual(actual, fees);
  assert.equal(receipt.resolved.fees.slippage, 0.0005);
  observations.push({assetClass, supplied: selected ?? null, selected: receipt.profiles.fee,
    fees: receipt.resolved.fees, orderFees: actual, descriptorHash: receipt.descriptorHash});
}
assert.deepEqual(fs.readFileSync('config/settings.json'), before);
for (const value of ['', ' ', 'not_a_profile', 'zero=extra']) assert.throws(() => ConfigLoader.resolveFeeProfile(value));
for (const flags of [['--fee-profile'], ['--fee-profile='], ['--fee-profile', '--output-dir'], ['--fee-profile= ']]) assert.throws(() => parseArgs(flags));
const cliChecks = [];
for (const file of ['single-backtest.js', 'matrix-sweep.js', 'parallel-backtest.js', 'grid-search-confidence.js']) {
  for (const invalid of ['', 'not_a_profile']) {
    const flags = ['--data='+path.join(work,'TSLA-15m.json'), '--fee-profile='+invalid];
    if (file === 'single-backtest.js') flags.push('--solo=CandlePattern','--direction=both','--profile=current-eval','--output-dir='+work);
    const run = spawnSync(process.execPath, [path.join(root,'tools',file), ...flags], {encoding:'utf8'});
    assert.notEqual(run.status, 0, file+' admitted '+invalid);
    assert.match(run.stdout+run.stderr, /fee.profile|incomplete argument/i);
    cliChecks.push({file, supplied:invalid, exit:run.status, diagnostic:(run.stderr||run.stdout).trim()});
  }
}
console.log('OPT_IN_FEE_PROBE '+JSON.stringify({observations, cliChecks, sharedSettingsUnchanged:true,
  scope:'Actual argument parsing, descriptor resolution and FeeModel arithmetic. No mocked fee outputs and no completed replay in this probe.'}));
