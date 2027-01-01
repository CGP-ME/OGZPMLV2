'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const Module = require('node:module');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const clone = value => JSON.parse(JSON.stringify(value));
const pin = JSON.parse(fs.readFileSync(__dirname + (process.argv[2] === 'consumer' ? '/final-source-pin.json' : '/backend-source-pin.json')));
for (const [file, expected] of Object.entries(pin.files)) {
  if (hash(fs.readFileSync(file)) !== expected) throw new Error('Candidate changed: ' + file);
}
const baseline = process.argv[2] === 'baseline';
let baselineSource = null;
if (baseline) {
  baselineSource = JSON.parse(fs.readFileSync(__dirname + '/baseline-owner.json'));
  if (hash(baselineSource.source) !== baselineSource.sha256) throw new Error('Baseline fixture changed');
  const filename = path.join(root, baselineSource.file);
  const replacement = new Module(filename, module);
  replacement.filename = filename;
  replacement.paths = Module._nodeModulePaths(path.dirname(filename));
  require.cache[filename] = replacement;
  replacement._compile(baselineSource.source, filename);
}
const logs = [];
for (const level of ['log', 'error', 'warn']) console[level] = (...args) => {
  const text = args.map(v => typeof v === 'string' ? v : JSON.stringify(v)).join(' ');
  logs.push({ level, text }); fs.writeSync(2, text + '\n');
};
// Fictional bootstrap values exist only inside the mandatory isolated snapshot.
fs.writeFileSync('.env', 'WEBSOCKET_AUTH_TOKEN=isolated-save-review\nALPACA_API_KEY=fictional-key\nALPACA_API_SECRET=fictional-secret\nKRAKEN_API_KEY=fictional-key\nKRAKEN_API_SECRET=fictional-secret\n');
process.env.PROFILE = 'paper';
const Bot = require(root + '/run-empire-v2.js');
const ConfigLoader = require(root + '/foundation/ConfigLoader');
const { UnifiedPatternMemory } = require(root + '/core/UnifiedPatternMemory');
const { EnhancedPatternChecker } = require(root + '/core/EnhancedPatternRecognition');
const FeatureExtractor = require(root + '/core/FeatureExtractor');
const OrderExecutor = require(root + '/core/OrderExecutor');
const SessionRouter = require(root + '/core/SessionRouter');
const PipelineSnapshot = require(root + '/core/PipelineSnapshot');
const scope = { symbol: 'TSLA', timeframe: '15m', brokerId: 'alpaca', accountId: 'isolated-review', accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper' };
const targetScope = { ...scope, symbol: 'BTC-USD', brokerId: 'kraken', assetClass: 'crypto' };
const now = Date.now();
const candles = Array.from({ length: 90 }, (_, i) => {
  const close = 100 + .02 * i + Math.sin(i / 8);
  return { o: close - .15, h: close + .25, l: close - .4, c: close, v: 1000 + i, etime: now - (89 - i) * 900000, ...scope };
});
const indicators = { rsi: 54, atr: .8, atrPercent: .8, atrNormalized: .4, bb: { percentB: .55 }, macd: { macd: .2, signal: .1, histogram: .1 }, superTrendDirection: 'up', volume: 1089 };
const features = FeatureExtractor.extract({ indicators, candles });
if (!features.available) throw new Error('Actual feature owner rejected fixture');
const metadata = { ...scope, featureSchema: features.featureSchema, featureDefinition: features.featureDefinition };
const checker = new EnhancedPatternChecker();
const memory = checker.memory;
const checks = [], cases = [], frames = [];
const check = (name, pass, detail = {}) => checks.push({ name, pass: Boolean(pass), ...detail });
const bot = Object.create(Bot.prototype);
Object.assign(bot, {
  config: { ...scope, enableBacktestMode: false }, brokerAccountIdentities: new Map(),
  sessionRouterConfig: { mode: 'static', staticSession: 'stocks' }, candleTimeframe: '15m',
  patternChecker: checker, priceHistory: candles, symbolContexts: new Map([['TSLA', { priceHistory: candles }]]),
  dashboardWs: { readyState: 1, send(text) { frames.push(JSON.parse(text)); } }
});
const pipeline = Object.create(PipelineSnapshot.prototype);
function receipt(name, extra = {}) {
  bot.broadcastPatternAnalysis([], indicators, 'TSLA');
  const frame = frames.at(-1);
  const stats = checker.getMemoryStats();
  const snapshot = pipeline._getPatternStats(bot);
  check(name + ': unchanged runner and snapshot preserve owner statistics', JSON.stringify(frame.patternMemory.persistence) === JSON.stringify(stats.persistence) && JSON.stringify(snapshot.persistence) === JSON.stringify(stats.persistence));
  const item = { name, activePath: memory.storagePath, stats, health: memory.healthCheck(), frame, ...extra };
  cases.push(clone(item)); return item;
}
let outcomeNumber = 0;
function accept(owner = memory, recordScope = metadata) {
  owner.recordObservation(features.features, recordScope);
  const accepted = owner.recordOutcome(features.features, { ...recordScope, pnl: 2, pnlPercent: .2, holdTimeMs: 60000, exitReason: 'isolated-completed', strategy: 'Review', outcomeStatus: 'complete', tradeId: 'save-review-' + (++outcomeNumber), direction: 'long', timestamp: now, netPnlDollars: 2 });
  if (!accepted) throw new Error('Actual owner rejected synthetic complete outcome');
}
function obstruct() { fs.mkdirSync(memory.storagePath + '.tmp'); }
function repairObstruction() { fs.rmdirSync(memory.storagePath + '.tmp'); }
function disk() { return JSON.parse(fs.readFileSync(memory.storagePath, 'utf8')); }
function matchesDisk(write, data) { return write && write.totalPatterns === data.patternCount && write.totalObservations === data.stats.observations && write.totalOutcomes === data.stats.outcomes; }
const executor = Object.create(OrderExecutor.prototype);
executor.ctx = { config: {}, patternChecker: checker };
function exitHealth() {
  executor.tradeExitCount = ConfigLoader.getInternalsFileValue('executionPolicy.orderExecutor.patternHealthEveryExits') - 1;
  return executor._checkPatternOutcomeHealth();
}
async function run() {
  const initial = receipt('fresh-process');
  check('fresh process does not claim a write', baseline ? initial.stats.persistence === undefined : initial.stats.persistence.status === 'not_attempted' && initial.stats.persistence.lastSuccessfulWrite === null);
  accept();
  const first = memory.save();
  const saved = receipt('manual-success', { result: first, disk: disk() });
  check('manual successful receipt matches completed primary JSON', first.success && (baseline || matchesDisk(saved.stats.persistence.lastSuccessfulWrite, saved.disk)));
  const primaryBefore = fs.readFileSync(memory.storagePath);
  accept();
  const pending = receipt('newer-accepted-memory');
  check('new acceptance is distinct from prior completed snapshot', pending.stats.totalOutcomes === saved.stats.totalOutcomes + 1 && (baseline || pending.stats.persistence.lastSuccessfulWrite.totalOutcomes === saved.disk.stats.outcomes));
  obstruct();
  const failed = memory.save();
  const failedHealth = exitHealth();
  const failedCase = receipt('manual-write-failure', { result: failed, exitHealth: failedHealth, disk: disk() });
  check('real filesystem failure leaves prior primary intact', failed.success === false && failed.reason.includes('EISDIR') && fs.readFileSync(memory.storagePath).equals(primaryBefore));
  check('failed write is exposed by owner and exit-health consumer', baseline ? failedHealth.healthy === true && failedCase.stats.persistence === undefined : failedHealth.healthy === false && failedCase.stats.persistence.status === 'failed' && failedCase.stats.persistence.lastAttempt.errorCode === 'EISDIR' && matchesDisk(failedCase.stats.persistence.lastSuccessfulWrite, failedCase.disk));
  if (baseline) return;
  check('failure log does not claim outcome acceptance failed', logs.some(x => x.text.includes('[PATTERN][HEALTH] Pattern memory reports an issue') && x.text.includes('EISDIR')) && !logs.some(x => x.text.includes('outcomes not recording correctly')));
  const publicStats = memory.getStats();
  publicStats.persistence.lastAttempt.errorCode = 'caller-edit'; publicStats.persistence.lastSuccessfulWrite.totalOutcomes = -1;
  check('public receipt objects cannot mutate owner evidence', memory.getStats().persistence.lastAttempt.errorCode === 'EISDIR' && memory.getStats().persistence.lastSuccessfulWrite.totalOutcomes === saved.disk.stats.outcomes);
  repairObstruction();
  // Execute the callback installed by the real persistence scheduler; no elapsed
  // wall-clock claim and no replacement writer or filesystem stub.
  const timer = memory._saveTimer;
  if (!timer || typeof timer._onTimeout !== 'function') throw new Error('Real scheduler callback unavailable');
  const scheduled = timer._onTimeout();
  const recovered = receipt('scheduled-success-after-failure', { result: scheduled, exitHealth: exitHealth(), disk: disk(), intervalMs: memory._saveSchedule.saveIntervalMs });
  check('later scheduled success clears failure and describes actual primary', scheduled.success && recovered.stats.persistence.status === 'saved' && recovered.stats.persistence.lastAttempt.errorCode === null && matchesDisk(recovered.stats.persistence.lastSuccessfulWrite, recovered.disk) && recovered.exitHealth.healthy === true);
  const reloaded = new UnifiedPatternMemory();
  check('cold load does not invent this-process completed write', reloaded.getStats().totalOutcomes === recovered.disk.stats.outcomes && reloaded.getStats().persistence.status === 'not_attempted' && reloaded.getStats().persistence.lastSuccessfulWrite === null);
  clearInterval(reloaded._saveTimer); reloaded._saveTimer = null;
  const router = Object.create(SessionRouter.prototype);
  Object.assign(router, { ctx: { patternChecker: checker }, activeSession: 'stocks', emit() {}, _targetPatternScope(session) { return session === 'crypto' ? targetScope : scope; } });
  const sameBefore = clone(memory.getStats().persistence);
  const same = router._handoffPatternMemory('stocks', null, '15m');
  check('same-bank handoff does not fabricate a new write', !same.switched && JSON.stringify(memory.getStats().persistence) === JSON.stringify(sameBefore));
  const originPath = memory.storagePath;
  obstruct();
  let handoffError;
  try { router._handoffPatternMemory('crypto', null, '15m'); } catch (error) { handoffError = { code: error.code, message: error.message }; }
  const blocked = receipt('outgoing-handoff-write-failure', { error: handoffError });
  check('failed outgoing handoff retains active bank and its failed receipt', handoffError?.code === 'EISDIR' && memory.storagePath === originPath && blocked.stats.persistence.status === 'failed' && blocked.stats.totalOutcomes === recovered.stats.totalOutcomes);
  repairObstruction();
  const switched = router._handoffPatternMemory('crypto', null, '15m');
  const targetStats = checker.getMemoryStats();
  cases.push({ name: 'new-active-crypto-bank', handoff: switched, stats: targetStats });
  check('new active bank does not inherit outgoing successful receipt', switched.switched && targetStats.total === 0 && targetStats.persistence.status === 'not_attempted' && targetStats.persistence.lastSuccessfulWrite === null);
  const targetPath = memory.storagePath;
  accept(memory, { ...metadata, ...targetScope }); memory.save();
  router._handoffPatternMemory('stocks', null, '15m');
  const returned = receipt('return-to-existing-bank');
  check('returning to populated existing bank reports load without invented write', returned.stats.totalOutcomes === recovered.stats.totalOutcomes && returned.stats.persistence.status === 'not_attempted');
  // Remove only synthetic target files in this disposable namespace, then make
  // target loading fail. The outgoing active bank was successfully saved first.
  fs.writeFileSync(targetPath, '{invalid-fixture');
  const targetBackupPath = targetPath.replace(/\.json$/, '.backup.json');
  if (fs.existsSync(targetBackupPath)) fs.unlinkSync(targetBackupPath);
  let targetError;
  try { router._handoffPatternMemory('crypto', null, '15m'); } catch (error) { targetError = { code: error.code || null, message: error.message }; }
  const rollback = receipt('target-load-failure-rollback', { error: targetError });
  check('target failure restores prior bank and its actual outgoing successful write', Boolean(targetError) && memory.storagePath === originPath && rollback.stats.persistence.status === 'saved' && matchesDisk(rollback.stats.persistence.lastSuccessfulWrite, disk()));
  // The existing persistence policy is supplied at its configuration boundary.
  // No settings file or production owner is changed.
  const originalGet = ConfigLoader.get;
  ConfigLoader.get = function(key) { const value = originalGet.call(this, key); return key === 'patternMemory' ? { ...value, persistToDisk: false } : value; };
  const disabled = receipt('configured-disabled', { result: memory.save() });
  check('disabled policy is explicit and skipped call is not a new write', disabled.stats.persistence.status === 'disabled' && disabled.result.skipped === true && JSON.stringify(disabled.stats.persistence.lastSuccessfulWrite) === JSON.stringify(rollback.stats.persistence.lastSuccessfulWrite));
  ConfigLoader.get = originalGet;
  obstruct();
  const cleanupFailure = await checker.cleanup();
  check('checker cleanup propagates failed save and clears timer', cleanupFailure.success === false && memory._saveTimer === null && memory.getStats().persistence.status === 'failed');
  repairObstruction();
  const cleanupSuccess = await checker.cleanup();
  check('later cleanup success clears failed status', cleanupSuccess.success === true && memory.getStats().persistence.status === 'saved');
  obstruct();
  Object.assign(bot, { _runtimeOperations: new Map(), _shutdownExitCode: 0, startTime: now, saveCandleHistory() { return { success: true }; } });
  const originalExit = process.exit;
  const exits = [];
  process.exit = code => { exits.push(code); };
  let shutdown;
  try { shutdown = await bot._performShutdown(); } finally { process.exit = originalExit; }
  cases.push({ name: 'actual-runner-shutdown', receipt: shutdown, capturedExitCodes: exits, stats: memory.getStats() });
  check('whole runner shutdown preserves pattern failure and nonzero exit', shutdown.exitCode === 1 && exits[0] === 1 && shutdown.failures.length === 1 && shutdown.failures[0].name === 'pattern_persistence' && shutdown.failures[0].code === 'PATTERN_MEMORY_SAVE_FAILED');
}
run().then(() => {
  if (process.argv[2] === 'consumer') {
    const { makePublicConsumer, browserErrors } = require('./public-consumer.cjs');
    const ui = makePublicConsumer();
    const rendered = [];
    for (const item of cases.filter(item => item.frame)) {
      ui.feed(item.frame);
      const view = ui.state();
      rendered.push({ name: item.name, view });
      const status = item.stats.persistence.status;
      check(item.name + ': actual card status matches owner receipt', view.markup.includes('data-save-status="' + status + '"'));
      const saved = item.stats.persistence.lastSuccessfulWrite;
      if (saved) check(item.name + ': displayed last snapshot counts match receipt', view.markup.includes('data-pattern-snapshot-stat="totalOutcomes">' + saved.totalOutcomes.toLocaleString() + '</span>'));
      else check(item.name + ': no unproved completed write displayed', view.text.includes('No successful local snapshot reported for this bank in this process.'));
      if (status === 'failed') check(item.name + ': actual card displays filesystem failure code', view.text.includes('Last attempt failed') && view.text.includes(item.stats.persistence.lastAttempt.errorCode));
    }
    const pending = rendered.find(item => item.name === 'newer-accepted-memory').view;
    check('actual card separates newer acceptance from completed local write', pending.markup.includes('data-pattern-stat="totalOutcomes">2</span>') && pending.markup.includes('data-pattern-snapshot-stat="totalOutcomes">1</span>') && pending.text.includes('Newer in-memory changes wait for the scheduled save.') && pending.text.includes('not unique trades or proof of disk persistence'));
    const recovered = rendered.find(item => item.name === 'scheduled-success-after-failure').view;
    check('actual card clears failure after later real success', recovered.text.includes('Last write completed') && !recovered.text.includes('Last attempt failed') && !recovered.text.includes('EISDIR'));
    const legacy = clone(cases.find(item => item.name === 'manual-success').frame);
    delete legacy.patternMemory.persistence;
    ui.feed(legacy);
    check('older report without save metadata is explicitly unavailable', ui.state().markup.includes('data-save-status="unavailable"') && !ui.state().text.includes('Last write completed'));
    ui.feed(cases.find(item => item.name === 'manual-success').frame);
    ui.disconnect();
    check('disconnect invalidates current save receipt with statistics snapshot', ui.state().text.includes('awaiting a fresh report') && !ui.state().text.includes('Last write completed'));
    check('actual public scripts execute without hidden fixture callback errors', browserErrors.length === 0, { browserErrors });
    check('served v2 entrypoint points to revised card asset version', fs.readFileSync('public/unified-dashboard-v2.html', 'utf8').includes('/js/panels/pattern-card.js?v=20270101-pattern-save-status'));
    cases.push({ name: 'actual-public-consumer', rendered, disconnectedView: ui.state(), browserErrors });
  }
  const loaded = Object.keys(require.cache).filter(file => file.startsWith(root + '/') && !file.includes('/node_modules/') && !file.includes('/ogz-meta/inbox/')).map(file => path.relative(root, file)).sort().map(file => ({ file, sha256: hash(fs.readFileSync(file)), executedSha256: baseline && file === baselineSource.file ? baselineSource.sha256 : hash(fs.readFileSync(file)), pinnedSha256: pin.sourceFiles[file] || null }));
  if (process.argv[2] === 'consumer') {
    for (const file of ['public/js/core.js', 'public/js/websocket.js', 'public/js/panels/pattern-card.js', 'public/js/panels/live-readouts.js', 'public/unified-dashboard-v2.html']) loaded.push({ file, sha256: hash(fs.readFileSync(file)), executedSha256: hash(fs.readFileSync(file)), pinnedSha256: pin.sourceFiles[file] || null });
  }
  const mismatches = loaded.filter(item => item.pinnedSha256 && item.sha256 !== item.pinnedSha256);
  check('loaded current disk sources match before-execution pins', mismatches.length === 0, { mismatches, unpinned: loaded.filter(item => !item.pinnedSha256).map(item => item.file) });
  fs.writeSync(1, JSON.stringify({ source: { mode: baseline ? 'base-owner-with-current-unchanged-callers' : 'candidate', pin, baselineSha256: baselineSource?.sha256 || null }, checks, cases, logs, loadedSources: loaded, limits: ['Synthetic accepted observations/outcomes, real local filesystem faults inside disposable namespace; no operator bank or natural incident.', 'Actual UPM/EPR/OE health, runner broadcast/shutdown, PipelineSnapshot and SessionRouter handoff methods. Session target/account scope and irrelevant shutdown history service supplied by fixture; no broker, transition-store campaign or runtime observation.', 'Scheduled callback invoked directly from real installed timer; not a wall-clock cadence test. Policy-disabled case supplies false at ConfigLoader.get boundary only.', 'Local synchronous write/rename completion, not crash/power-loss durability or immediate persistence of later accepted records.'] }, null, 2) + '\n');
  process.exit(checks.every(item => item.pass) ? 0 : 2);
}).catch(error => { fs.writeSync(2, error.stack + '\n'); process.exit(3); });
