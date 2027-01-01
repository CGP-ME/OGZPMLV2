'use strict';
// Retained-evidence analysis only. Built-ins read immutable JSON/source bytes.
// No production imports, browser execution, credentials, network, subprocesses,
// process/state inspection, source mutations or original-receipt mutations.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = process.cwd();
const packet = path.resolve(__dirname, '..');
const sourceReceiptPath = path.join(packet, 'browser-after.json');
const originalHelperPath = path.join(__dirname, 'browser-reporting-after.cjs');
const EXPECTED_RECEIPT = '29af307496dff4308a6643aa714eea310bad243f18ae7b2208520f5ff283e3ae';
const EXPECTED_HELPER = '1a7ca48ead4b0b9b299c51b77cb56c3bf148a18ec6d423367bd724cd00521b0f';
const ORIGINAL_FAILURE = 'Page refresh did not observe closure of the old actual connection';
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const fileHash = name => hash(fs.readFileSync(name));
const relative = name => path.relative(root, name);
const read = name => JSON.parse(fs.readFileSync(name, 'utf8'));
const inputHashes = {};
const pinInput = name => { inputHashes[relative(name)] = fileHash(name); return read(name); };
const time = value => { const result = Date.parse(value); assert(Number.isFinite(result), 'Invalid captured time'); return result; };
const canonicalize = value => Array.isArray(value) ? value.map(canonicalize)
  : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalize(value[key])])) : value;
assert.equal(fileHash(sourceReceiptPath), EXPECTED_RECEIPT, 'Original receipt identity changed');
assert.equal(fileHash(originalHelperPath), EXPECTED_HELPER, 'Original helper identity changed');
const receipt = pinInput(sourceReceiptPath);
inputHashes[relative(originalHelperPath)] = EXPECTED_HELPER;
assert.equal(receipt.helperSha256, EXPECTED_HELPER);
assert.equal(receipt.failure, ORIGINAL_FAILURE);
assert.equal(receipt.completed, undefined, 'Do not relabel the original helper as completed');
assert.equal(receipt.summary, undefined, 'Original failed receipt did not reach summary creation');
assert.equal(receipt.phase, 'after');
for (const key of ['sourceOverride', 'fabricatedFrames', 'settingsChanged']) assert.equal(receipt[key], false, key);
assert.deepEqual(receipt.pageErrors, []);
const reference = ref => {
  const filename = path.resolve(root, ref.path);
  assert.equal(fileHash(filename), ref.sha256, 'Referenced receipt identity differs: ' + ref.path);
  return pinInput(filename);
};
const source = reference(receipt.sourceManifest);
const runtime = reference(receipt.runtimeReference);
const activation = reference(receipt.activationReference);
assert.deepEqual(source.files, receipt.sourceManifest.files);
assert.equal(Object.keys(source.files).length, 7);
assert.equal(activation.exitCode, 0);
assert.equal(activation.sourceCommit, activation.remoteCommit);
assert.equal(activation.sourceCommit, runtime.head);
assert.equal(activation.sourceCommit, receipt.activationReference.sourceCommit);
assert.equal(activation.completedAt, receipt.activationReference.completedAt);
assert.equal(runtime.capturedAt, receipt.runtimeReference.capturedAt);
assert.equal(runtime.head, receipt.runtimeReference.head);
assert.deepEqual(activation.reviewedSourceHashes, source.files);
assert.equal(activation.sourceManifestSha256, runtime.sourceManifestSha256);
assert.deepEqual(receipt.runtimeReference.processes, runtime.processes.map(({ name, pid }) => ({ name, pid })));
const processNames = runtime.processes.map(item => item.name);
assert.deepEqual([...processNames].sort(), ['ogz-prime-v2', 'ogz-stripe', 'ogz-supervisor', 'ogz-websocket']);
assert.equal(new Set(processNames).size, 4);
assert(runtime.processes.every(item => item.pid > 0 && item.status === 'online'
  && item.canonicalLaunchEnvironmentMatches === true && item.alternateOverrideKeys.length === 0));
const bot = runtime.processes.find(item => item.name === 'ogz-prime-v2');
const activatedAt = time(activation.completedAt);
assert(bot.startedAtMs >= time(activation.startedAt) && bot.startedAtMs <= activatedAt);
assert(time(runtime.capturedAt) >= activatedAt);
assert(time(receipt.startedAt) >= time(runtime.capturedAt));

const sourceChecks = {};
for (const files of [source.files, receipt.frontendExpected]) for (const [name, digest] of Object.entries(files)) {
  if (Object.hasOwn(sourceChecks, name)) assert.equal(sourceChecks[name], digest);
  assert.equal(fileHash(path.join(root, name)), digest, 'Current source differs: ' + name);
  sourceChecks[name] = digest;
}
const configChecks = {};
const expectedConfiguration = { role: 'bot' };
for (const name of ['settings', 'internals']) {
  const file = 'config/' + name + '.json';
  const bytes = fs.readFileSync(path.join(root, file));
  const data = JSON.parse(bytes);
  assert.equal(hash(bytes), runtime.configHashes[file], file + ' differs from retained post-activation capture');
  expectedConfiguration[name] = data.revision;
  expectedConfiguration[name + 'Hash'] = hash(JSON.stringify(canonicalize(data)));
  configChecks[file] = hash(bytes);
}
assert.deepEqual(expectedConfiguration, receipt.expectedConfiguration);
assert.equal(receipt.selectedSymbol, 'BTC-USD');
assert.equal(receipt.clickedWatchlistSymbol, 'BTC');
assert.deepEqual(receipt.windows.map(window => window.name), ['initial', 'page-refresh']);
assert.deepEqual(receipt.selectionWindows.map(window => window.window), ['initial', 'page-refresh']);
assert(time(receipt.windows[1].startedAt) > time(receipt.windows[0].finishedAt));

const scopeKeys = ['symbol', 'timeframe', 'brokerId', 'accountHash', 'assetClass', 'executionMode'];
const allRequests = new Set(), ownerIds = new Set(), configurations = new Set();
const frames = [], joins = [], pageChecks = [];
for (const window of receipt.windows) {
  const begin = time(window.startedAt), end = time(window.finishedAt);
  assert(begin >= activatedAt && end >= begin && end <= time(receipt.finishedAt));
  assert.equal(window.http.status, 200);
  assert.match(window.http.cacheControl, /no-store/);
  assert.equal(window.http.bodySha256, source.files['public/unified-dashboard-v2.html']);
  for (const [file, digest] of Object.entries(receipt.frontendExpected)) {
    const served = receipt.servedSource.filter(item => item.window === window.name && item.file === file);
    assert(served.length > 0 && served.every(item => item.status === 200 && item.sha256 === digest), 'Served source differs: ' + file);
  }
  const selection = receipt.selectionWindows.find(item => item.window === window.name);
  assert(selection && time(selection.observedAt) >= begin && time(selection.observedAt) <= end);
  assert.equal(selection.watchlistSymbol, 'BTC');
  for (const key of ['cardSymbol', 'chartSymbol', 'empireSymbol']) assert.equal(selection[key], 'BTC-USD');
  const owners = window.owners;
  assert.equal(owners.seenOwners.length, 1);
  const ownerId = owners.seenOwners[0]; ownerIds.add(ownerId);
  assert.equal(window.observedOwnerId, ownerId);
  assert.deepEqual(owners.disconnects, []);
  assert.deepEqual(owners.socketDisconnects, []);
  assert.equal(owners.requests.length, 2);
  assert.equal(owners.settings.length, 2);
  assert.equal(window.normalReadResponseWindowMs, 15000);
  for (const request of owners.requests) {
    assert(!allRequests.has(request.requestId), 'Request ID reused across fresh page windows'); allRequests.add(request.requestId);
    const sentAt = time(request.sentAt); assert(sentAt >= begin && sentAt <= end);
    const replies = owners.settings.filter(reply => reply.requestId === request.requestId); assert.equal(replies.length, 1);
    const reply = replies[0];
    assert(reply.success === true && reply.ownerId === ownerId && reply.profile === 'paper');
    assert(time(reply.observedAt) >= sentAt && time(reply.observedAt) <= Math.min(end, sentAt + 15000));
    for (const [key, value] of Object.entries(expectedConfiguration)) assert.equal(reply.configuration[key], value);
    assert.match(reply.configuration.fingerprint, /^[a-f0-9]{64}$/);
    configurations.add(JSON.stringify(canonicalize(reply.configuration)));
  }
  const states = owners.states.filter(state => state.scopeComplete && state.runtimeScopeStatus === 'complete');
  assert(states.length > 0 && states.every(state => state.ownerId === ownerId));
  for (const state of states) {
    assert(state.timestamp >= begin && time(state.observedAt) >= state.timestamp && time(state.observedAt) <= end);
    assert(scopeKeys.every(key => typeof state.scope[key] === 'string' && state.scope[key]));
  }
  assert.equal(window.frames.length, 2);
  const localJoins = [];
  for (const frame of window.frames) {
    assert(Number.isFinite(frame.timestamp) && frame.timestamp >= begin && frame.timestamp >= activatedAt);
    assert(time(frame.observedAt) >= frame.timestamp && time(frame.observedAt) <= end);
    assert(scopeKeys.every(key => typeof frame[key] === 'string' && frame[key]));
    assert.equal(frame.executionMode, 'paper'); assert.equal(frame.symbol, 'BTC-USD');
    assert(states.some(state => scopeKeys.every(key => state.scope[key] === frame[key])), 'Full supplied frame scope has no same-owner state join');
    const memory = frame.patternMemory, rendered = frame.rendered;
    assert.equal(memory.status, 'available'); assert.equal(memory.population, 'active_bank_all_scopes');
    assert.equal(memory.counterMeaning, 'cumulative_accepted_calls');
    assert.equal(memory.count, memory.totalObservations); assert.equal(memory.uniquePatterns, memory.total);
    assert.equal(memory.growthRate, null); assert.equal(memory.growthRateStatus, 'not_measured');
    const counts = ['total', 'totalObservations', 'totalOutcomes'].map(key => {
      assert(Number.isFinite(memory[key]) && memory[key] >= 0);
      assert.equal(rendered.memoryValues[key], memory[key].toLocaleString('en-US'));
      return { key, value: memory[key], displayed: rendered.memoryValues[key], matches: true };
    });
    assert.match(rendered.memoryText, /all symbols and timeframes/);
    assert.match(rendered.memoryText, /not unique trades or proof of disk persistence/);
    assert(rendered.memoryText.includes(new Date(frame.timestamp).toISOString()), 'Displayed snapshot time differs from received frame');
    const selected = frame.symbol === rendered.selectedSymbol;
    assert(selected); assert.equal(rendered.chartSymbol, frame.symbol); assert.equal(rendered.empireSymbol, frame.symbol);
    const pattern = frame.pattern;
    const historical = pattern?.confidenceMeaning === 'historical_outcome_score';
    let meaningMatches;
    if (pattern === null) {
      meaningMatches = rendered.currentPattern === null && rendered.confidenceLabel === null;
    } else {
      assert(Number.isFinite(pattern.confidence));
      assert.deepEqual(frame.allPatterns[0], pattern);
      meaningMatches = rendered.currentTimestamp === frame.timestamp
        && rendered.currentPattern?.confidence === pattern.confidence
        && rendered.currentPattern?.confidenceMeaning === pattern.confidenceMeaning
        && rendered.currentPattern?.directionAuthority === pattern.directionAuthority
        && rendered.confidenceLabel === (historical ? 'Historical outcome score' : 'Confidence')
        && rendered.confidenceValue === Math.round(pattern.confidence * 100) + '%'
        && rendered.evidenceMeaning === (historical ? 'Historical evidence; not a calibrated win probability.' : null)
        && rendered.directionAuthority === (pattern.directionAuthority === 'none' ? 'This evidence does not choose buy or sell.' : null);
    }
    assert(meaningMatches, 'Natural primary metadata does not match current DOM');
    const join = { timestamp: frame.timestamp, observedAt: frame.observedAt,
      ...Object.fromEntries(scopeKeys.map(key => [key, frame[key]])), selected, historical,
      patternPresent: pattern !== null, counts, meaningMatches };
    localJoins.push(join); joins.push(join); frames.push(frame);
  }
  assert.deepEqual(localJoins, window.displayJoins, 'Recomputed joins differ from captured joins');
  pageChecks.push({ window: window.name, startedAt: window.startedAt, finishedAt: window.finishedAt,
    htmlSha256: window.http.bodySha256, servedScriptCount: Object.keys(receipt.frontendExpected).length,
    ownerId, settingsReplies: owners.settings.length, sameOwnerScopeStates: states.length,
    frames: window.frames.length, selection });
}
assert.equal(ownerIds.size, 1); assert.equal(configurations.size, 1);
assert.equal(new Set(frames.map(frame => frame.timestamp)).size, frames.length);
assert(Math.min(...receipt.windows[1].frames.map(frame => frame.timestamp)) > time(receipt.windows[1].startedAt));
assert(Math.min(...receipt.windows[1].frames.map(frame => frame.timestamp)) > Math.max(...receipt.windows[0].frames.map(frame => frame.timestamp)));

const created = receipt.websocketLifecycle.filter(event => event.event === 'created');
assert.equal(new Set(created.map(event => event.id)).size, created.length);
const sockets = ['initial', 'page-refresh'].map(name => {
  const events = created.filter(event => event.window === name); assert.equal(events.length, 1);
  const event = events[0], window = receipt.windows.find(item => item.name === name), selection = receipt.selectionWindows.find(item => item.window === name);
  assert.equal(event.origin, 'wss://ogzprime.com'); assert.equal(event.pathname, '/ws');
  assert(time(event.at) >= time(window.startedAt) && time(event.at) < time(selection.observedAt));
  assert(time(event.at) < Math.min(...window.owners.requests.map(request => time(request.sentAt))));
  return event;
});
assert.notEqual(sockets[0].id, sockets[1].id);
assert(time(sockets[1].at) > time(receipt.windows[0].finishedAt));
const oldSocketClosureObserved = receipt.websocketLifecycle.some(event => event.id === sockets[0].id && event.event === 'closed');
assert.equal(oldSocketClosureObserved, false, 'This reconciliation is scoped to the retained missing-close observation');
const summary = {
  frames: joins.length,
  countJoins: joins.reduce((sum, join) => sum + join.counts.filter(count => count.matches).length, 0),
  selectedPatternJoins: joins.filter(join => join.selected && join.meaningMatches).length,
  historicalSelectedJoins: joins.filter(join => join.selected && join.historical && join.meaningMatches).length,
  detectorSelectedJoins: joins.filter(join => join.selected && join.patternPresent && !join.historical && join.meaningMatches).length,
  selectedEmptyJoins: joins.filter(join => join.selected && !join.patternPresent && join.meaningMatches).length,
  pageRefreshNewConnectionObserved: true,
  oldSocketClosureObserved: false
};
assert.equal(summary.historicalSelectedJoins, 4);
for (const [name, digest] of Object.entries(inputHashes)) assert.equal(fileHash(path.join(root, name)), digest, 'Evidence changed during analysis');
for (const [name, digest] of Object.entries({ ...sourceChecks, ...configChecks })) assert.equal(fileHash(path.join(root, name)), digest, 'Source/config changed during analysis');
const result = {
  schemaVersion: 1, verificationClass: 'retained_actual_browser_evidence', verifiedAt: new Date().toISOString(),
  sourceReceipt: relative(sourceReceiptPath), sourceReceiptSha256: EXPECTED_RECEIPT,
  originalHelperSha256: EXPECTED_HELPER, verifierSha256: fileHash(__filename),
  originalFailure: ORIGINAL_FAILURE, originalCompletedFieldPresent: Object.hasOwn(receipt, 'completed'),
  originalReceiptAndHelperUnchanged: true, verificationCompleted: true,
  requiredContractAccepted: true,
  acceptance: { contract: 'Fresh actual page and distinct new connection after reload, with pinned source/configuration/activation references and fresh selected natural counts/meaning matching DOM in both windows',
    evidenceSufficient: true, coordinatorDecision: 'pending separate coordinator acceptance',
    originalFailureClassification: 'helper close-callback observation gap; not evidence of a current-reporting failure',
    oldConnectionClosed: 'unverified; no close event recorded and no closure claim made' },
  pageRefreshNewConnectionObserved: true, oldSocketClosureObserved: false, summary,
  currentSourceAndConfigurationMatch: true, sourceChecks, configChecks, inputHashes,
  retainedRuntimeJoin: { sourceCommit: activation.sourceCommit, completedActivationAt: activation.completedAt,
    runtimeCapturedAt: runtime.capturedAt, botPid: bot.pid, observedRoleCount: runtime.processes.length,
    inventoryCountRecorded: runtime.sourceCount, inventorySha256Recorded: runtime.sourceManifestSha256,
    fullInventoryRevalidatedHere: false },
  pageChecks, socketCreationEvidence: sockets, displayJoins: joins,
  observedFigures: frames.map(frame => ({ timestamp: frame.timestamp, total: frame.patternMemory.total,
    totalObservations: frame.patternMemory.totalObservations, totalOutcomes: frame.patternMemory.totalOutcomes,
    historicalScore: frame.pattern?.confidence ?? null, confidenceMeaning: frame.pattern?.confidenceMeaning ?? null,
    directionAuthority: frame.pattern?.directionAuthority ?? null })),
  newBrowserRun: false, productionRuntimeOrStateMutation: false,
  limits: [
    'Old socket close callback and actual old connection termination were not observed. This does not diagnose why the callback was absent or establish absence/presence of a connection leak.',
    'This recomputes already-captured natural frame/DOM joins; it is not a second live browser run, replayed browser session or new trading probe.',
    'The original helper failed before its terminal summary/current-source/credential-preservation assertions. Current source/config hashes are checked here separately; credentials are not read or revalidated by this verifier.',
    'The retained runtime/activation files are joined by exact hashes and recorded identities. Full 679-source inventory, TCP attribution, state/positions/closed records and environment custody remain the coordinator runtime verifier scope.',
    'Observed settings replies identify one connected owner, not a complete-owner census. Pattern frames do not themselves carry a PID or relay ownerId.',
    'Four naturally observed historical-score frames prove current reporting and page refresh. Detector/empty/disconnect contrasts remain earlier isolated evidence, not additional live cases.',
    'Counts are active-bank retained records and cumulative accepted calls across scopes, not unique trades, calibrated probability, disk durability or profitability.'
  ]
};
process.stdout.write(JSON.stringify(result, null, 2) + '\n');
