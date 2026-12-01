'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const Module = require('module');
const crypto = require('crypto');
const assert = require('assert/strict');
const { spawnSync } = require('child_process');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const root = process.cwd();
const out = '/tmp/ogz-lab-replay-identity';
fs.mkdirSync(out, { recursive: true });
const imports = {};
const load = Module._load;
Module._load = function(request, parent, main) {
  const resolved = Module._resolveFilename(request, parent, main);
  if (typeof resolved === 'string' && resolved.startsWith(root + '/') && !resolved.includes('/node_modules/')) {
    imports[path.relative(root, resolved)] = sha(fs.readFileSync(resolved));
  }
  return load.call(this, request, parent, main);
};
const matrixFile = path.join(root, 'tools/matrix-sweep.js');
const context = vm.createContext({ require: Module.createRequire(matrixFile), module: { exports: {} }, exports: {}, __dirname: path.dirname(matrixFile), __filename: matrixFile, process, console, Buffer });
vm.runInContext(fs.readFileSync(matrixFile, 'utf8'), context, { filename: matrixFile });
imports['tools/matrix-sweep.js'] = sha(fs.readFileSync(matrixFile));
const workers = require(path.join(root, 'tools/backtest-worker-env.js'));
const { summarizeFeeProfile } = require(path.join(root, 'tools/fee-profiles.js'));
const feeProfile = summarizeFeeProfile('ttp_real');
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2));
function syntheticStamp(dataFile) {
  return { status: 'PASS', checks: { identity: true, lifecycle: true, fields: true, coverage: true, schema: true, dataParity: true }, details: { dataParity: {
    status: 'PASS', checks: { provenance: true, sameWindow: true, groundTruth: true }, dataFileSha256: sha(fs.readFileSync(dataFile)), stampedAt: '2026-12-01T00:00:00.000Z',
  } }, fixtureOnly: true };
}
const inputs = [];
const originals = [];
for (const [index, timeframe] of ['5m', '15m', '1h'].entries()) {
  const dir = path.join(out, timeframe);
  fs.mkdirSync(dir, { recursive: true });
  const dataFile = path.join(dir, `tsla-${timeframe}-test.json`);
  write(dataFile, [{ timestamp: 1767364200000, open: 100, high: 101, low: 99, close: 100, volume: 10 }]);
  context.__timeframe = timeframe;
  const config = JSON.parse(JSON.stringify(vm.runInContext("generateMatrix(['RSI'], GRID.quick, 'quick', __timeframe)[0]", context)));
  const env = workers.buildBacktestWorkerEnv({ sourceEnv: {}, projectRoot: root, dataFile, stateFile: path.join(dir, 'state.json'), dataDir: path.join(dir, 'state'), reportTag: `synthetic-lab-${timeframe}`, outputDir: dir, freshStart: true, feeProfileName: 'ttp_real', overrides: config.overrides });
  const workerEnv = workers.summarizeWorkerEnv(env);
  workers.removeBacktestRunDescriptor(env);
  context.__config = config;
  const result = JSON.parse(JSON.stringify(vm.runInContext('buildWorkerResult(__config)', context)));
  Object.assign(result, { config, workerEnv, reportPath: 'worker.json', netPnl: 30 - index * 10, trades: 1, winRate: 100, profitFactor: 2, expectancy: 30 - index * 10, fees: 2, maxDrawdown: 0, elapsed: '0.1' });
  write(path.join(dir, 'worker.json'), { integrityStamp: syntheticStamp(dataFile), feeProfile, trades: [{ tradeId: `synthetic-${timeframe}`, strategyName: 'RSI', direction: 'long', netPnlDollars: result.netPnl, feesDollars: 2, holdTimeMinutes: 1, session: 'fixture', confidenceTier: 'fixture', exitReason: 'fixture' }] });
  const matrix = path.join(dir, 'matrix.json');
  write(matrix, { dataFile, feeProfile, integrityStamp: syntheticStamp(dataFile), results: [result] });
  inputs.push(matrix); originals.push({ matrix, result });
}
assert.equal(new Set(originals.map(x => x.result.name)).size, 1);
const legacyPath = path.join(out, 'legacy-matrix.json');
write(legacyPath, { feeProfile, integrityStamp: syntheticStamp(originals[0].result.workerEnv.data.candleFile), results: [{ name: 'legacy-missing-identity', strategy: 'MADynamicSR', netPnl: 0, trades: 0, fees: 0 }] });
inputs.push(legacyPath);
const inputHashes = inputs.map(file => ({ path: file, sha256: sha(fs.readFileSync(file)) }));
const target = path.join(root, 'tools/strategy-lab.js');
const candidate = fs.readFileSync(target);
const baseline = fs.readFileSync(path.join(__dirname, 'base-strategy-lab.js'));
const runs = {};
for (const [variant, source] of [['base', baseline], ['candidate', candidate]]) {
  fs.writeFileSync(target, source);
  const dest = path.join(out, variant);
  const args = ['tools/strategy-lab.js', ...inputs.flatMap(file => ['--input', file]), '--fee-profile=ttp_real', '--out-dir', dest];
  const child = spawnSync(process.execPath, args, { encoding: 'utf8' });
  runs[variant] = { command: [process.execPath, ...args], sourceSha256: sha(source), exitCode: child.status, stdout: child.stdout, stderr: child.stderr };
  if (child.status !== 0) {
    console.log(JSON.stringify({ runs, imports }, null, 2));
    assert.equal(child.status, 0, `${variant} Lab CLI failed`);
  }
  const json = path.join(dest, fs.readdirSync(dest).find(name => name.endsWith('.json')));
  const md = path.join(dest, fs.readdirSync(dest).find(name => name.endsWith('.md')));
  runs[variant].report = JSON.parse(fs.readFileSync(json, 'utf8'));
  runs[variant].markdown = fs.readFileSync(md, 'utf8');
}
fs.writeFileSync(target, candidate);
const before = runs.base.report.dossiers.RSI;
const after = runs.candidate.report.dossiers.RSI;
assert.deepEqual(before.trades, after.trades);
assert.deepEqual(before.sampleGate, after.sampleGate);
assert.equal(before.verdict, after.verdict);
for (const [index, rank] of ['best', 'median', 'worst'].entries()) {
  const old = before.matrix[rank];
  const now = after.matrix[rank];
  const original = originals[index];
  assert.equal(old.name, now.name);
  assert.equal(old.netPnl, now.netPnl);
  assert(!Object.hasOwn(old, 'timeframe'));
  assert(!Object.hasOwn(old, 'config'));
  assert(!Object.hasOwn(old, 'workerEnv'));
  assert.equal(now.timeframe, original.result.timeframe);
  assert.deepEqual(now.config, original.result.config);
  assert.deepEqual(now.workerEnv, original.result.workerEnv);
  assert.equal(now.sourceFile, original.matrix);
  assert.equal(now.reportPath, 'worker.json');
}
assert.equal(new Set(after.evidence.filter(x => x.type === 'matrix_result').map(x => x.timeframe)).size, 3);
assert(runs.candidate.markdown.includes('timeframe=5m netPnl=30.00'));
assert(runs.candidate.markdown.includes(`Best config source: ${originals[0].matrix}`));
assert(runs.candidate.markdown.includes('Best config worker report: worker.json'));
for (const timeframe of ['5m', '15m', '1h']) assert(runs.candidate.markdown.includes(`timeframe=${timeframe}, workerReport=worker.json`));
const legacy = runs.candidate.report.dossiers.MADynamicSR.matrix.best;
assert.equal(legacy.timeframe, null);
assert.equal(legacy.config, null);
assert.equal(legacy.workerEnv, null);
assert(runs.candidate.markdown.includes('legacy-missing-identity timeframe=unavailable'));
for (const item of inputHashes) assert.equal(sha(fs.readFileSync(item.path)), item.sha256);
const oldLabMarkdown = require(target).renderMarkdown(runs.base.report);
assert(oldLabMarkdown.includes('Best config source: unavailable'));
assert(oldLabMarkdown.includes('Best config worker report: worker.json'));
console.log('RESULT_BEGIN');
console.log(JSON.stringify({ boundary: 'Actual generator, descriptor/config receipt, full Lab CLI admission, multi-input import, worker reads, best/median/worst selection and JSON/Markdown persistence. Outcomes and integrity stamps are explicit synthetic fixtures; no engine replay or financial acceptance.', imports, inputHashes, originals, runs, oldLabMarkdown, unchangedFinancialSummary: true, legacyUnavailable: true }));
console.log('RESULT_END');
