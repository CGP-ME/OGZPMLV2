'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'), assert = require('assert/strict');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const pin = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-pin.json')));
const bundle = fs.readFileSync(path.join(__dirname, 'source.json'));
assert.equal(sha(bundle), pin.sourceBundleSha256);
const files = JSON.parse(zlib.gunzipSync(Buffer.from(JSON.parse(bundle).gzipBase64, 'base64')));
const variant = process.argv[2];
assert.ok(['base', 'candidate'].includes(variant));
for (const [relative, text] of Object.entries(files)) {
  assert.equal(sha(text), pin.baseHashes[relative], relative);
  fs.mkdirSync(path.dirname(path.join(root, relative)), {recursive: true});
  fs.writeFileSync(path.join(root, relative), text);
}
if (variant === 'candidate') {
  for (const [relative, hash] of Object.entries(pin.authorFixtures)) assert.equal(sha(fs.readFileSync(path.join(root, relative))), hash, relative);
  require(path.join(root, 'ogz-meta/inbox/codex/2026-12-24/stop3-customer-browser/fixtures/apply-sizing-candidate.cjs'));
  for (const [relative, hash] of Object.entries(pin.candidateHashes)) assert.equal(sha(fs.readFileSync(path.join(root, relative))), hash, relative);
}
const configurationChanges = {
  'trai.enabled': false,
  'launchProfiles.paper.sessionRouter.mode': 'static',
  'launchProfiles.paper.sessionRouter.staticSession': 'stocks',
  'services.dashboard.enabled': false,
  'services.notifications.enabled': false,
};
const settings = JSON.parse(files['config/settings.json']);
for (const [key, value] of Object.entries(configurationChanges)) {
  const parts = key.split('.'); let owner = settings;
  for (const part of parts.slice(0, -1)) owner = owner[part];
  owner[parts.at(-1)] = value;
}
fs.writeFileSync(path.join(root, 'config/settings.json'), JSON.stringify(settings));
const settingsHash = sha(fs.readFileSync(path.join(root, 'config/settings.json')));
const credentials = ['ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET', 'WEBSOCKET_AUTH_TOKEN'];
for (const key of credentials) process.env[key] = '__PLACEHOLDER_ENTRY_SIZING_REVIEW_ONLY__';
fs.writeFileSync(path.join(root, '.env'), credentials.map(key => key + '=__PLACEHOLDER_ENTRY_SIZING_REVIEW_ONLY__').join('\n') + '\n');
const C = require(path.join(root, 'foundation/ConfigLoader'));
C.load({force: true, silent: true, loadDotenv: false});
function imports() {
  return Object.keys(require.cache).filter(file => file.startsWith(root + '/') && !file.includes('/node_modules/') && !file.startsWith(__dirname + '/') && !file.includes('/stop3-customer-browser/fixtures/')).map(file => {
    const relative = path.relative(root, file), hash = sha(fs.readFileSync(file));
    const expected = variant === 'candidate' && pin.candidateHashes[relative] || pin.baseHashes[relative];
    return {path: relative, sha256: hash, expected, matchesPin: hash === expected};
  });
}
async function emit(result) {
  const loaded = imports();
  assert.ok(loaded.every(file => file.matchesPin), JSON.stringify(loaded.filter(file => !file.matchesPin)));
  const encoded = zlib.gzipSync(Buffer.from(JSON.stringify({variant, result, imports: loaded, configurationChanges, settingsHash,
    sourceHashes: Object.fromEntries(Object.keys(pin.candidateHashes).map(file => [file, sha(fs.readFileSync(path.join(root, file)))]))}))).toString('base64');
  for (let n = 0; n < encoded.length; n += 8000) await new Promise((resolve, reject) => process.stdout.write('RESULTGZIP_PART ' + encoded.slice(n, n + 8000) + '\n', error => error ? reject(error) : resolve()));
}
module.exports = {root, fs, path, assert, sha, pin, variant, C, emit, imports};
