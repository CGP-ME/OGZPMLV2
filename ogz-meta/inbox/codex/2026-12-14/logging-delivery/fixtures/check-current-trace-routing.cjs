'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const { once } = require('events');
assert(fs.existsSync('/run/ogz-helper-isolation.json'), 'Mandatory isolated launcher');
const mode = 'candidate';
const packet = { files: ['core/TraceSpine.js'].map(name => ({ path: name, candidate_sha256: crypto.createHash('sha256').update(fs.readFileSync(name)).digest('hex') })) };
const { emitTrace, subscribeTrace } = require(path.resolve('core/TraceSpine.js'));
const WebSocket = require('ws');
const stdout = console.log;
const stderr = console.warn;
const logs = [];
const warnings = [];
console.log = (...args) => logs.push(args.join(' '));
console.warn = (...args) => warnings.push(args.join(' '));

async function main() {
  const server = new WebSocket.Server({ host: '127.0.0.1', port: 0 });
  await once(server, 'listening');
  const received = [];
  server.on('connection', peer => peer.on('message', bytes => received.push(JSON.parse(bytes))));
  const client = new WebSocket(`ws://127.0.0.1:${server.address().port}`);
  await once(client, 'open');
  const barrier = async () => { const done = once(client, 'pong'); client.ping(); await done; };
  const ctx = { dashboardWs: client, marketData: { symbol: 'SYNTHETIC' }, config: {
    evalTraceEnabled: false, executionMode: 'paper', brokerId: 'synthetic',
    accountId: 'synthetic-account', assetClass: 'stock', timeframe: '1m',
    traceEventMaxBufferedBytes: 65536,
  } };
  const fields = { traceId: 'fixture-decision-1', action: 'HOLD',
    winnerStrategy: 'FixtureStrategy', confidencePct: 72, reason: 'synthetic setup rejected',
    observed: { price: 101, rejected: true }, status: 'skip' };
  emitTrace(ctx, 'DECISION_AUTOPSY', fields);
  await barrier();
  const dashboardOnly = received.length;
  const internal = [];
  const unsubscribe = subscribeTrace(frame => internal.push(frame));
  emitTrace(ctx, 'DECISION_AUTOPSY', { ...fields, traceId: 'fixture-decision-2' });
  await barrier();
  assert.equal(internal.length, 1);
  assert.equal(logs.length, 0);
  const disabledFrames = received.length;
  assert.equal(dashboardOnly, mode === 'candidate' ? 1 : 0);
  assert.equal(disabledFrames, mode === 'candidate' ? 2 : 0);
  if (mode === 'candidate') {
    assert.equal(received[0].fields.confidencePct, 72);
    assert.deepEqual(received[0].fields.observed, fields.observed);
    assert.equal(received[1].fields.traceId, internal[0].fields.traceId);
  }
  ctx.config.evalTraceEnabled = true;
  emitTrace(ctx, 'DECISION_AUTOPSY', { ...fields, traceId: 'fixture-decision-3' });
  await barrier();
  assert.equal(logs.length, 1);
  assert.equal(received.length, disabledFrames + 1);
  unsubscribe();
  let congestedSends = 0;
  emitTrace({ ...ctx, config: { ...ctx.config, evalTraceEnabled: false }, dashboardWs: {
    readyState: 1, bufferedAmount: 65537, send: () => { congestedSends += 1; },
  } }, 'DECISION_AUTOPSY', fields);
  assert.equal(congestedSends, 0);
  if (mode === 'candidate') assert(warnings.some(line => line.includes('bufferedAmount')));
  client.close();
  await once(client, 'close');
  await new Promise(resolve => server.close(resolve));
  return { mode, source: packet.files.map(f => ({ path: f.path,
    sha256: mode === 'candidate' ? f.candidate_sha256 : f.baseline_sha256 })),
    actualTransport: 'isolated loopback WebSocket',
    diagnosticsDisabled: { consoleRecords: 0, dashboardWithoutSubscriber: dashboardOnly,
      dashboardWithSubscriber: disabledFrames - dashboardOnly, internalSubscriberRecords: 1 },
    diagnosticsEnabled: { consoleRecords: 1, dashboardRecords: 1 },
    congestedSends, warningVisible: warnings.length > 0,
    limits: ['Synthetic decision fields; no trading execution',
      'Existing dashboard authentication and projection are separate pending work',
      'Current working-source snapshot; production process not activated'] };
}
const timeout = setTimeout(() => { process.stderr.write('Trace routing fixture timed out\n'); process.exit(1); }, 10000);
main().then(result => { clearTimeout(timeout); console.log = stdout; console.warn = stderr;
  process.stdout.write(`${JSON.stringify(result)}\n`);
}).catch(error => { clearTimeout(timeout); console.log = stdout; console.warn = stderr;
  process.stderr.write(`${error.stack}\n`); process.exitCode = 1; });
