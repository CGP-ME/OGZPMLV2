// Authorized read-only runtime observation. No trading-module imports or commands.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const WebSocket = require('ws');
const dotenv = require('dotenv');
const packet = path.resolve(__dirname, '..');
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
async function main() {
  const settings = JSON.parse(fs.readFileSync('config/settings.json'));
  const cfg = settings.services.dashboard;
  const expectedFrames = settings.orchestrator.mtfTimeframes.length;
  assert.equal(cfg.host, '127.0.0.1');
  const origin = `http://${cfg.host}:${cfg.port}`;
  const credentials = dotenv.parse(fs.readFileSync('.env'));
  assert.ok(credentials.WEBSOCKET_AUTH_TOKEN);
  const auth = await fetch(origin + '/api/dashboard/session', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ token: credentials.WEBSOCKET_AUTH_TOKEN }),
    signal: AbortSignal.timeout(10000),
  });
  assert.equal(auth.status, 200);
  const session = await auth.json();
  assert.equal(session.ok, true);
  const cookie = auth.headers.get('set-cookie').split(';')[0];
  const panel = await fetch(origin + '/js/panels/live-report.js', { signal: AbortSignal.timeout(10000) });
  assert.equal(panel.status, 200);
  const panelBody = Buffer.from(await panel.arrayBuffer());
  assert.equal(hash(panelBody), hash(fs.readFileSync('public/js/panels/live-report.js')));
  const receipt = { startedAt: new Date().toISOString(), origin, sessionAuthentication: false,
    panelSha256: hash(panelBody), servedPanelMatchesDisk: true,
    messageCounts: {}, history: [], historyBatches: [], errors: [] };
  const raw = [];
  await new Promise((resolve, reject) => {
    const ws = new WebSocket(origin.replace('http:', 'ws:') + '/ws', {
      headers: { Origin: origin, Cookie: cookie }, handshakeTimeout: 10000,
    });
    let finishing = false;
    const deadline = setTimeout(() => finish(), 120000);
    function finish() {
      if (finishing) return;
      finishing = true; clearTimeout(deadline); ws.close();
      const closeDeadline = setTimeout(() => ws.terminate(), 2000);
      closeDeadline.unref(); resolve();
    }
    ws.on('open', () => ws.send(JSON.stringify({ type: 'auth', ticket: session.ticket })));
    ws.on('message', body => {
      try {
        const msg = JSON.parse(body.toString());
        receipt.messageCounts[msg.type] = (receipt.messageCounts[msg.type] || 0) + 1;
        if (msg.type === 'auth_success') {
          receipt.sessionAuthentication = true;
          ws.send(JSON.stringify({ type: 'identify', source: 'dashboard' }));
          fs.writeFileSync(path.join(packet,'private/dashboard-ready.json'),
            JSON.stringify({at:new Date().toISOString(),pid:process.pid}),{mode:0o600});
        }
        if (msg.type === 'error') receipt.errors.push(msg.message || 'unspecified server error');
        if (msg.type === 'trace_event' && msg.event === 'CANDLE_HISTORY_APPLIED'
            && msg.fields.source === 'boot_rest_hydration') {
          raw.push(msg);
          const out = { receivedAt: new Date().toISOString(), event: msg.event };
          for (const key of ['traceId','source','symbol','timeframe','brokerId','executionMode',
            'received','working','newCandles','newerObservationsRetained','startedAt','elapsedMs']) out[key] = msg.fields[key];
          receipt.historyBatches.push(out);
        }
        if (msg.type === 'trace_event' && msg.event === 'STRATEGY_HISTORY') {
          raw.push(msg);
          const fields = msg.fields;
          const out = { receivedAt: new Date().toISOString(), event: msg.event };
          for (const key of ['traceId', 'strategyName', 'symbol', 'timeframe', 'brokerId',
            'executionMode', 'cutoff', 'status', 'reason', 'required', 'available', 'qualified', 'selected']) {
            out[key] = fields[key];
          }
          receipt.history.push(out);
          if (receipt.history.length >= 3 && receipt.historyBatches.length >= expectedFrames) finish();
        }
      } catch (error) { clearTimeout(deadline); ws.terminate(); reject(error); }
    });
    ws.on('error', error => { clearTimeout(deadline); reject(error); });
    ws.on('close', () => { if (!finishing) finish(); });
  });
  receipt.completedAt = new Date().toISOString();
  const bytes = Buffer.from(JSON.stringify(raw, null, 2) + '\n');
  fs.writeFileSync(path.join(packet, 'private/dashboard-history.json'), bytes, { mode: 0o600 });
  receipt.rawHistorySha256 = hash(bytes);
  fs.writeFileSync(path.join(packet, 'dashboard-observation.json'), JSON.stringify(receipt, null, 2) + '\n');
  console.log(JSON.stringify(receipt));
  assert.equal(receipt.sessionAuthentication, true);
  assert.equal(receipt.errors.length, 0);
  assert.ok(receipt.history.length > 0, 'No natural STRATEGY_HISTORY received in the observation window');
  assert.ok(receipt.historyBatches.length >= expectedFrames, 'Not all startup frames reached the observer');
}
main().catch(error => { console.error(error.name + ': ' + error.message); process.exitCode = 1; });
