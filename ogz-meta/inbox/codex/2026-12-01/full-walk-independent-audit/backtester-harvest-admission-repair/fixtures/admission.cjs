'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Module = require('module');
const assert = require('assert/strict');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const inputs = JSON.parse(fs.readFileSync(path.join(__dirname, 'inputs.json'), 'utf8'));
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const decode = item => {
  const bytes = Buffer.from(item.base64, 'base64');
  assert.equal(sha(bytes), item.sha256);
  return bytes;
};
for (const [relative, item] of Object.entries(inputs.restorations)) {
  fs.writeFileSync(path.join(root, relative), decode(item));
}
for (const [relative, expected] of Object.entries(inputs.candidate)) {
  assert.equal(sha(fs.readFileSync(path.join(root, relative))), expected);
}
function baselineModule(relative) {
  const filename = path.join(root, relative.replace(/\.js$/, '-harvest-baseline.js'));
  const loaded = new Module(filename, module);
  loaded.filename = filename;
  loaded.paths = Module._nodeModulePaths(path.dirname(filename));
  loaded._compile(decode(inputs.baseline[relative]).toString('utf8'), filename);
  return loaded.exports;
}
const beforeMatrix = baselineModule('tools/matrix-sweep.js');
const beforeHarvest = baselineModule('tools/harvest-pattern-pack.js');
const matrix = require(path.join(root, 'tools/matrix-sweep.js'));
const harvest = require(path.join(root, 'tools/harvest-pattern-pack.js'));
const genuineMatrix = JSON.parse(decode(inputs.genuine.actualMatrixReport));
const genuineNativeBytes = decode(inputs.genuine.actualNativeReport);
const genuineNative = JSON.parse(genuineNativeBytes);
const genuineResult = genuineMatrix.results[0];
const outputRoot = '/tmp/harvest-admission-proof';
fs.mkdirSync(outputRoot, { recursive: true });
const checks = [];
const cases = [];
const exportPaths = new Set();
const opts = { minTrades: 1, boostThreshold: 0.55, penaltyThreshold: 0.40,
  source: 'synthetic-harvest-admission-proof' };
const clone = value => JSON.parse(JSON.stringify(value));
const noGenerated = value => { const copy = clone(value); delete copy.generated; return copy; };
function check(name, condition) {
  assert.ok(condition, name);
  checks.push(name);
}
function jsonFile(filename, value) {
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  fs.writeFileSync(filename, JSON.stringify(value, null, 2));
  return filename;
}
function record(name, evidenceKind, value) {
  cases.push({ name, evidenceKind, value });
  console.log('CASE_RESULT ' + JSON.stringify({ name, evidenceKind, status: 'observed' }));
}
function completedCase(name, suppliedResults, options = opts) {
  const accepted = suppliedResults.filter(matrix.isCleanParsedResult);
  const failed = suppliedResults.filter(result => !matrix.isCleanParsedResult(result)).map(result => {
    const summary = clone(result);
    summary.resolvedWorkerConfig = summary.workerEnv;
    delete summary.workerEnv;
    return summary;
  });
  assert.deepEqual(accepted, suppliedResults.filter(beforeMatrix.isCleanParsedResult));
  const report = { fixtureEvidence: 'Admission/writing fixture; no new worker execution',
    parsedConfigs: accepted.length, erroredConfigs: failed.length, results: accepted, failed };
  const reportPath = jsonFile(path.join(outputRoot, name, 'matrix.json'), report);
  const result = matrix.harvestMatrixResults(report, reportPath, options);
  const persisted = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  assert.deepEqual(persisted.harvest, result);
  assert.deepEqual(persisted.results, accepted);
  assert.deepEqual(persisted.failed, failed);
  exportPaths.add(reportPath);
  if (result.reportPath) exportPaths.add(result.reportPath);
  if (result.outputPath) exportPaths.add(result.outputPath);
  return { report, result, persisted, reportPath };
}
function nativeCopy(scan, tag, bytes = genuineNativeBytes, label = 'native') {
  const filename = path.join(scan, 'run-' + tag + '-' + label, 'report-native-streams.json');
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  fs.writeFileSync(filename, bytes);
  return filename;
}
function readCompanion(result) { return JSON.parse(fs.readFileSync(result.reportPath, 'utf8')); }
function captureHarvest(result) {
  exportPaths.add(result.reportPath);
  if (result.outputPath) exportPaths.add(result.outputPath);
  return result;
}

const liveSentinel = jsonFile(path.join(outputRoot, 'sentinels/live-bank.json'), { synthetic: true, untouched: 'live' });
const paperSentinel = jsonFile(path.join(outputRoot, 'sentinels/paper-bank.json'), { synthetic: true, untouched: 'paper' });
const sentinelHashes = [liveSentinel, paperSentinel].map(p => sha(fs.readFileSync(p)));
try {
  const genuineTag = genuineResult.workerEnv.report.tag;
  const cleanScan = path.join(outputRoot, 'clean-input');
  nativeCopy(cleanScan, genuineTag);
  const baselineParsed = beforeMatrix.tryReadReport(root, genuineTag, cleanScan);
  const candidateParsed = matrix.tryReadReport(root, genuineTag, cleanScan);
  assert.deepEqual(baselineParsed.dimensionAgg, genuineResult.dimensionAgg);
  assert.deepEqual(candidateParsed.dimensionAgg, genuineResult.dimensionAgg);
  const before = captureHarvest(beforeHarvest.harvest(cleanScan, path.join(outputRoot, 'manual-before/pack.json'), opts));
  const after = captureHarvest(harvest.harvest(cleanScan, path.join(outputRoot, 'manual-after/pack.json'), opts));
  assert.deepEqual(noGenerated(JSON.parse(fs.readFileSync(before.outputPath))), noGenerated(JSON.parse(fs.readFileSync(after.outputPath))));
  check('manual evidence basis is explicitly unvetted', after.evidenceBasis === 'manual_directory_unvetted');
  const genuine = completedCase('genuine', [genuineResult]);
  const rawNet = genuineNative.trades.reduce((sum, row) => sum + row.netPnlDollars, 0);
  const companion = readCompanion(genuine.result);
  const aggregateNet = companion.rawDimensions.reduce((sum, bucket) => sum + bucket.totalPnl, 0);
  check('genuine four close outcomes retained', genuine.result.totalTrades === genuineNative.trades.length && genuineNative.trades.length === 4);
  check('genuine net reconciles', Math.abs(rawNet - aggregateNet) < 1e-10);
  check('genuine identity preserved', genuine.result.selectedReports[0].reportPath === path.resolve(genuineResult.reportPath)
    && genuine.result.selectedReports[0].datasetSha256 === genuineResult.dataset.sha256
    && genuine.result.selectedReports[0].configurationFingerprint === genuineResult.configuration.fingerprint);
  check('accepted handoff does not scan files', genuine.result.scannedFiles === 0);
  record('genuine-and-manual-compatibility', 'Actual saved native outcomes; actual production function replay only',
    { result: genuine.result, rawNet, aggregateNet, originalFees: genuineNative.summary.totalFeesPaid });

  const mixedScan = path.join(outputRoot, 'mixed-input');
  nativeCopy(mixedScan, genuineTag);
  nativeCopy(mixedScan, genuineTag, genuineNativeBytes, 'arbitrary-copy');
  const failedTag = 'synthetic-failed-worker';
  const incomplete = clone(genuineNative);
  incomplete.summary.executionComplete = false;
  incomplete.summary.errors = 1;
  const failedPath = nativeCopy(mixedScan, failedTag, Buffer.from(JSON.stringify(incomplete)), 'retained-outcomes');
  exportPaths.add(failedPath);
  const failed = { ...clone(genuineResult), reportPath: failedPath, workerErrors: 1, exitCode: 1,
    executionComplete: false, error: 'Synthetic later processing failure; no worker executed',
    workerEnv: { ...clone(genuineResult.workerEnv), report: { tag: failedTag } } };
  check('real predicate excludes synthetic failed metadata', !matrix.isCleanParsedResult(failed));
  const tags = [genuineResult, failed].map(r => r.workerEnv.report.tag);
  const mixedBefore = captureHarvest(beforeHarvest.harvest(mixedScan, path.join(outputRoot, 'mixed-before/pack.json'), { ...opts, reportTags: tags, afterTimestamp: 0 }));
  const mixedAfter = completedCase('mixed-after', [genuineResult, failed]);
  check('baseline includes failed and copied rows', mixedBefore.totalTrades === 12);
  check('selected handoff excludes failed and arbitrary copied rows', mixedAfter.result.totalTrades === 4 && mixedAfter.result.excludedReports.length === 1);
  check('original failed reason preserved', mixedAfter.result.excludedReports[0].error === failed.error);
  check('failed summary retains worker tag identity', mixedAfter.result.excludedReports[0].reportTag === failedTag);
  record('failed-and-arbitrary-copy', 'Synthetic failure metadata and copied genuine rows; admission proof only',
    { before: mixedBefore, after: mixedAfter.result, failedPath });

  const alias = { ...clone(genuineResult), reportPath: path.dirname(genuineResult.reportPath) + '/alias/../' + path.basename(genuineResult.reportPath) };
  const duplicate = completedCase('duplicate-reference', [genuineResult, alias]);
  check('same normalized report reference counted once', duplicate.result.totalTrades === 4 && duplicate.result.duplicateReports.length === 1);
  const distinct = { ...clone(genuineResult), reportPath: path.join(outputRoot, 'synthetic-distinct-trial/report.json'),
    workerEnv: { ...clone(genuineResult.workerEnv), report: { tag: 'synthetic-distinct-trial' } } };
  const separate = completedCase('distinct-identities', [genuineResult, distinct]);
  check('separate supplied identities with equal outcomes both counted', separate.result.totalTrades === 8 && separate.result.eligibleReportCount === 2);
  record('report-identity', 'Synthetic identity controls; no additional grid worker claimed', { duplicate: duplicate.result, distinct: separate.result });

  const none = completedCase('no-eligible', [failed]);
  check('no eligible input skips pack', none.result.status === 'skipped_no_eligible_reports' && none.result.outputPath === null
    && !fs.existsSync(path.join(outputRoot, 'no-eligible/harvest/matrix/pattern-pack.json')));
  const zero = { reportPath: path.join(outputRoot, 'synthetic-zero/report.json'), netPnl: 0, trades: 0,
    workerErrors: 0, exitCode: 0, dimensionAgg: [] };
  const empty = completedCase('accepted-zero', [zero]);
  check('eligible zero is completed with an empty pack', empty.result.status === 'completed' && empty.result.eligibleReportCount === 1
    && empty.result.totalTrades === 0 && fs.existsSync(empty.result.outputPath));
  const below = completedCase('below-minimum', [genuineResult], { ...opts, minTrades: 10 });
  check('below minimum retains accepted outcomes and writes empty patterns', below.result.status === 'completed'
    && below.result.totalTrades === 4 && below.result.patterns === 0 && below.result.antiPatterns === 0);
  record('empty-distinction', 'Synthetic failed/zero input contracts; genuine rows below an explicit fixture threshold',
    { noEligible: none.result, acceptedZero: empty.result, belowMinimum: below.result });

  const obstructionDir = path.join(outputRoot, 'filesystem-failure');
  fs.mkdirSync(obstructionDir, { recursive: true });
  fs.writeFileSync(path.join(obstructionDir, 'harvest'), 'synthetic obstruction');
  const obstruction = completedCase('filesystem-failure', [genuineResult]);
  check('actual filesystem refusal persists failed status', obstruction.result.status === 'failed'
    && /ENOTDIR|EEXIST/.test(obstruction.result.error) && !Object.hasOwn(obstruction.result, 'outputPath'));
  record('filesystem-failure', 'Actual isolated filesystem refusal; no trading worker failure', obstruction.result);
  check('synthetic bank sentinels unchanged', [liveSentinel, paperSentinel].every((p, i) => sha(fs.readFileSync(p)) === sentinelHashes[i]));
  console.log('FIXTURE_RESULT ' + JSON.stringify({ status: 'completed', checks: checks.length, cases: cases.length,
    nativeWorkersExecuted: 0, cliExitBehavior: 'source-traced only; no CLI worker replacement' }));
} catch (error) {
  process.exitCode = 1;
  console.error(error.stack);
} finally {
  jsonFile(path.join(outputRoot, 'observations.json'), { checks, cases, options: opts,
    genuineSources: Object.fromEntries(Object.entries(inputs.genuine).map(([key, value]) => [key, { sha256: value.sha256, originalEvidencePath: value.originalEvidencePath }])),
    candidateSources: inputs.candidate, restoredCommittedBase: inputs.base,
    restoredCommittedPaths: Object.keys(inputs.restorations), nativeWorkersExecuted: 0 });
  exportPaths.add(path.join(outputRoot, 'observations.json'));
  for (const filename of [...exportPaths].sort()) {
    if (fs.existsSync(filename)) console.log('ARTIFACT ' + JSON.stringify({ name: path.relative(outputRoot, filename),
      sha256: sha(fs.readFileSync(filename)), base64: fs.readFileSync(filename).toString('base64') }));
  }
}
