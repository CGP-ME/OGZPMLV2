'use strict';
// Read-only authenticated transport observation for Trey's authorized paper startup.
const fs = require('node:fs');
const path = require('node:path');
const WebSocket = require('ws');
const dotenv = require('dotenv');
const packet = path.resolve(__dirname, '..');
const label = process.argv[2] || 'startup';
const durationMs = Number(process.argv[3] || 240000);
if (!/^[a-z0-9-]+$/.test(label) || !Number.isInteger(durationMs) || durationMs <= 0) {
  process.stderr.write('Invalid observation label or duration\n');
  process.exitCode = 1;
} else {
  main().catch(error => {
    fs.writeFileSync(path.join(packet, 'private', label + '-observer-error.json'),
      JSON.stringify({ name: error.name, message: error.message, stack: error.stack }, null, 2) + '\n', { mode: 0o600 });
    process.stderr.write('Dashboard observation failed; private error receipt retained.\n');
    process.exitCode = 1;
  });
}

async function main() {
  const settings = JSON.parse(fs.readFileSync('config/settings.json', 'utf8'));
  const cfg = settings.services.dashboard;
  const origin = `http://${cfg.host}:${cfg.port}`;
  const secrets = dotenv.parse(fs.readFileSync('.env'));
  const auth = await fetch(origin + '/api/dashboard/session', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ token: secrets.WEBSOCKET_AUTH_TOKEN }), signal: AbortSignal.timeout(10000),
  });
  if (auth.status !== 200) throw new Error('Session authentication HTTP ' + auth.status);
  const session = await auth.json();
  if (session.ok !== true || !session.ticket) throw new Error('Session authentication missing ticket');
  const cookie = auth.headers.get('set-cookie').split(';')[0];
  const rawPath = path.join(packet, 'private', label + '-dashboard.jsonl');
  const raw = fs.openSync(rawPath, 'wx', 0o600);
  const receipt = { startedAt: new Date().toISOString(), durationMs, sessionAuthentication: false,
    messageCounts: {}, traceEventCounts: {}, rawTraceSelection: ['LAST_PRICE_INFLUENCE', 'LAST_PRICE_REJECTED', 'LAST_PRICE_RESTORE_REJECTED', 'NATIVE_PRICE_TIME_RECOVERY_SUPERSEDED', 'NATIVE_FEED_SYMBOL_ALARM', 'NATIVE_FEED_SYMBOL_HALT', 'NATIVE_FEED_RECOVERED', 'ORDER_PLAN'], unavailableSettingsResponses: [], settingsVerified: false,
    settingsMismatches: [], observedControls: {}, settingsFingerprints: [], naturalAnalysisCount: 0,
    connectionErrors: [], completedObservationWindow: false };
  try {
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(origin.replace(/^http:/, 'ws:') + '/ws', {
        headers: { Origin: origin, Cookie: cookie }, handshakeTimeout: 10000,
      });
      let finishing = false, poll;
      const deadline = setTimeout(() => { receipt.completedObservationWindow = true; finish(); }, durationMs);
      function finish(error) {
        if (finishing) return;
        finishing = true; clearTimeout(deadline); clearInterval(poll); ws.close();
        const closeDeadline = setTimeout(() => ws.terminate(), 2000); closeDeadline.unref();
        if (error) reject(error); else resolve();
      }
      function getSettings() {
        if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'get_settings', requestId: 'stop3-controls-verification-' + label }));
      }
      ws.on('open', () => ws.send(JSON.stringify({ type: 'auth', ticket: session.ticket })));
      ws.on('message', bytes => {
        try {
          const msg = JSON.parse(bytes.toString());
          receipt.messageCounts[msg.type] = (receipt.messageCounts[msg.type] || 0) + 1;
          if (msg.type === 'auth_success') {
            receipt.sessionAuthentication = true;
            ws.send(JSON.stringify({ type: 'identify', source: 'dashboard' }));
            getSettings(); poll = setInterval(getSettings, 15000);
          }
          if (msg.type === 'settings_result') {
            if (msg.success !== true) receipt.unavailableSettingsResponses.push({ at: new Date().toISOString(), reason: msg.reason });
            else {
              const wanted = ['positionSizing.maxTotalExposure', 'positionSizing.confidenceSizing.minMultiplier',
                'positionSizing.confidenceSizing.maxMultiplier', 'positionSizing.confidenceSizing.baseMultiplier',
                'positionSizing.confidenceSizing.confidencePivot', 'positionSizing.confidenceSizing.multiplierSlope'];
              const mismatches = [];
              for (const name of wanted) {
                const expected = name.split('.').reduce((value, key) => value[key], settings);
                const field = msg.fields[name];
                receipt.observedControls[name] = field ? { value: field.value, label: field.label,
                  editable: field.editable, source: field.source, effect: field.effect, unit: field.unit } : { unavailable: true };
                if (!field || field.editable !== true || !field.source
                    || JSON.stringify(field.value) !== JSON.stringify(expected)) mismatches.push(name);
              }
              receipt.settingsMismatches = mismatches;
              receipt.settingsVerified = mismatches.length === 0;
              if (!receipt.settingsFingerprints.some(x => JSON.stringify(x) === JSON.stringify(msg.configuration))) {
                receipt.settingsFingerprints.push(msg.configuration);
              }
              fs.writeSync(raw, JSON.stringify({ type: msg.type, configuration: msg.configuration,
                controls: receipt.observedControls }) + '\n');
            }
          }
          if (msg.type === 'trace_event') {
            receipt.traceEventCounts[msg.event] = (receipt.traceEventCounts[msg.event] || 0) + 1;
          }
          if (msg.type === 'signal_analysis') receipt.naturalAnalysisCount += 1;
          const wantedTrace = msg.type === 'trace_event' && ['LAST_PRICE_INFLUENCE', 'LAST_PRICE_REJECTED', 'LAST_PRICE_RESTORE_REJECTED', 'NATIVE_PRICE_TIME_RECOVERY_SUPERSEDED', 'NATIVE_FEED_SYMBOL_ALARM', 'NATIVE_FEED_SYMBOL_HALT', 'NATIVE_FEED_RECOVERED', 'ORDER_PLAN'].includes(msg.event);
          if (wantedTrace || ['state_update', 'price', 'trade', 'error', 'signal_analysis', 'bot_thinking'].includes(msg.type)) {
            const captured = msg.type === 'price' ? { type: msg.type, symbol: msg.symbol, timestamp: msg.timestamp, equity: msg.equity, totalPnL: msg.totalPnL, equityIntegrity: msg.equityIntegrity, data: { equity: msg.data?.equity, totalPnL: msg.data?.totalPnL, equityIntegrity: msg.data?.equityIntegrity } } : msg;
            fs.writeSync(raw, JSON.stringify({ receivedAt: new Date().toISOString(), message: captured }) + '\n');
          }
        } catch (error) { finish(error); }
      });
      ws.on('error', error => {
        receipt.connectionErrors.push(error.code || error.name); finish(error);
      });
      ws.on('close', (code) => {
        receipt.closeCode = code;
        if (!finishing) finish();
      });
      process.stdout.write('Authenticated-session observer connected; bounded read-only window started.\n');
    });
  } finally {
    fs.fsyncSync(raw); fs.closeSync(raw);
    receipt.completedAt = new Date().toISOString();
    receipt.rawBytes = fs.statSync(rawPath).size;
    fs.writeFileSync(path.join(packet, label + '-dashboard-observation.json'), JSON.stringify(receipt, null, 2) + '\n');
  }
  process.stdout.write(JSON.stringify(receipt) + '\n');
  if (!receipt.sessionAuthentication || !receipt.settingsVerified || receipt.connectionErrors.length) process.exitCode = 1;
}
