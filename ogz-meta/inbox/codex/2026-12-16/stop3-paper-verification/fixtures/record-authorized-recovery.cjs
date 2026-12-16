'use strict';

// One-time operator runtime operation, under Trey's existing paper activation
// authorization. This is not an offline probe or a new production recovery path.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const packet = path.resolve(__dirname, '..');
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const read = filename => JSON.parse(fs.readFileSync(filename));
const before = read(path.join(packet, 'private/before.json'));
for (const [name, expected] of Object.entries(before.sourceFiles)) {
  assert.equal(hash(fs.readFileSync(name)), expected, 'Source changed: ' + name);
}
for (const [name, expected] of Object.entries(before.configuration)) {
  assert.equal(hash(fs.readFileSync(name)), expected, 'Configuration changed: ' + name);
}
const settings = read('config/settings.json');
const internals = read('config/internals.json');
assert.equal(internals.deployment.pm2.bot.launchProfile, 'paper');
assert.equal(settings.launchProfiles.paper.mode, 'paper');
assert.equal(settings.launchProfiles.paper.confirmLive, false);
const pm2Env = { ...internals.deployment.pm2.launchEnvironment,
  PM2_HOME: internals.services.supervisor.pm2Home };
const processes = JSON.parse(execFileSync('pm2', ['jlist'], { env: pm2Env }));
const bot = processes.find(item => item.name === 'ogz-prime-v2');
assert.equal(bot.pm2_env.status, 'stopped');
assert.equal(bot.pid, 0);
const stateBytes = fs.readFileSync('data/state-paper.json');
const state = JSON.parse(stateBytes);
const backup = read(path.join(packet, 'private/pre-stop/data/state-paper.json'));
for (const key of ['activeTrades', 'brokerOrders', 'symbolEntryHalts', 'closedTrades',
  'balance', 'totalBalance', 'pauseReason', 'pauseSource']) {
  assert.deepEqual(state[key], backup[key], 'Protected state changed: ' + key);
}
const observation = read(path.join(packet, 'paper-account-observation.json'));
assert.ok(Date.now() - Date.parse(observation.observedAt) < 120000, 'Refresh broker observation');
assert.equal(observation.stateUnchangedDuringRead, true);
assert.equal(observation.localPaperStateSha256, hash(stateBytes));
assert.equal(observation.accountStatus, 'ACTIVE');
assert.equal(observation.priorAccountMatches, true);
assert.equal(observation.everySavedTradeAccountMatches, true);
assert.equal(observation.allSavedTradesAreSimulatedPaperStocks, true);
assert.equal(observation.nativeBrokerPositions, 0);
assert.equal(observation.nativeBrokerOpenOrders, 0);
assert.equal(observation.localSimulatedPositions, state.activeTrades.length);
assert.ok(state.activeTrades.length > 0);
assert.ok(state.activeTrades.every(([, trade]) => !trade.pendingExitIntent));
assert.equal(Object.values(state.brokerOrders).filter(order => !order.settled).length, 0);
const TransitionStore = require(path.join(process.cwd(), 'core/session-router/TransitionStore'));
const store = new TransitionStore({ dir: internals.sessionRouter.transitionStoreDir,
  staleLockMs: internals.sessionRouter.transitionStoreStaleLockMs });
const status = store.readStatus();
assert.equal(status.state, 'RECOVERY_REQUIRED');
assert.equal(status.epoch, before.transition.epoch);
assert.equal(status.lastEventSeq, before.transition.lastEventSeq);
assert.equal(status.lock, null);
assert.equal(fs.existsSync(store.lockPath), false);
const events = store.readEvents();
assert.ok(events.every(event => !event.corrupt));
const activated = events.filter(event => event.event === 'SESSION_TARGET_ACTIVATED').at(-1);
assert.equal(activated.activeSession, 'stocks');
assert.equal(hash(activated.runtimeScope.accountId), observation.accountIdentitySha256);
const latestIntents = new Map();
for (const intent of store.readBrokerIntents()) {
  assert.ok(!intent.corrupt && intent.intentId);
  latestIntents.set(intent.intentId, intent);
}
assert.ok([...latestIntents.values()].every(intent => intent.status === 'COMMITTED'));
const eventBytes = fs.readFileSync(store.eventsPath);
const intentBytes = fs.readFileSync(store.brokerIntentsPath);
const recoveryEvidence = { observedAt: observation.observedAt,
  accountIdentitySha256: observation.accountIdentitySha256,
  nativeBrokerPositions: observation.nativeBrokerPositions,
  nativeBrokerOpenOrders: observation.nativeBrokerOpenOrders,
  retainedSimulatedPositions: state.activeTrades.length,
  paperStateSha256: hash(stateBytes), priorFailureEpoch: status.epoch,
  priorFailureEvent: status.lastEventSeq, priorActivationEvent: activated.seq,
  latestIntentCount: latestIntents.size, unresolvedIntents: 0,
  snapshotReceipt: path.relative(process.cwd(), path.join(packet, 'paper-account-observation.json')),
  freshStartupReconciliationStillRequired: true };
store.recordTransitionEvent('SESSION_BROKER_RECONCILED', {
  transitionId: 'operator-paper-recovery-' + new Date().toISOString(),
  from: 'operator_recovery', to: 'startup', activeSession: null,
  reason: 'Prior startup ownership failure reconciled; saved simulated holdings retained; normal startup must validate and restore their owner',
  recoveryEvidence,
});
const after = store.readStatus();
assert.equal(after.state, 'BROKER_RECONCILED');
assert.equal(after.freezeNewEntries, true);
assert.equal(after.activeSession, null);
assert.equal(after.lock, null);
assert.ok(fs.readFileSync(store.eventsPath).subarray(0, eventBytes.length).equals(eventBytes));
assert.ok(fs.readFileSync(store.brokerIntentsPath).equals(intentBytes));
assert.ok(fs.readFileSync('data/state-paper.json').equals(stateBytes));
const receipt = { recordedAt: new Date().toISOString(), recoveryEvidence,
  state: after.state, epoch: after.epoch, eventSequence: after.lastEventSeq,
  entriesStillFrozen: after.freezeNewEntries, activeSession: after.activeSession,
  priorEventsPreserved: true, intentsPreserved: true, paperStateUnchanged: true,
  limit: 'Operator reconciliation assertion only; real startup must independently recheck scope and readiness.' };
fs.writeFileSync(path.join(packet, 'operator-recovery.json'), JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify(receipt, null, 2));
