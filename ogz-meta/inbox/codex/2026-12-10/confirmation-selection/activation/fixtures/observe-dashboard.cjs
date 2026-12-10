'use strict';
// Read-only observation of the explicitly authorized paper activation.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const WebSocket = require('ws');
const dotenv = require('dotenv');
const packet = path.resolve(__dirname, '..');
async function main() {
  const settings = JSON.parse(fs.readFileSync('config/settings.json'));
  const cfg = settings.services.dashboard;
  assert.equal(cfg.host, '127.0.0.1');
  const origin = `http://${cfg.host}:${cfg.port}`;
  const secrets = dotenv.parse(fs.readFileSync('.env'));
  const auth = await fetch(origin + '/api/dashboard/session', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ token: secrets.WEBSOCKET_AUTH_TOKEN }), signal: AbortSignal.timeout(10000),
  });
  assert.equal(auth.status, 200);
  const session = await auth.json(); assert.equal(session.ok, true);
  const cookie = auth.headers.get('set-cookie').split(';')[0];
  const raw = [], receipt = { startedAt: new Date().toISOString(), sessionAuthentication: false,
    settingsVerified: false, confirmationFields: 0, messageCounts: {}, confirmations: [], errors: [] };
  await new Promise((resolve, reject) => {
    const ws = new WebSocket(origin.replace('http:', 'ws:') + '/ws', { headers: { Origin: origin, Cookie: cookie }, handshakeTimeout: 10000 });
    let finishing = false, poll;
    const deadline = setTimeout(finish, 180000);
    function finish() {
      if (finishing) return;
      finishing = true; clearTimeout(deadline); clearInterval(poll); ws.close();
      const closeDeadline = setTimeout(() => ws.terminate(), 2000); closeDeadline.unref(); resolve();
    }
    function getSettings() { ws.send(JSON.stringify({ type: 'get_settings', requestId: 'confirmation-selection-read-only' })); }
    ws.on('open', () => ws.send(JSON.stringify({ type: 'auth', ticket: session.ticket })));
    ws.on('message', bytes => {
      try {
        const msg = JSON.parse(bytes.toString());
        receipt.messageCounts[msg.type] = (receipt.messageCounts[msg.type] || 0) + 1;
        if (msg.type === 'auth_success') {
          receipt.sessionAuthentication = true;
          ws.send(JSON.stringify({ type: 'identify', source: 'dashboard' })); getSettings();
          poll = setInterval(() => { if (!receipt.settingsVerified) getSettings(); }, 15000);
        }
        if (msg.type === 'error') receipt.errors.push(msg.message);
        if (msg.type === 'settings_result' && msg.success === true) {
          const fields = Object.entries(msg.fields).filter(([name]) => name.includes('.entryConfirmation.'));
          assert.equal(fields.length, 144);
          for (const [name, field] of fields) {
            const expected = name.split('.').reduce((value, key) => value[key], settings);
            assert.deepEqual(field.value, expected, name);
          }
          receipt.settingsVerified = true; receipt.confirmationFields = fields.length;
          receipt.configuration = msg.configuration;
          raw.push({ type: msg.type, configuration: msg.configuration, fields: Object.fromEntries(fields) });
        }
        if (msg.type === 'signal_analysis') {
          const confirmations = (msg.signal?.signals || []).filter(signal => signal.decisionAttribution?.entryConfirmation);
          if (confirmations.length) {
            raw.push(msg);
            receipt.confirmations.push({ receivedAt: new Date().toISOString(), symbol: msg.symbol,
              timeframe: msg.timeframe, winner: msg.modules?.orchestrator?.winner,
              candidates: confirmations.map(signal => ({ name: signal.name,
                receipt: signal.decisionAttribution.entryConfirmation,
                selection: signal.decisionAttribution.selection || null })),
              sizingContributors: msg.modules?.orchestrator?.sizingContributors });
          }
        }
        if (receipt.settingsVerified && receipt.confirmations.length >= 2) finish();
      } catch (error) { clearTimeout(deadline); clearInterval(poll); ws.terminate(); reject(error); }
    });
    ws.on('error', error => { clearTimeout(deadline); clearInterval(poll); reject(error); });
    ws.on('close', () => { if (!finishing) finish(); });
  });
  receipt.completedAt = new Date().toISOString();
  fs.writeFileSync(path.join(packet, 'private/dashboard.json'), JSON.stringify(raw, null, 2) + '\n', { mode: 0o600 });
  fs.writeFileSync(path.join(packet, 'dashboard-observation.json'), JSON.stringify(receipt, null, 2) + '\n');
  console.log(JSON.stringify({ settingsVerified: receipt.settingsVerified, fields: receipt.confirmationFields,
    naturalDecisions: receipt.confirmations.length, errors: receipt.errors }));
  assert.equal(receipt.settingsVerified, true);
  assert.equal(receipt.errors.length, 0);
}
main().catch(error => { console.error(error.name + ': ' + error.message); process.exitCode = 1; });
