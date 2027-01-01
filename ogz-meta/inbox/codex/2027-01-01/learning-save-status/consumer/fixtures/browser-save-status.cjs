'use strict';
// Prepared observation helper. Run only under the coordinator's runtime authorization.
// Uses the actual customer page, ordinary read-only settings requests, and natural
// pattern_analysis frames and the unchanged scheduled save. No forced save, fault,
// trade, settings update, trading import, source override, or injected frame.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { chromium } = require('/home/linuxuser/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const packet = path.resolve(__dirname, '..');
const phase = process.argv[2];
const options = {};
for (let i = 3; i < process.argv.length; i += 2) {
  assert(/^--[a-z-]+$/.test(process.argv[i]) && process.argv[i + 1], 'Expected named argument/value pairs');
  options[process.argv[i].slice(2)] = process.argv[i + 1];
}
assert.equal(phase, 'after', 'This helper is for the authorized post-activation observation only');
for (const key of ['source', 'runtime', 'symbol', 'watchlist-symbol']) assert(options[key], '--' + key + ' is required');
if (phase === 'after') assert(options.activation, '--activation is required for after');
const output = path.join(packet, 'browser-' + phase + '.json');
assert(!fs.existsSync(output), 'Preserve prior capture; use a separately named retry helper/receipt');
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const loadReceipt = file => ({ path: path.relative(process.cwd(), path.resolve(file)),
  sha256: hash(fs.readFileSync(file)), data: JSON.parse(fs.readFileSync(file)) });
const source = loadReceipt(options.source), runtime = loadReceipt(options.runtime);
assert(source.data.files && typeof source.data.files === 'object', 'Source manifest must contain a file -> SHA256 map');
const expectedFiles = source.data.files;
for (const [file, expected] of Object.entries(expectedFiles))
  assert.equal(hash(fs.readFileSync(file)), expected, 'Source manifest mismatch: ' + file);
const activation = options.activation ? loadReceipt(options.activation) : null;
const activationMs = activation ? Date.parse(activation.data.completedAt) : null;
if (phase === 'after') {
  assert.equal(activation.data.exitCode, 0, 'Activation did not complete successfully');
  assert(Number.isFinite(activationMs) && activationMs < Date.now(), 'Missing completed activation time');
  assert(Date.parse(runtime.data.capturedAt) >= activationMs, 'After runtime identity capture predates activation');
}
const canonicalize = value => Array.isArray(value) ? value.map(canonicalize)
  : value && typeof value === 'object'
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalize(value[key])])) : value;
const scopeFields = ['symbol', 'timeframe', 'brokerId', 'assetClass', 'executionMode'];
function sanitizedScope(scope) {
  assert(scope && [...scopeFields, 'accountId'].every(key => typeof scope[key] === 'string' && scope[key]), 'Incomplete observed frame scope');
  assert.notEqual(scope.accountId, 'default', 'Default account is not an observed identity');
  return { ...Object.fromEntries(scopeFields.map(key => [key, scope[key]])), accountHash: hash(scope.accountId) };
}
let dashboardToken = null;
const redactError = value => {
  const message = dashboardToken ? String(value).split(dashboardToken).join('[redacted]') : String(value);
  return message.replace(/([?&](?:token|ticket|key|auth)[^=\s]*=)[^\s&]+/gi, '$1[redacted]');
};
const frontendFiles = ['public/js/core.js', 'public/js/panels/pattern-card.js', 'public/js/panels/live-readouts.js', 'public/js/websocket.js', 'public/js/run-frontend-empire-v2.js'];
const frontendExpected = Object.fromEntries(frontendFiles.map(file => [file, hash(fs.readFileSync(file))]));
const preserved = Object.fromEntries(['config/settings.json', 'config/internals.json', '.env']
  .map(file => [file, hash(fs.readFileSync(file))]));
const expectedConfiguration = { role: 'bot' };
for (const name of ['settings', 'internals']) {
  const value = JSON.parse(fs.readFileSync('config/' + name + '.json'));
  expectedConfiguration[name] = value.revision;
  expectedConfiguration[name + 'Hash'] = hash(JSON.stringify(canonicalize(value)));
}
fs.mkdirSync(path.join(packet, 'private'), { recursive: true, mode: 0o700 });

(async () => {
  const receipt = { phase, startedAt: new Date().toISOString(), helperSha256: hash(fs.readFileSync(__filename)),
    stage: 'Post-activation save-status observation from pinned served frontend and natural runner frames',
    sourceManifest: { path: source.path, sha256: source.sha256, base: source.data.base || source.data.head, files: expectedFiles },
    runtimeReference: { path: runtime.path, sha256: runtime.sha256, capturedAt: runtime.data.capturedAt,
      head: runtime.data.head, processes: (runtime.data.processes || []).map(item => ({ name: item.name, pid: item.pid })) },
    activationReference: activation ? { path: activation.path, sha256: activation.sha256,
      completedAt: activation.data.completedAt, sourceCommit: activation.data.sourceCommit } : null,
    sourceOverride: false, fabricatedFrames: false, settingsChanged: false, frontendExpected,
    selectedSymbol: options.symbol, clickedWatchlistSymbol: options['watchlist-symbol'], pageErrors: [], servedSource: [], websocketLifecycle: [], windows: [], selectionWindows: [] };
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'en-US' });
  const page = await context.newPage();
  const pending = [];
  let activeWindow = 'authentication', socketNumber = 0;
  try {
    page.on('pageerror', error => receipt.pageErrors.push(redactError(error.message)));
    page.on('websocket', socket => {
      const id = ++socketNumber, openedAt = new Date().toISOString();
      const url = new URL(socket.url()); // Never retain query/session ticket.
      receipt.websocketLifecycle.push({ id, event: 'created', window: activeWindow, at: openedAt, origin: url.origin, pathname: url.pathname });
      socket.on('close', () => receipt.websocketLifecycle.push({ id, event: 'closed', window: activeWindow, at: new Date().toISOString() }));
    });
    page.on('response', response => {
      const url = new URL(response.url()), file = 'public' + url.pathname;
      if (frontendFiles.includes(file)) {
        const windowName = activeWindow;
        pending.push(response.body().then(body => {
          receipt.servedSource.push({ file, window: windowName, sha256: hash(body), status: response.status(), version: url.searchParams.get('v') });
        }));
      }
    });
    await page.goto('https://ogzprime.com/control-panel.html', { waitUntil: 'domcontentloaded' });
    await page.locator('#cpSignIn').waitFor({ state: 'visible' });
    dashboardToken = require('dotenv').parse(fs.readFileSync('.env')).WEBSOCKET_AUTH_TOKEN;
    assert(typeof dashboardToken === 'string' && dashboardToken, 'Dashboard credential is not configured');
    await page.locator('#cpToken').fill(dashboardToken);
    await page.locator('#cpSubmit').click();
    await page.waitForFunction(() => document.querySelector('select[aria-label="Settings bot owner"]')?.options.length > 1);

    for (const windowName of ['initial', 'page-refresh']) {
      activeWindow = windowName;
      const startedMs = Date.now();
      const response = windowName === 'initial'
        ? await page.goto('https://ogzprime.com/unified-dashboard-v2.html', { waitUntil: 'domcontentloaded' })
        : await page.reload({ waitUntil: 'domcontentloaded' });
      const http = { status: response.status(), cacheControl: response.headers()['cache-control'],
        bodySha256: hash(await response.body()) };
      assert.equal(http.status, 200); assert.match(http.cacheControl, /no-store/);
      assert.equal(http.bodySha256, expectedFiles['public/unified-dashboard-v2.html'], 'Served v2 HTML does not match the pinned source');
      await page.waitForFunction(() => window.OGZ?.get('Socket')?.isConnected());
      // Ordinary visible watchlist selection, not a synthetic event or direct panel mutation.
      const selector = '.ws-card[data-symbol=' + JSON.stringify(options['watchlist-symbol']) + ']';
      await page.locator(selector).click();
      await page.waitForFunction(symbol => window.OGZ?.get('PatternCard')?._compute().currentSymbol === symbol, options.symbol);
      const selection = await page.evaluate(() => ({
        watchlistSymbol: document.querySelector('.ws-card.selected')?.dataset.symbol || null,
        cardSymbol: window.OGZ.get('PatternCard')._compute().currentSymbol,
        chartSymbol: document.getElementById('cp-assetSelector')?.value || null,
        empireSymbol: window.OGZ.get('Empire')?.getScope('symbol') ?? null
      }));
      receipt.selectionWindows.push({ window: windowName, observedAt: new Date().toISOString(), ...selection });
      assert.equal(selection.watchlistSymbol, options['watchlist-symbol']);
      for (const key of ['cardSymbol', 'chartSymbol', 'empireSymbol']) assert.equal(selection[key], options.symbol, key);
      await page.evaluate(selectedSymbol => {
        const socket = window.OGZ.get('Socket');
        const observed = window.__patternReportingObservation = { startedAt: new Date().toISOString(),
          selectedFramesReceived: 0, frames: [], owners: { settings: [], states: [], disconnects: [], socketDisconnects: [], seenOwners: [], requests: [] } };
        const owners = observed.owners;
        const remember = ownerId => { if (typeof ownerId === 'string' && !owners.seenOwners.includes(ownerId)) owners.seenOwners.push(ownerId); };
        socket.registerHandler('settings_result', frame => {
          if (frame.success === true) remember(frame.ownerId);
          if (!owners.requests.some(request => request.requestId === frame.requestId)) return;
          owners.settings.push({ observedAt: new Date().toISOString(), requestId: frame.requestId,
            ownerId: frame.ownerId, success: frame.success, profile: frame.profile,
            configuration: Object.fromEntries(['role', 'fingerprint', 'settings', 'internals', 'settingsHash', 'internalsHash']
              .map(key => [key, frame.configuration?.[key]])) });
        });
        socket.registerHandler('state_update', frame => {
          remember(frame.ownerId);
          if (owners.states.length >= 64) return;
          const scope = frame.runtimeScope || frame.state?.runtimeScope;
          owners.states.push({ observedAt: new Date().toISOString(), timestamp: frame.timestamp, ownerId: frame.ownerId,
            scopeComplete: scope?.scopeComplete === true, runtimeScopeStatus: scope?.runtimeScopeStatus || null,
            scope: scope ? Object.fromEntries(['symbol', 'timeframe', 'brokerId', 'accountId', 'assetClass', 'executionMode'].map(key => [key, scope[key]])) : null });
        });
        socket.registerHandler('bot_disconnected', frame => owners.disconnects.push({ ownerId: frame.ownerId, timestamp: frame.timestamp }));
        socket.registerHandler('socket_disconnected', () => owners.socketDisconnects.push(new Date().toISOString()));
        window.__readPatternReportingSettings = () => {
          const request = { requestId: window.crypto.randomUUID(), sentAt: new Date().toISOString() };
          owners.requests.push(request);
          return socket.send({ type: 'get_settings', requestId: request.requestId });
        };
        socket.registerHandler('pattern_analysis', frame => {
          if (frame.symbol !== selectedSymbol) return;
          observed.selectedFramesReceived++;
          // Retain the first selected frame and the latest 63, so a late natural
          // save remains observable without keeping an unbounded frame history.
          if (observed.frames.length >= 64) observed.frames.splice(1, 1);
          const card = window.OGZ.get('PatternCard')._compute();
          const element = document.getElementById('patternCard');
          const text = selector => element?.querySelector(selector)?.textContent?.trim() ?? null;
          const project = pattern => pattern ? Object.fromEntries(['name', 'confidence', 'confidenceMeaning', 'direction', 'directionAuthority'].map(key => [key, pattern[key] ?? null])) : null;
          observed.frames.push({ observedAt: new Date().toISOString(), timestamp: frame.timestamp,
            ...Object.fromEntries(['symbol', 'timeframe', 'brokerId', 'accountId', 'assetClass', 'executionMode'].map(key => [key, frame[key]])),
            patternMemory: frame.patternMemory || null, pattern: project(frame.pattern),
            allPatterns: (frame.pattern?.allPatterns || []).map(project),
            rendered: { selectedSymbol: card.currentSymbol,
              chartSymbol: document.getElementById('cp-assetSelector')?.value || null,
              empireSymbol: window.OGZ.get('Empire')?.getScope('symbol') ?? null,
              currentTimestamp: card.currentPattern?.ts ?? null,
              currentPattern: card.currentPattern ? { confidence: card.currentPattern.confidence,
                confidenceMeaning: card.currentPattern.confidenceMeaning ?? null, directionAuthority: card.currentPattern.directionAuthority ?? null } : null,
              memoryValues: Object.fromEntries(['total', 'totalObservations', 'totalOutcomes'].map(key => [key, text('[data-pattern-stat="' + key + '"]')])),
              persistenceStatus: element?.querySelector('.pc-memory-persistence')?.dataset.saveStatus ?? null,
              persistenceText: text('[data-pattern-persistence="status"]'),
              lastAttemptAt: text('[data-pattern-persistence="lastAttemptAt"]'),
              errorCode: text('[data-pattern-persistence="errorCode"]'),
              lastSuccessfulWriteAt: text('[data-pattern-persistence="lastSuccessfulWriteAt"]'),
              snapshotValues: Object.fromEntries(['totalPatterns', 'totalObservations', 'totalOutcomes'].map(key => [key, text('[data-pattern-snapshot-stat="' + key + '"]')])),
              memoryText: text('.pc-memory-summary'), confidenceLabel: text('.pc-conf-label'), confidenceValue: text('.pc-conf-val'),
              evidenceMeaning: text('.pc-evidence-meaning'), directionAuthority: text('.pc-direction-authority'),
              classes: element ? [...element.classList] : [] } });
        });
      }, options.symbol);
      assert(await page.evaluate(() => window.__readPatternReportingSettings()), 'Initial read-only settings request was not sent');
      await page.waitForFunction(windowName => {
        const observed = window.__patternReportingObservation;
        const notAttempted = observed.frames.find(frame => frame.patternMemory?.persistence?.status === 'not_attempted');
        const saved = observed.frames.filter(frame => frame.patternMemory?.persistence?.status === 'saved');
        const ready = windowName === 'initial'
          ? notAttempted && saved.some(frame => frame.timestamp > notAttempted.timestamp)
          : saved.length >= 2;
        return ready && observed.owners.states.some(state => state.scopeComplete)
          && observed.owners.settings.length > 0
          && Date.now() - Date.parse(observed.startedAt) >= 15000;
      }, windowName, { timeout: windowName === 'initial' ? 420000 : 120000 });
      assert(await page.evaluate(() => window.__readPatternReportingSettings()), 'Final read-only settings request was not sent');
      await page.waitForTimeout(15000);
      const raw = await page.evaluate(() => window.__patternReportingObservation);
      const windowReceipt = { name: windowName, http, startedAt: new Date(startedMs).toISOString(),
        finishedAt: new Date().toISOString(), normalReadResponseWindowMs: 15000,
        selectedFramesReceived: raw.selectedFramesReceived, retainedFrameLimit: 64,
        frames: raw.frames.map(frame => { const { accountId, ...rest } = frame; return { ...rest, ...sanitizedScope(frame) }; }),
        owners: { ...raw.owners, states: raw.owners.states.map(state => ({ ...state,
          scope: state.scopeComplete ? sanitizedScope(state.scope) : null })) }, displayJoins: [] };
      // Preserve sanitized observed data before assertions so an incomplete attempt
      // remains evidence rather than a success-only receipt.
      receipt.windows.push(windowReceipt);
      const owners = windowReceipt.owners;
      assert.equal(owners.seenOwners.length, 1, 'Expected one observed connected owner');
      assert.equal(owners.disconnects.length, 0, 'Bot disconnected during observation window');
      assert.equal(owners.socketDisconnects.length, 0, 'Unexpected relay reconnect inside observation window');
      const ownerId = owners.seenOwners[0];
      for (const request of owners.requests) {
        const replies = owners.settings.filter(reply => reply.requestId === request.requestId);
        assert.equal(replies.length, 1, 'Each request must have exactly one observed reply');
        const reply = replies[0];
        assert(reply.success === true && reply.ownerId === ownerId && reply.profile === 'paper');
        for (const [key, value] of Object.entries(expectedConfiguration)) assert.equal(reply.configuration[key], value, key);
        assert(typeof reply.configuration.fingerprint === 'string' && reply.configuration.fingerprint);
      }
      assert.deepEqual(owners.settings[0].configuration, owners.settings[1].configuration);
      const states = owners.states.filter(state => state.scopeComplete && state.runtimeScopeStatus === 'complete');
      assert(states.length > 0 && states.every(state => state.ownerId === ownerId));
      for (const frame of windowReceipt.frames) {
        assert(states.some(state => ['brokerId', 'accountHash', 'assetClass', 'executionMode'].every(key => state.scope[key] === frame[key])), 'Frame account scope was not observed from settings owner');
        assert(Number.isFinite(frame.timestamp) && frame.timestamp >= startedMs, 'Frame timestamp predates this page window');
        if (phase === 'after') assert(frame.timestamp >= activationMs && Date.parse(frame.observedAt) >= activationMs, 'Frame predates activation');
        const memory = frame.patternMemory;
        const counts = ['total', 'totalObservations', 'totalOutcomes'].map(key => ({ key, value: memory?.[key] ?? null,
          displayed: frame.rendered.memoryValues[key], matches: Number.isFinite(memory?.[key]) && frame.rendered.memoryValues[key] === memory[key].toLocaleString('en-US') }));
        const persistence = memory?.persistence;
        assert(persistence?.enabled === true && ['not_attempted', 'saved'].includes(persistence.status), 'Natural observation did not report enabled not_attempted/saved persistence');
        const statusMatches = frame.rendered.persistenceStatus === persistence.status
          && frame.rendered.persistenceText === (persistence.status === 'saved' ? 'Last write completed' : 'Not yet attempted');
        const attempt = persistence.lastAttempt, snapshot = persistence.lastSuccessfulWrite;
        const attemptMatches = frame.rendered.lastAttemptAt === (attempt?.at ?? null)
          && frame.rendered.errorCode === (attempt?.errorCode ?? null);
        const snapshotTimeMatches = frame.rendered.lastSuccessfulWriteAt === (snapshot?.at ?? null);
        const snapshotCounts = ['totalPatterns', 'totalObservations', 'totalOutcomes'].map(key => ({ key,
          value: snapshot?.[key] ?? null, displayed: frame.rendered.snapshotValues[key],
          matches: snapshot ? Number.isFinite(snapshot[key]) && frame.rendered.snapshotValues[key] === snapshot[key].toLocaleString('en-US')
            : frame.rendered.snapshotValues[key] === null }));
        assert(statusMatches && attemptMatches && snapshotTimeMatches && snapshotCounts.every(join => join.matches), 'Save receipt does not match displayed status/time/snapshot counts');
        if (persistence.status === 'not_attempted') {
          assert.equal(attempt, null); assert.equal(snapshot, null);
        } else {
          assert(attempt?.success === true && attempt.errorCode === null && snapshot);
          assert(Date.parse(attempt.at) >= activationMs && Date.parse(attempt.at) <= frame.timestamp, 'Attempt time is outside this activated process/frame');
          assert(Date.parse(snapshot.at) >= activationMs && Date.parse(snapshot.at) <= frame.timestamp, 'Snapshot time is outside this activated process/frame');
        }
        const selected = frame.symbol === frame.rendered.selectedSymbol;
        const historical = frame.pattern?.confidenceMeaning === 'historical_outcome_score';
        const meaningMatches = !selected ? null : frame.pattern === null
          ? frame.rendered.currentPattern === null && frame.rendered.confidenceLabel === null
          : frame.rendered.currentTimestamp === frame.timestamp
            && frame.rendered.confidenceLabel === (historical ? 'Historical outcome score' : 'Confidence')
            && frame.rendered.confidenceValue === Math.round(frame.pattern.confidence * 100) + '%'
            && frame.rendered.currentPattern?.confidenceMeaning === frame.pattern.confidenceMeaning
            && frame.rendered.currentPattern?.directionAuthority === frame.pattern.directionAuthority
            && (historical ? frame.rendered.evidenceMeaning === 'Historical evidence; not a calibrated win probability.' : frame.rendered.evidenceMeaning === null)
            && (frame.pattern.directionAuthority === 'none' ? frame.rendered.directionAuthority === 'This evidence does not choose buy or sell.' : frame.rendered.directionAuthority === null);
        windowReceipt.displayJoins.push({ timestamp: frame.timestamp, observedAt: frame.observedAt,
          ...Object.fromEntries([...scopeFields, 'accountHash'].map(key => [key, frame[key]])), selected, historical, patternPresent: frame.pattern !== null, counts, meaningMatches,
          persistenceStatus: persistence.status, statusMatches, attemptMatches, snapshotTimeMatches, snapshotCounts });
        if (phase === 'after') {
          assert(memory && memory.status === 'available');
          assert.equal(memory.population, 'active_bank_all_scopes');
          assert.equal(memory.counterMeaning, 'cumulative_accepted_calls');
          assert.equal(memory.count, memory.totalObservations); assert.equal(memory.uniquePatterns, memory.total);
          assert.equal(memory.growthRate, null); assert.equal(memory.growthRateStatus, 'not_measured');
          assert(counts.every(join => join.matches), 'Natural statistics do not match displayed counts');
          assert.match(frame.rendered.memoryText, /all symbols and timeframes/);
          assert.match(frame.rendered.memoryText, /In-memory retained patterns/);
          assert.match(frame.rendered.memoryText, /Local snapshot \(this bank\/process\)/);
          assert.match(frame.rendered.memoryText, /not unique trades or proof of disk persistence/);
          if (selected) {
            assert.equal(frame.rendered.chartSymbol, frame.symbol, 'Chart selection differs from observed selected frame');
            assert.equal(frame.rendered.empireSymbol, frame.symbol, 'Empire selection differs from observed selected frame');
            assert(meaningMatches, 'Current selected pattern meaning does not match DOM');
          }
        }
      }
      windowReceipt.observedOwnerId = ownerId;
      windowReceipt.settingsAndFrameAccountJoined = true;
      await page.locator('#patternCard').screenshot({ path: path.join(packet, 'private', 'browser-' + phase + '-' + windowName + '.png') });
    }
    await Promise.all(pending);
    for (const windowName of ['initial', 'page-refresh']) for (const file of frontendFiles) {
      const sources = receipt.servedSource.filter(item => item.window === windowName && item.file === file);
      assert(sources.length > 0 && sources.every(item => item.status === 200 && item.sha256 === frontendExpected[file]), 'Served source mismatch: ' + windowName + ':' + file);
    }
    assert.equal(receipt.windows[0].observedOwnerId, receipt.windows[1].observedOwnerId);
    assert.deepEqual(receipt.windows[0].owners.settings[0].configuration, receipt.windows[1].owners.settings[0].configuration);
    const initialSockets = receipt.websocketLifecycle.filter(item => item.event === 'created' && item.window === 'initial');
    const refreshedSockets = receipt.websocketLifecycle.filter(item => item.event === 'created' && item.window === 'page-refresh');
    assert(initialSockets.length > 0 && refreshedSockets.length > 0);
    assert(initialSockets.every(first => refreshedSockets.every(next => next.id !== first.id && Date.parse(next.at) >= Date.parse(receipt.windows[1].startedAt))),
      'Page refresh did not observe a distinct new connection');
    const initialFrames = receipt.windows[0].frames;
    const notAttempted = initialFrames.find(frame => frame.patternMemory.persistence.status === 'not_attempted');
    const saved = initialFrames.find(frame => frame.patternMemory.persistence.status === 'saved' && frame.timestamp > notAttempted?.timestamp);
    assert(notAttempted && saved, 'Natural not_attempted to saved transition was not observed');
    const afterRefresh = receipt.windows[1].frames.filter(frame => frame.patternMemory.persistence.status === 'saved');
    assert(afterRefresh.length >= 2 && afterRefresh.every(frame => Date.parse(frame.patternMemory.persistence.lastSuccessfulWrite.at) >= Date.parse(saved.patternMemory.persistence.lastSuccessfulWrite.at)),
      'Fresh page did not retain the same or newer completed snapshot receipt');
    receipt.naturalTransition = { notAttemptedFrameAt: notAttempted.timestamp, savedFrameAt: saved.timestamp,
      lastAttempt: saved.patternMemory.persistence.lastAttempt, lastSuccessfulWrite: saved.patternMemory.persistence.lastSuccessfulWrite,
      refreshedSavedFrameTimes: afterRefresh.map(frame => frame.timestamp), unchangedScheduledIntervalMs: 300000 };
    const joins = receipt.windows.flatMap(window => window.displayJoins);
    receipt.summary = { frames: joins.length, countJoins: joins.flatMap(join => join.counts).filter(join => join.matches).length,
      selectedPatternJoins: joins.filter(join => join.selected && join.meaningMatches).length,
      historicalSelectedJoins: joins.filter(join => join.selected && join.historical && join.meaningMatches).length,
      detectorSelectedJoins: joins.filter(join => join.selected && join.patternPresent && !join.historical && join.meaningMatches).length,
      selectedEmptyJoins: joins.filter(join => join.selected && !join.patternPresent && join.meaningMatches).length,
      saveStatusJoins: joins.filter(join => join.statusMatches).length,
      attemptReceiptJoins: joins.filter(join => join.attemptMatches).length,
      snapshotTimeJoins: joins.filter(join => join.snapshotTimeMatches).length,
      snapshotCountJoins: joins.flatMap(join => join.snapshotCounts).filter(join => join.matches && join.value !== null).length,
      naturalNotAttemptedToSavedObserved: true, pageRefreshFreshSavedReceiptObserved: true,
      pageRefreshNewConnectionObserved: true };
    receipt.historicalMeaningProof = receipt.summary.historicalSelectedJoins > 0 ? 'observed' : 'not observed naturally in this capture; no live historical-label claim';
    assert.deepEqual(receipt.pageErrors, []);
    for (const [file, digest] of Object.entries({ ...preserved, ...expectedFiles, ...frontendExpected }))
      assert.equal(hash(fs.readFileSync(file)), digest, 'File changed during capture: ' + file);
    receipt.configurationCredentialsAndPinnedSourcePreserved = true;
    receipt.completed = true;
  } catch (error) {
    receipt.failure = redactError(error.message); process.exitCode = 1;
    // Retain naturally collected data from a timeout/incomplete window too.
    // Account identifiers are replaced before this partial capture is written.
    try {
      const partial = await page.evaluate(() => window.__patternReportingObservation || null);
      if (partial && !receipt.windows.some(window => window.name === activeWindow)) {
        const stripAccount = value => {
          const { accountId, ...rest } = value;
          return { ...rest, accountHash: typeof accountId === 'string' && accountId ? hash(accountId) : null };
        };
        receipt.partialWindow = { name: activeWindow, startedAt: partial.startedAt,
          selectedFramesReceived: partial.selectedFramesReceived, frames: partial.frames.map(stripAccount), owners: { ...partial.owners,
            states: partial.owners.states.map(state => ({ ...state, scope: state.scope ? stripAccount(state.scope) : null })) } };
      }
    } catch (captureError) { receipt.partialCaptureFailure = redactError(captureError.message); }
  } finally {
    receipt.finishedAt = new Date().toISOString();
    receipt.expectedConfiguration = expectedConfiguration;
    receipt.limits = [
      'Read-only natural scheduled-save observation. Failed, disabled, unknown, empty-bank and disconnect contrasts remain isolated evidence unless naturally observed here.',
      'Page reload proves a fresh authenticated page, actual new socket and fresh save-status receipt. Observing closure of the old socket is not required or inferred; no automatic network-loss recovery claim.',
      'Current counts are in-memory active-bank records and cumulative accepted calls across scopes, not unique trades or pending-data totals. Last snapshot counts are a separate completed local write receipt; no fsync/crash durability or all-current-data-saved claim.',
      'The helper does not read bank contents. The coordinator separately joins lastSuccessfulWrite counts to minimal active-bank metadata. Natural timer attribution uses the unchanged source/config plus no forced-save action; the DTO itself does not label save-call origin.',
      'One owner was observed through correlated settings and state replies; the API has no complete-owner-list marker. Pattern frames have no PID/ownerId. Separate runtime source/process/TCP captures supply process attribution.',
      'Frame account scope joins owner state by broker/account/asset class/mode. Symbol/timeframe are retained per frame; no claim that bank totals are selected-symbol totals.',
      'No position, closed-record, source activation or environment preservation claim is supplied by this browser helper alone.'
    ];
    await Promise.allSettled(pending);
    fs.writeFileSync(output, JSON.stringify(receipt, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
    for (const file of fs.readdirSync(path.join(packet, 'private'))) if (file.startsWith('browser-' + phase + '-'))
      fs.chmodSync(path.join(packet, 'private', file), 0o600);
    await context.close(); await browser.close();
    console.log(JSON.stringify({ phase, completed: receipt.completed || false, failure: receipt.failure, summary: receipt.summary }));
  }
})().catch(error => { console.error(redactError(error.message)); process.exitCode = 1; });
