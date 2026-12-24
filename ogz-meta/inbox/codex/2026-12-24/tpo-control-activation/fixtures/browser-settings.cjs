'use strict';
// Read actual public settings and rendered fields. No Save, injected frame or source replacement.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const dotenv = require('dotenv');
const { chromium } = require('/home/linuxuser/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const packet = path.resolve(__dirname, '..');
const label = process.argv[2];
assert.ok(['before', 'after'].includes(label));
const receiptPath = path.join(packet, `browser-${label}.json`);
assert.ok(!fs.existsSync(receiptPath), 'Preserve each captured attempt');
fs.mkdirSync(path.join(packet, 'private'), { recursive: true, mode: 0o700 });
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
// Match the ConfigLoader receipt's sorted JSON identity, distinct from file-byte hashes.
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  return value;
}
const prefix = 'strategies.OGZTPO.';
const retired = ['voteWeight', 'confluenceBonusStrength', 'modes.conservative.voteMultiplier',
  'modes.standard.voteMultiplier', 'modes.aggressive.voteMultiplier'].map(key => prefix + key);
async function main() {
  const receipt = { startedAt: new Date().toISOString(), label, pageErrors: [],
    settingSaves: 0, injectedFrames: false, sourceReplacement: false };
  const hashes = Object.fromEntries(['config/settings.json', 'config/internals.json', '.env']
    .map(name => [name, hash(fs.readFileSync(name))]));
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1600, height: 1100 } });
  const page = await context.newPage();
  const served = [];
  try {
    receipt.browserVersion = browser.version();
    page.on('pageerror', error => receipt.pageErrors.push(error.message));
    page.on('response', response => {
      if (new URL(response.url()).pathname === '/js/panels/configuration-settings.js') {
        served.push(response.body().then(body => { receipt.servedSettingsJsSha256 = hash(body); }));
      }
    });
    const response = await page.goto('https://ogzprime.com/control-panel.html', { waitUntil: 'domcontentloaded' });
    receipt.httpStatus = response.status();
    receipt.cacheControl = response.headers()['cache-control'];
    await page.locator('#cpSignIn').waitFor({ state: 'visible' });
    await page.locator('#cpToken').fill(dotenv.parse(fs.readFileSync('.env')).WEBSOCKET_AUTH_TOKEN);
    await page.locator('#cpSubmit').click();
    await page.waitForFunction(() => document.querySelector('select[aria-label="Settings bot owner"]')?.options.length > 1);
    await page.evaluate(() => {
      window.__tpoSettingsReads = [];
      window.OGZ.get('Socket').registerHandler('settings_result', frame => {
        if (frame.success === true && frame.fields) window.__tpoSettingsReads.push(frame);
      });
    });
    const refresh = page.getByRole('button', { name: 'Refresh connected bots', exact: true });
    await refresh.click({ timeout: 25000 });
    await page.waitForFunction(() => window.__tpoSettingsReads.length > 0);
    const frames = await page.evaluate(() => window.__tpoSettingsReads);
    assert.equal(frames.length, 1, 'One active bot owner expected');
    const frame = frames[0];
    fs.writeFileSync(path.join(packet, 'private', `settings-${label}.json`), JSON.stringify(frame, null, 2) + '\n', { mode: 0o600 });
    await page.locator('select[aria-label="Settings bot owner"]').selectOption(frame.ownerId);
    await page.locator('button[data-section="Strategy"][data-group="OGZTPO"]').click();
    const dom = await page.locator('#configurationSettings input[data-path], #configurationSettings select[data-path], #configurationSettings button[data-path]').evaluateAll(elements =>
      elements.map(element => ({ path: element.dataset.path,
        value: element.getAttribute('role') === 'switch' ? element.getAttribute('aria-checked') : element.value,
        disabled: element.disabled })));
    const fields = Object.fromEntries(Object.entries(frame.fields).filter(([key]) => key.startsWith(prefix)));
    const actual = dom.filter(field => field.path.startsWith(prefix));
    assert.deepEqual(actual.map(f => f.path).sort(), Object.keys(fields).sort());
    for (const field of actual) {
      assert.equal(field.value, String(fields[field.path].value), field.path);
      assert.equal(field.disabled, false, field.path);
    }
    const expectedCount = label === 'before' ? 35 : 30;
    assert.equal(actual.length, expectedCount);
    for (const key of retired) assert.equal(Object.hasOwn(fields, key), label === 'before', key);
    assert.equal(fields[prefix + 'strengthConfidenceMultiplier'].value, 10);
    if (label === 'after') {
      const before = JSON.parse(fs.readFileSync(path.join(packet, 'browser-before.json')));
      for (const [key, field] of Object.entries(fields)) assert.deepEqual(field, before.fields[key], key);
      assert.equal(frame.configuration.settingsHash, hash(JSON.stringify(canonical(JSON.parse(fs.readFileSync('config/settings.json'))))));
    }
    const card = page.locator('#configurationSettings .settings-card');
    assert.equal(await card.count(), 1);
    await card.screenshot({ path: path.join(packet, `settings-${label}.png`) });
    await Promise.all(served);
    assert.equal(receipt.servedSettingsJsSha256, hash(fs.readFileSync('public/js/panels/configuration-settings.js')));
    assert.equal(receipt.httpStatus, 200);
    assert.match(receipt.cacheControl, /no-store/);
    assert.deepEqual(receipt.pageErrors, []);
    for (const [name, value] of Object.entries(hashes)) assert.equal(hash(fs.readFileSync(name)), value, name);
    Object.assign(receipt, { configuration: frame.configuration, profile: frame.profile,
      ownerIdSha256: hash(frame.ownerId), frameSha256: hash(JSON.stringify(frame)), fields,
      renderedFields: actual, fieldCount: actual.length, retiredFields: retired,
      screenshotSha256: hash(fs.readFileSync(path.join(packet, `settings-${label}.png`))),
      noFileOrSettingsMutation: true, connected: await page.evaluate(() => window.OGZ.get('Socket').isConnected()),
      completed: true, limits: 'Actual public settings view and values; no live parameter Save, oscillator trade or profitability claim. Real Save/decision effects are separately exercised in isolation.' });
  } catch (error) { receipt.failure = error.message; process.exitCode = 1; }
  finally {
    receipt.finishedAt = new Date().toISOString();
    fs.writeFileSync(receiptPath, JSON.stringify(receipt, null, 2) + '\n');
    await context.close(); await browser.close();
    console.log(JSON.stringify({ label, completed: receipt.completed === true, count: receipt.fieldCount,
      failure: receipt.failure, pageErrors: receipt.pageErrors, screenshot: `settings-${label}.png` }));
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
