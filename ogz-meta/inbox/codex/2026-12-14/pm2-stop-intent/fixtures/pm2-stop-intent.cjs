'use strict';
require('../../../../../../test/helpers/require-isolation.cjs')();
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cp = require('node:child_process');
const { promisify } = require('node:util');
const execFile = promisify(cp.execFile);
const cli = '/usr/local/lib/node_modules/pm2/bin/pm2';
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pm2-stop-intent-'));
const app = path.join(root, 'idle.cjs');
fs.writeFileSync(app, 'setInterval(() => {}, 1000);\n');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const receipts = { pm2Version: require('/usr/local/lib/node_modules/pm2/package.json').version, scenarios: [] };
async function until(read, accepts, label) {
  const end = Date.now() + 15000;
  while (Date.now() < end) {
    const value = await read();
    if (accepts(value)) return value;
    await delay(50);
  }
  assert.fail('Timed out: ' + label);
}
async function scenario(name, stopMethod) {
  const home = path.join(root, name);
  const env = { PATH: '/usr/bin:/bin', HOME: '/tmp/home', PM2_HOME: home, PM2_SILENT: 'true', PM2_USAGE: 'false' };
  const run = async (...args) => (await execFile(process.execPath, [cli, ...args], { env, timeout: 20000, maxBuffer: 524288 })).stdout;
  const list = async () => JSON.parse(await run('jlist')).map(p => ({ name: p.name, pid: p.pid || 0, status: p.pm2_env.status, restarts: p.pm2_env.restart_time }));
  const saved = () => JSON.parse(fs.readFileSync(path.join(home, 'dump.pm2'), 'utf8')).map(p => ({ name: p.name, status: p.status }));
  const graceful = async () => {
    const pidFile = path.join(home, 'pm2.pid');
    const daemonPid = Number(fs.readFileSync(pidFile, 'utf8'));
    assert.ok(Number.isSafeInteger(daemonPid) && daemonPid > 1);
    process.kill(daemonPid, 'SIGTERM');
    await until(() => fs.existsSync(pidFile), exists => !exists, 'disposable daemon shutdown');
    await delay(100);
  };
  let live = false;
  try {
    await run('start', app, '--name', 'operator-stopped', '--no-vizion'); live = true;
    await run('start', app, '--name', 'running-peer', '--no-vizion');
    await run('save');
    const initialSaved = saved();
    assert.deepEqual(initialSaved.map(p => p.status), ['online', 'online']);
    await run('stop', 'operator-stopped');
    const before = await list();
    assert.equal(before.find(p => p.name === 'operator-stopped').status, 'stopped');
    assert.equal(before.find(p => p.name === 'running-peer').status, 'online');
    if (stopMethod === 'cli-kill') await run('kill'); else await graceful();
    live = false;
    const savedAfterShutdown = saved();
    await run('resurrect'); live = true;
    const restored = await list();
    const expected = stopMethod === 'cli-kill' ? 'online' : 'stopped';
    assert.equal(restored.find(p => p.name === 'operator-stopped').status, expected);
    assert.equal(restored.find(p => p.name === 'running-peer').status, 'online');
    const result = { name, stopMethod, initialSaved, before, savedAfterShutdown, restored };
    if (stopMethod === 'daemon-sigterm') {
      const peer = restored.find(p => p.name === 'running-peer');
      process.kill(peer.pid, 'SIGKILL');
      const recovered = await until(list, rows => rows.some(p => p.name === 'running-peer' && p.status === 'online' && p.pid !== peer.pid && p.restarts > peer.restarts), 'disposable app crash recovery');
      assert.equal(recovered.find(p => p.name === 'operator-stopped').status, 'stopped');
      result.crashRecovery = recovered;
      await run('stop', 'all');
      await graceful(); live = false;
      result.allStoppedSaved = saved();
      assert.ok(result.allStoppedSaved.every(p => p.status === 'stopped'));
      await run('resurrect'); live = true;
      result.allStoppedRestored = await list();
      assert.ok(result.allStoppedRestored.every(p => p.status === 'stopped' && p.pid === 0));
    }
    receipts.scenarios.push(result);
  } finally {
    if (live) await graceful();
  }
}
(async () => {
  await scenario('baseline', 'cli-kill');
  await scenario('candidate', 'daemon-sigterm');
  receipts.complete = true;
  receipts.scope = 'Installed PM2 with disposable quiet apps and separate PM2 homes inside mandatory isolation. No production daemon, bot, credentials, journals or logs mounted.';
  process.stdout.write(JSON.stringify(receipts, null, 2) + '\n');
})().catch(error => { process.stderr.write(error.stack + '\n'); process.exitCode = 1; });
