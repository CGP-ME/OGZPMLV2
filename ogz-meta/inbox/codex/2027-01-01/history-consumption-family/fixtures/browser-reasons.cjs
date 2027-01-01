'use strict';
// Authorized observation of the actual customer page. No trading imports or synthetic frames.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { chromium } = require('/home/linuxuser/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const packet = path.resolve(__dirname, '..', 'runtime'), phase = process.argv[2];
assert(['before', 'after'].includes(phase));
assert(!fs.existsSync(path.join(packet, 'browser-' + phase + '.json')), 'Retain existing capture; use a separately named retry script/artifact');
fs.mkdirSync(path.join(packet, 'private'), { recursive: true, mode: 0o700 });
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
// Same JSON ordering as ConfigLoader.canonicalize; no production module import.
const canonicalize = value => Array.isArray(value) ? value.map(canonicalize)
  : value && typeof value === 'object'
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalize(value[key])])) : value;
const scopeFields = ['symbol', 'timeframe', 'brokerId', 'assetClass', 'executionMode'];
function sanitizedScope(scope) {
  assert(scope && [...scopeFields, 'accountId'].every(key => typeof scope[key] === 'string' && scope[key]), 'Incomplete observed account scope');
  assert.notEqual(scope.accountId, 'default', 'Default account is not an observed runtime identity');
  return { ...Object.fromEntries(scopeFields.map(key => [key, scope[key]])), accountHash: hash(scope.accountId) };
}
(async () => {
  const receipt = { phase, startedAt: new Date().toISOString(), sourceOverride: false,
    fabricatedFrames: false, settingsChanged: false, pageErrors: [], servedSource: {} };
  const preserved = Object.fromEntries(['config/settings.json', 'config/internals.json', '.env']
    .map(file => [file, hash(fs.readFileSync(file))]));
  const expectedConfiguration = { role: 'bot' };
  for (const name of ['settings', 'internals']) {
    const value = JSON.parse(fs.readFileSync('config/' + name + '.json'));
    expectedConfiguration[name] = value.revision;
    expectedConfiguration[name + 'Hash'] = hash(JSON.stringify(canonicalize(value)));
  }
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  const pending = [];
  try {
    page.on('pageerror', error => receipt.pageErrors.push(error.message));
    page.on('response', response => {
      const file = new URL(response.url()).pathname;
      if (file === '/js/panels/confidence-heatbar.js') pending.push(response.body().then(body => {
        receipt.servedSource['public' + file] = hash(body);
      }));
    });
    await page.goto('https://ogzprime.com/control-panel.html', { waitUntil: 'domcontentloaded' });
    await page.locator('#cpSignIn').waitFor({ state: 'visible' });
    await page.locator('#cpToken').fill(require('dotenv').parse(fs.readFileSync('.env')).WEBSOCKET_AUTH_TOKEN);
    await page.locator('#cpSubmit').click();
    await page.waitForFunction(() => document.querySelector('select[aria-label="Settings bot owner"]')?.options.length > 1);
    const response = await page.goto('https://ogzprime.com/unified-dashboard-v2.html', { waitUntil: 'domcontentloaded' });
    receipt.httpStatus = response.status();
    receipt.cacheControl = response.headers()['cache-control'];
    await page.waitForFunction(() => window.OGZ?.get('Socket')?.isConnected());
    await page.evaluate(() => {
      window.__reasonObservations = [];
      window.__ownerObservations = { startedAt: new Date().toISOString(), settings: [], states: [],
        disconnects: [], socketDisconnects: [], seenOwners: [], requests: [] };
      const socket = window.OGZ.get('Socket');
      const owners = window.__ownerObservations;
      const rememberOwner = ownerId => {
        if (typeof ownerId === 'string' && !owners.seenOwners.includes(ownerId)) owners.seenOwners.push(ownerId);
      };
      socket.registerHandler('settings_result', frame => {
        if (frame.success === true) rememberOwner(frame.ownerId);
        if (!owners.requests.some(request => request.requestId === frame.requestId)) return;
        owners.settings.push({ observedAt: new Date().toISOString(), requestId: frame.requestId,
          ownerId: frame.ownerId, success: frame.success, profile: frame.profile,
          configuration: Object.fromEntries(['role', 'fingerprint', 'settings', 'internals', 'settingsHash', 'internalsHash']
            .map(key => [key, frame.configuration?.[key]])) });
      });
      socket.registerHandler('state_update', frame => {
        rememberOwner(frame.ownerId);
        if (owners.states.length >= 64) return;
        const scope = frame.runtimeScope || frame.state?.runtimeScope;
        owners.states.push({ observedAt: new Date().toISOString(), timestamp: frame.timestamp,
          ownerId: frame.ownerId, scopeComplete: scope?.scopeComplete === true,
          runtimeScopeStatus: scope?.runtimeScopeStatus || null,
          scope: scope ? Object.fromEntries(['symbol', 'timeframe', 'brokerId', 'accountId', 'assetClass', 'executionMode']
            .map(key => [key, scope[key]])) : null });
      });
      socket.registerHandler('bot_disconnected', frame => owners.disconnects.push({ ownerId: frame.ownerId, timestamp: frame.timestamp }));
      socket.registerHandler('socket_disconnected', () => owners.socketDisconnects.push(new Date().toISOString()));
      window.__requestOwnerSettings = () => {
        const request = { requestId: window.crypto.randomUUID(), sentAt: new Date().toISOString() };
        owners.requests.push(request);
        return socket.send({ type: 'get_settings', requestId: request.requestId });
      };
      for (const type of ['bot_thinking', 'signal_analysis']) socket.registerHandler(type, frame => {
        if (window.__reasonObservations.length >= 12) return;
        const rows = type === 'bot_thinking' ? frame.strategy_stack : frame.signal?.nonCandidateResults;
        if (!Array.isArray(rows) || !rows.length) return;
        const projected = rows.map(row => ({ name: row.name || row.strategyName || row.id,
          owner: row.realName || row.strategyName || row.id,
          status: row.status, confidence: row.confidence, reason: row.reason,
          rejectReason: row.rejectReason, rejectedBy: row.rejectedBy }));
        const rendered = [...document.querySelectorAll('#confidenceHeatbar .hb-segment')]
          .map(element => ({ name: element.querySelector('.hb-name')?.textContent,
            text: element.querySelector('.hb-conf')?.textContent, title: element.title }));
        window.__reasonObservations.push({ type, observedAt: new Date().toISOString(), timestamp: frame.timestamp,
          symbol: frame.symbol, timeframe: frame.timeframe,
          brokerId: frame.brokerId, accountId: frame.accountId, assetClass: frame.assetClass,
          executionMode: frame.executionMode,
          rows: projected, rendered });
      });
    });
    assert(await page.evaluate(() => window.__requestOwnerSettings()), 'Read-only owner request was not sent');
    await page.waitForFunction(() => window.__reasonObservations.some(frame =>
      frame.rows.some(row => row.owner === 'OGZTPO'))
      && window.__ownerObservations.states.some(frame => frame.scopeComplete)
      && window.__ownerObservations.settings.length > 0
      && Date.now() - Date.parse(window.__ownerObservations.startedAt) >= 15000, {}, { timeout: 115000 });
    assert(await page.evaluate(() => window.__requestOwnerSettings()), 'Final read-only owner request was not sent');
    // The existing read API has no end-of-owner-list frame. Collect its normal
    // 15-second response window and report observed owners, not a global census.
    await page.waitForTimeout(15000);
    const captured = await page.evaluate(() => ({ frames: window.__reasonObservations, owners: window.__ownerObservations }));
    receipt.frames = captured.frames.map(frame => {
      const { accountId, ...rest } = frame;
      return { ...rest, ...sanitizedScope(frame) };
    });
    receipt.ownerObservation = { ...captured.owners,
      states: captured.owners.states.map(frame => ({ ...frame,
        scope: frame.scopeComplete ? sanitizedScope(frame.scope) : null })),
      expectedConfiguration, collectionWindowMs: 15000 };
    const owner = receipt.ownerObservation;
    assert.equal(owner.seenOwners.length, 1, 'More than one connected owner was observed');
    assert.equal(owner.disconnects.length, 0, 'An observed bot disconnected during capture');
    assert.equal(owner.socketDisconnects.length, 0, 'Browser relay connection changed during capture');
    const ownerId = owner.seenOwners[0];
    for (const request of owner.requests) {
      const replies = owner.settings.filter(item => item.requestId === request.requestId);
      assert.equal(replies.length, 1, 'Each read must receive exactly one observed owner reply');
      const reply = replies[0];
      assert(reply.success === true && reply.ownerId === ownerId && reply.profile === 'paper');
      for (const [key, value] of Object.entries(expectedConfiguration)) assert.equal(reply.configuration[key], value, key);
      assert(typeof reply.configuration.fingerprint === 'string' && reply.configuration.fingerprint);
    }
    assert.deepEqual(owner.settings[0].configuration, owner.settings[1].configuration);
    const states = owner.states.filter(frame => frame.scopeComplete && frame.runtimeScopeStatus === 'complete');
    assert(states.length > 0 && states.every(frame => frame.ownerId === ownerId));
    for (const frame of receipt.frames) assert(states.some(state =>
      ['brokerId', 'accountHash', 'assetClass', 'executionMode'].every(key => state.scope[key] === frame[key])),
    'Decision account identity was not observed from the settings owner');
    owner.observedOwnerId = ownerId;
    owner.settingsAndStateScopeJoined = true;
    receipt.tpoRows = receipt.frames.flatMap(frame => frame.rows.filter(row => row.owner === 'OGZTPO').map(row => ({ ...row, observedAt: frame.observedAt, timestamp: frame.timestamp, symbol: frame.symbol, timeframe: frame.timeframe })));
    receipt.noCandidateRows = receipt.frames.flatMap(frame => frame.rows.filter(row => row.status === 'no_signal'));
    receipt.missingReasons = receipt.noCandidateRows.filter(row => !row.reason);
    receipt.displayJoins = receipt.frames.flatMap(frame => frame.rows.filter(row => row.status === 'no_signal')
      .map(row => ({ name: row.name, reason: row.reason,
        rendered: frame.rendered.find(view => view.name === row.name),
        matches: frame.rendered.some(view => view.name === row.name && view.title.includes(row.reason || 'Strategy did not supply a reason')) })));
    await page.locator('#confidenceHeatbar').screenshot({ path: path.join(packet, 'private', phase + '.png') });
    await Promise.all(pending);
    assert.equal(receipt.httpStatus, 200);
    assert.match(receipt.cacheControl, /no-store/);
    assert.equal(receipt.servedSource['public/js/panels/confidence-heatbar.js'], hash(fs.readFileSync('public/js/panels/confidence-heatbar.js')));
    assert(receipt.displayJoins.length > 0 && receipt.displayJoins.every(row => row.matches));
    assert.deepEqual(receipt.pageErrors, []);
    if (phase === 'after') {
      assert.equal(receipt.missingReasons.length, 0);
      assert(receipt.tpoRows.length > 0);
      for (const row of receipt.tpoRows) {
        assert(row.reason, 'TPO must supply its current condition');
        assert(/^(No valid TPO crossover on this candle|TPO crossover strength |TPO crossover is outside |TPO crossover lacks |OGZ TPO )/.test(row.reason), row.reason);
      }
    }
    for (const [file, digest] of Object.entries(preserved)) assert.equal(hash(fs.readFileSync(file)), digest, file);
    receipt.configurationAndCredentialsPreserved = true;
    receipt.completed = true;
  } catch (error) {
    receipt.failure = error.message;
    process.exitCode = 1;
  } finally {
    receipt.finishedAt = new Date().toISOString();
    receipt.limits = 'Natural current paper TPO condition at the served heatbar after process startup, not necessarily its first decision. Existing settings replies and state_update identify one observed relay owner; the read API has no complete-owner-list marker. Decision frames contain no PID or relay ownerId. Process attribution uses separately captured unique bot/relay TCP tuples and matching runtime scope, not a per-frame PID field. Readiness is inferred from the post-calculation producer reason with timing checked separately; no fabricated frame, forced strategy or broker-fill claim.';
    fs.writeFileSync(path.join(packet, 'browser-' + phase + '.json'), JSON.stringify(receipt, null, 2) + '\n', { mode: 0o600 });
    await context.close(); await browser.close();
    console.log(JSON.stringify({ phase, completed: receipt.completed, failure: receipt.failure,
      rows: receipt.noCandidateRows?.length, missing: receipt.missingReasons?.map(row => row.name) }));
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
