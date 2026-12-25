'use strict';

const root = process.cwd();
require(`${root}/test/helpers/require-isolation.cjs`)();
const fs = require('fs');
const crypto = require('crypto');
const assert = require('assert/strict');
Object.assign(process.env, {
  PROFILE: 'paper', WEBSOCKET_AUTH_TOKEN: 'synthetic-fixture',
  ALPACA_API_KEY: 'synthetic-fixture', ALPACA_API_SECRET: 'synthetic-fixture',
  KRAKEN_API_KEY: 'synthetic-fixture', KRAKEN_API_SECRET: 'synthetic-fixture',
});
const ConfigLoader = require(`${root}/foundation/ConfigLoader`);
ConfigLoader.load({ silent: true, loadDotenv: false });
const OgzTpoIntegration = require(`${root}/core/OgzTpoIntegration`);
const sha = path => crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex');
const sourceManifest = ['foundation/ConfigLoader.js', 'core/OgzTpoIntegration.js',
  'config/settings.json', 'config/internals.json'].map(path => ({ path, sha256: sha(path) }));
const retired = ['strategies.OGZTPO.voteWeight', 'strategies.OGZTPO.confluenceBonusStrength',
  ...['conservative', 'standard', 'aggressive'].map(mode => `strategies.OGZTPO.modes.${mode}.voteMultiplier`)];
const tpoFields = () => Object.fromEntries(Object.entries(ConfigLoader.getSettingsView().fields)
  .filter(([path]) => path.startsWith('strategies.OGZTPO.')));
const initialFields = tpoFields();
assert.equal(Object.keys(initialFields).length, 30);
const integration = new OgzTpoIntegration(() => ConfigLoader.get('strategies.OGZTPO'));
assert.equal(typeof integration.getVotes, 'undefined');
assert.equal(Object.hasOwn(OgzTpoIntegration.prototype, 'getVotes'), false);
assert.equal(Object.hasOwn(integration.getConfigSummary(), 'voteWeight'), false);
const initialNormalizedConfig = structuredClone(integration.config);
const rejected = [];
for (const [index, path] of retired.entries()) {
  assert.equal(Object.hasOwn(initialFields, path), false, path);
  assert.equal(ConfigLoader.get(path), undefined, path);
  const localPath = path.replace('strategies.OGZTPO.', '').split('.');
  assert.equal(localPath.reduce((value, key) => value?.[key], integration.config), undefined, path);
  const before = ConfigLoader.getReceipt();
  const diskBefore = sha('config/settings.json');
  const result = ConfigLoader.saveSettings({ requestId: `tpo-removal-after-retired-${index}`,
    expectedRevision: before.settings, expectedSettingsHash: before.settingsHash,
    changes: { [path]: 0.5 } });
  assert.deepEqual(result, { success: false, saved: false, applied: false,
    reason: 'setting_not_hot_editable', path });
  assert.equal(sha('config/settings.json'), diskBefore);
  assert.deepEqual(ConfigLoader.getReceipt(), before);
  assert.deepEqual(tpoFields(), initialFields);
  rejected.push({ path, result, before, after: ConfigLoader.getReceipt(),
    diskBefore, diskAfter: sha('config/settings.json') });
}
const saves = [];
function save(path, value, suffix) {
  const before = ConfigLoader.getReceipt();
  const result = ConfigLoader.saveSettings({ requestId: `tpo-removal-after-${suffix}`,
    expectedRevision: before.settings, expectedSettingsHash: before.settingsHash,
    changes: { [path]: value } });
  assert.equal(result.success, true, `${path}: ${result.reason}`);
  assert.equal(result.saved, true);
  assert.equal(result.applied, true);
  assert.equal(ConfigLoader.get(path), value);
  integration.getConfigSummary();
  const consumed = path.replace('strategies.OGZTPO.', '').split('.')
    .reduce((value, key) => value[key], integration.config);
  assert.equal(consumed, value);
  saves.push({ path, value, result: { success: result.success, saved: result.saved,
    applied: result.applied, changed: result.changed }, consumed,
    descriptor: result.fields[path], before, after: ConfigLoader.getReceipt() });
}
const active = 'strategies.OGZTPO.strengthConfidenceMultiplier';
const originalStrength = ConfigLoader.get(active);
save(active, 1, 'active-strength-change');
save(active, originalStrength, 'active-strength-restore');
ConfigLoader._resetForTest();
ConfigLoader.load({ silent: true, loadDotenv: false });
const reloadedFields = tpoFields();
assert.deepEqual(reloadedFields, initialFields);
integration.getConfigSummary();
assert.deepEqual(integration.config, initialNormalizedConfig);
console.log('TPO_SETTINGS_RECEIPT=' + JSON.stringify({ sourceManifest, retired,
  initialFields, initialNormalizedConfig, orphanMethodAbsent: typeof integration.getVotes === 'undefined',
  rejected, saves, reloadedFields,
  limits: ['Real settings owner rejection, Save, consumer refresh and reload run only inside disposable isolation.',
    'No production settings file, public endpoint, browser or running bot was changed by this fixture.',
    'Thirty retained descriptors are compared with the frozen baseline after decoding this receipt.'],
}));
