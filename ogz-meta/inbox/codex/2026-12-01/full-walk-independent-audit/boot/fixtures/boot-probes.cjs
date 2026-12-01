'use strict';

// Research-only probes. The host launcher must establish the namespace marker
// before any application module is imported. Every credential and state row is
// synthetic, and the full runner/provider/broker adapters are never launched.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const childProcess = require('node:child_process');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const report = (name, result) => console.log('BOOT_PROBE ' + JSON.stringify({ name, ...result }));
const syntheticDir = path.join(__dirname, 'synthetic-' + (process.argv[2] || 'parent'));
fs.mkdirSync(syntheticDir, { recursive: true });
const envFile = path.join(syntheticDir, 'synthetic.env');
fs.writeFileSync(envFile, [
  'ALPACA_API_KEY=SYNTHETIC_ALPACA_KEY', 'ALPACA_API_SECRET=SYNTHETIC_ALPACA_SECRET',
  'KRAKEN_API_KEY=SYNTHETIC_KRAKEN_KEY', 'KRAKEN_API_SECRET=SYNTHETIC_KRAKEN_SECRET',
  'WEBSOCKET_AUTH_TOKEN=SYNTHETIC_DASHBOARD_TOKEN', 'STRIPE_SECRET_KEY=SYNTHETIC_STRIPE_SECRET',
  'OPENAI_API_KEY=SYNTHETIC_OPENAI_SECRET', 'BROKER_ACCOUNT_ID=SYNTHETIC_ACCOUNT',
].join('\n') + '\n');
process.env.DOTENV_CONFIG_PATH = envFile;
process.env.PROFILE = 'paper';

async function main() {
  const mode = process.argv[2];
  if (!mode) {
    let failed = false;
    for (const scenario of ['configuration', 'state-before-lock', 'supervisor', 'ci-self-match']) {
      const result = childProcess.spawnSync(process.execPath, [__filename, scenario], {
        cwd: root, env: { ...process.env }, encoding: 'utf8', timeout: 20000,
      });
      process.stdout.write(result.stdout || '');
      process.stderr.write(result.stderr || '');
      report('scenario-exit', { scenario, status: result.status, error: result.error?.message || null });
      failed ||= result.status !== 0;
    }
    process.exitCode = failed ? 1 : 0;
    return;
  }
  if (mode === 'configuration') {
    const C = require(path.join(root, 'foundation/ConfigLoader'));
    process.env.LIVE_TRADING = 'true';
    process.env.MIN_TRADE_CONFIDENCE = '0.999';
    process.env.ALPACA_API_KEY = 'SYNTHETIC_AMBIENT_MUST_NOT_WIN';
    const snap = C.load({ silent: true });
    assert.equal(snap.config.mode.execution, 'paper');
    assert.equal(snap.config.broker.alpacaApiKey, 'SYNTHETIC_ALPACA_KEY');
    const view = C.getSettingsView();
    const old = view.fields['trai.llm.temperature'].value;
    const next = old === 0.31 ? 0.32 : 0.31;
    const request = { requestId: 'synthetic-hot-save', expectedRevision: view.configuration.settings,
      expectedSettingsHash: view.configuration.settingsHash, changes: { 'trai.llm.temperature': next } };
    const saved = C.saveSettings(request);
    assert.equal(saved.success, true, JSON.stringify(saved));
    assert.equal(C.get('trai.llm.temperature'), next);
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'config/settings.json'))).trai.llm.temperature, next);
    const conflict = C.saveSettings({ ...request, requestId: 'synthetic-stale-save' });
    assert.equal(conflict.success, false);
    const audit = new (require(path.join(root, 'core/RuntimeAuditSink')))({ env: {} });
    audit.bindConfiguration(snap);
    const redacted = audit.redactForOutput(new Error('credential ' + snap.config.broker.alpacaApiSecret));
    assert.equal(redacted.includes('SYNTHETIC_ALPACA_SECRET'), false);
    const supervisor = C.snapshot({ DOTENV_CONFIG_PATH: envFile }, { role: 'supervisor', silent: true });
    assert.equal(JSON.stringify(supervisor.config).includes('SYNTHETIC_ALPACA'), false);
    const checkout = C.snapshot({ DOTENV_CONFIG_PATH: envFile }, { role: 'checkout', silent: true });
    assert.equal(JSON.stringify(checkout.config).includes('SYNTHETIC_KRAKEN'), false);
    report('configuration', { outcome: 'observed', executionMode: snap.config.mode.execution,
      ambientControlIgnored: snap.config.confidence.minTradeConfidence !== 0.999,
      ambientCredentialIgnored: true, deepFrozen: Object.isFrozen(snap.config) && Object.isFrozen(snap.config.broker),
      hotSavePersistedAndPublished: true, staleSaveReason: conflict.reason,
      roleCredentialBoundaries: true, auditRedactsBoundCredential: true,
      beforeFingerprint: snap.fingerprint, afterFingerprint: C.getCachedSnapshot().fingerprint,
      editableFields: Object.keys(view.fields).length });
    const fields = Object.fromEntries(Object.entries(view.fields).map(([key, item]) => [key,
      { type: item.type, effect: item.effect, source: item.source, scope: item.scope }]));
    console.log('BOOT_CONFIG_INVENTORY ' + JSON.stringify({ fields }));
    return;
  }
  if (mode === 'state-before-lock') {
    const internalsPath = path.join(root, 'config/internals.json');
    const internals = JSON.parse(fs.readFileSync(internalsPath));
    internals.paths.dataDir = syntheticDir;
    internals.paths.stateFile = path.join(syntheticDir, 'state-paper.json');
    internals.revision += 1;
    fs.writeFileSync(internalsPath, JSON.stringify(internals));
    const C = require(path.join(root, 'foundation/ConfigLoader'));
    C.load({ silent: true });
    const statePath = C.get('paths.stateFile');
    assert.equal(statePath, internals.paths.stateFile);
    const syntheticState = { recoveryMode: true, balance: 10000, position: 0, inPosition: 0,
      positionCount: 0, entryPrice: 0, entryTime: null, activeTrades: [] };
    fs.writeFileSync(statePath, JSON.stringify(syntheticState));
    const Lock = require(path.join(root, 'core/SingletonLock')).OGZSingletonLock;
    const lock = new Lock('boot-probe', { lockDir: syntheticDir, executionMode: 'paper', candleSource: 'live', silent: true });
    fs.writeFileSync(lock.lockFile, JSON.stringify({ pid: process.pid, token: 'incumbent-synthetic-owner', startTime: Date.now(), botName: 'boot-probe' }));
    const before = fs.readFileSync(statePath, 'utf8');
    require(path.join(root, 'core/StateManager')).getInstance();
    const after = fs.readFileSync(statePath, 'utf8');
    const acquired = lock.acquireLock();
    assert.notEqual(before, after);
    assert.equal(Object.hasOwn(JSON.parse(after), 'recoveryMode'), false);
    assert.equal(acquired, false);
    report('state-before-lock', { outcome: 'observed', syntheticStateRewrittenBeforeLockAttempt: true,
      duplicateLockRefused: true, incumbentLockPreserved: JSON.parse(fs.readFileSync(lock.lockFile)).token === 'incumbent-synthetic-owner',
      limitation: 'Exercises the real StateManager and SingletonLock in runner source order; does not instantiate the full networked runner.' });
    return;
  }
  if (mode === 'supervisor') {
    const commands = [];
    let status = 'stopped';
    childProcess.execFile = (program, args, opts, callback) => {
      assert.equal(program, 'pm2');
      commands.push({ program, args });
      if (args[0] === 'jlist') callback(null, JSON.stringify([
        { name: 'ogz-websocket', pid: status === 'online' ? 100 : 0, pm2_env: { status, restart_time: 0, pm_uptime: Date.now() - 10000 } },
        { name: 'ogz-prime-v2', pid: 101, pm2_env: { status: 'online', restart_time: 0, pm_uptime: Date.now() - 10000 } },
      ]));
      else if (args[0] === 'restart') callback(null, 'synthetic PM2 restart accepted', '');
      else throw new Error('Unexpected command');
    };
    // Expose one private factory in memory; production function bodies are byte-for-byte unchanged.
    const Module = require('node:module');
    const filename = path.join(root, 'scripts/supervisor-daemon.js');
    const mod = new Module(filename, module);
    mod.filename = filename;
    mod.paths = Module._nodeModulePaths(path.dirname(filename));
    mod._compile(fs.readFileSync(filename, 'utf8') + '\nmodule.exports.bootResearchSsl = buildSslServerSubsystem;\n', filename);
    const { buildPm2ProcessSubsystem, bootResearchSsl } = mod.exports;
    const relay = buildPm2ProcessSubsystem('pm2-relay', 'ogz-websocket');
    const ssl = bootResearchSsl();
    const stoppedHealth = await relay.getHealth();
    await Promise.all([relay.escalate(), ssl.escalate()]);
    const stoppedRestarts = commands.filter(c => c.args[0] === 'restart').length;
    assert.equal(stoppedRestarts, 2);
    status = 'online'; commands.length = 0;
    const relayOnlineResult = await relay.escalate();
    await ssl.escalate();
    assert.equal(commands.filter(c => c.args[0] === 'restart').length, 1);
    const bot = buildPm2ProcessSubsystem('pm2-bot', 'ogz-prime-v2', { observe() {} });
    const onlineBotHealth = await bot.getHealth();
    report('supervisor', { outcome: 'observed', stoppedRelayHealth: stoppedHealth.status,
      twoIndependentEscalationsRestartSameRelay: stoppedRestarts,
      onlineProcessEscalationSkipped: relayOnlineResult.skipped === true,
      sslEscalationRestartsEvenWhenRelayOnline: true, onlineBotHealth: onlineBotHealth.status,
      limitation: 'Calls actual escalation factories with synthetic PM2 responses. State-machine timing and live PM2/provider behavior are not exercised.' });
    return;
  }
  if (mode === 'ci-self-match') {
    const source = fs.readFileSync(path.join(root, '.github/workflows/ci.yml'), 'utf8');
    fs.mkdirSync(path.join(syntheticDir, '.github/workflows'), { recursive: true });
    fs.writeFileSync(path.join(syntheticDir, '.github/workflows/ci.yml'), source);
    const check = childProcess.spawnSync('grep', ['-r', 'git reset --hard', '.', '--include=*.yml', '--include=*.sh', '--include=*.js'], { cwd: syntheticDir, encoding: 'utf8' });
    assert.equal(check.status, 0);
    report('ci-self-match', { outcome: 'observed', grepMatchesOwnWorkflow: true,
      matchingLine: check.stdout.trim(), limitation: 'Minimal isolated tree containing only the current CI workflow.' });
    return;
  }
  if (mode === 'dashboard-lifecycle') {
    const C = require(path.join(root, 'foundation/ConfigLoader'));
    C.load({ silent: true });
    const EventEmitter = require('node:events');
    const Module = require('node:module');
    const actualLoad = Module._load;
    let constructed = 0;
    class SyntheticSocket extends EventEmitter {
      static OPEN = 1;
      static CLOSED = 3;
      constructor() { super(); this.readyState = 0; constructed += 1; }
      close() { this.readyState = 2; }
      send() {}
    }
    Module._load = function(request, parent, isMain) {
      return request === 'ws' ? SyntheticSocket : actualLoad.call(this, request, parent, isMain);
    };
    const WebSocketManager = require(path.join(root, 'core/WebSocketManager'));
    Module._load = actualLoad;
    const ctx = { isRunning: false, dashboardWs: null };
    const manager = new WebSocketManager(ctx, { wsUrl: 'ws://synthetic.invalid/ws', authToken: 'SYNTHETIC_TOKEN' });
    manager.initializeDashboardWebSocket();
    ctx.dashboardWs.emit('close');
    assert.equal(ctx.dashboardReconnectTimeout, undefined);
    ctx.isRunning = true;
    await new Promise(resolve => setTimeout(resolve, 10));
    assert.equal(constructed, 1);
    ctx.dashboardWs.readyState = SyntheticSocket.OPEN;
    const shutdownResult = await Promise.race([
      manager.stop().then(() => 'settled'),
      new Promise(resolve => setTimeout(() => resolve('still-pending-without-close-event'), 30)),
    ]);
    assert.equal(shutdownResult, 'still-pending-without-close-event');
    report('dashboard-lifecycle', { outcome: 'observed', preRunningCloseSchedulesNoReconnect: true,
      becomingRunningDoesNotReconnect: true, closeHandshakeWithoutCloseEvent: shutdownResult,
      limitation: 'Actual WebSocketManager with a synthetic EventEmitter socket; real connection timing and PM2 termination are not exercised.' });
    return;
  }
  throw new Error('Unknown research scenario');
}
main().then(() => { process.exit(process.exitCode || 0); }).catch(error => {
  console.error('BOOT_PROBE_FAILURE ' + JSON.stringify({ message: error.message, stack: error.stack }));
  process.exit(1);
});
