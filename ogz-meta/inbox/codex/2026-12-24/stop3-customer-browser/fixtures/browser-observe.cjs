'use strict';
// Authorized browser observation and optional unchanged-value Save.
// No trading module imports; the Save keeps the canonical numeric value.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { chromium } = require('/home/linuxuser/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const dotenv = require('dotenv');
const packet = path.resolve(__dirname, '..');
const verifySave = process.argv.includes('--verify-save');
const afterDelivery = process.argv.includes('--after');
const tag = (verifySave ? 'save' : 'first') + (afterDelivery ? '-after' : '');
const privateDir = path.join(packet, 'private');
fs.mkdirSync(privateDir, { recursive: true, mode: 0o700 });
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const before = Object.fromEntries(['config/settings.json', 'config/internals.json'].map(p => [p, sha(fs.readFileSync(p))]));
const wanted = [
  'positionSizing.maxTotalExposure', 'entryLogic.sizing.absoluteCapPercent',
  ...['minMultiplier', 'maxMultiplier', 'baseMultiplier', 'confidencePivot', 'multiplierSlope'].map(x => 'positionSizing.confidenceSizing.' + x),
  'strategies.EMASMACrossover.fastPeriod', 'strategies.EMASMACrossover.slowPeriod',
  ...['enabled', 'minimumSamples', 'minimumSimilarity', 'sameDirectionOnly', 'sameStrategyOnly',
    'tiers.1.minimumSuccessRate', 'tiers.1.multiplier', 'tiers.2.minimumSuccessRate', 'tiers.2.multiplier',
    'tiers.3.minimumSuccessRate', 'tiers.3.multiplier'].map(x => 'positionSizing.learningSizing.' + x)
];
async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
  const receipt = { startedAt: new Date().toISOString(), browserVersion: browser.version(), before,
    http: [], pageErrors: [], consoleErrors: [], websocketCounts: {}, controls: [], sourceResponses: [], saveRequests: [] };
  const raw = [];
  function observe(page, label) {
    page.on('pageerror', err => receipt.pageErrors.push({ page: label, message: err.message }));
    page.on('console', msg => { if (msg.type() === 'error') receipt.consoleErrors.push({ page: label, text: msg.text() }); });
    page.on('response', async response => {
      const u = new URL(response.url());
      if (u.origin !== 'https://ogzprime.com') return;
      if (response.status() >= 400) receipt.http.push({ page: label, path: u.pathname, status: response.status() });
      if (/\.(js|css)$/.test(u.pathname)) {
        try {
          const bytes = await response.body();
          const local = path.join(process.cwd(), 'public', u.pathname);
          receipt.sourceResponses.push({ page: label, path: u.pathname, status: response.status(),
            deliveredSha256: sha(bytes), localSha256: fs.existsSync(local) ? sha(fs.readFileSync(local)) : null });
        } catch (err) { receipt.sourceResponses.push({ page: label, path: u.pathname, error: err.message }); }
      }
    });
    page.on('websocket', ws => {
      ws.on('framesent', frame => {
        let data;
        try { data = JSON.parse(String(frame.payload)); } catch { return; }
        if (data.type === 'save_settings') receipt.saveRequests.push({ sentAt: new Date().toISOString(), ...data });
      });
      ws.on('framereceived', frame => {
        let data;
        try { data = JSON.parse(String(frame.payload)); } catch { return; }
        const key = label + ':' + data.type;
        receipt.websocketCounts[key] = (receipt.websocketCounts[key] || 0) + 1;
        if (['settings_result', 'price', 'state_update', 'signal_analysis', 'bot_thinking'].includes(data.type)) {
          if (data.type === 'settings_result' || (receipt.websocketCounts[key] <= 6)) raw.push({ page: label, receivedAt: new Date().toISOString(), data });
        }
      });
    });
  }
  try {
    const page = await context.newPage();
    observe(page, 'controls');
    const response = await page.goto('https://ogzprime.com/control-panel.html', { waitUntil: 'domcontentloaded' });
    receipt.controlPage = { status: response.status(), cacheControl: response.headers()['cache-control'] };
    await page.locator('#cpSignIn').waitFor({ state: 'visible' });
    const credential = dotenv.parse(fs.readFileSync('.env')).WEBSOCKET_AUTH_TOKEN;
    if (!credential) throw new Error('Configured dashboard credential is unavailable');
    await page.locator('#cpToken').fill(credential);
    await page.locator('#cpSubmit').click();
    await page.waitForFunction(() => document.querySelector('select[aria-label="Settings bot owner"]')?.options.length > 1);
    const ownerSelect = page.getByLabel('Settings bot owner');
    const options = await ownerSelect.locator('option').evaluateAll(nodes => nodes.map(n => ({ value: n.value, text: n.textContent })));
    receipt.ownerCount = options.filter(x => x.value).length;
    if (receipt.ownerCount !== 1) throw new Error('Expected one bot owner; observed ' + receipt.ownerCount);
    await ownerSelect.selectOption(options.find(x => x.value).value);
    receipt.configuration = JSON.parse(await page.locator('.settings-identity').textContent());
    if (verifySave) {
      const key = 'strategies.EMASMACrossover.fastPeriod';
      await page.getByLabel('Search settings', { exact: true }).fill(key);
      const input = page.locator('input[data-path="' + key + '"]');
      const original = await input.inputValue();
      if (!/^\d+$/.test(original)) throw new Error('Expected the current whole-number EMA period');
      await input.fill('not-a-number');
      await page.getByRole('button', { name: 'Save edited settings', exact: true }).click();
      receipt.invalidDraft = { message: await page.locator('.settings-status').innerText(), requestsSent: receipt.saveRequests.length };
      if (!receipt.invalidDraft.message.startsWith('Invalid value') || receipt.invalidDraft.requestsSent !== 0) throw new Error('Invalid browser draft was not rejected before transport');
      await input.fill(original + '.0');
      await page.getByRole('button', { name: 'Review changes', exact: true }).click();
      receipt.reviewText = await page.locator('.settings-review').innerText();
      await page.getByRole('button', { name: 'Save edited settings', exact: true }).click();
      await page.waitForFunction(() => document.querySelector('.settings-status')?.textContent.startsWith('Bot confirmed settings saved and applied'));
      receipt.saveMessage = await page.locator('.settings-status').innerText();
      receipt.afterSaveConfiguration = JSON.parse(await page.locator('.settings-identity').textContent());
      receipt.afterSaveValue = await page.locator('input[data-path="' + key + '"]').inputValue();
      receipt.afterSaveDisabled = await page.getByRole('button', { name: 'Save edited settings', exact: true }).isDisabled();
      receipt.saveReply = raw.find(x => x.data.requestId === receipt.saveRequests[0]?.requestId)?.data;
      if (receipt.saveRequests.length !== 1 || receipt.saveReply?.changed !== false || receipt.afterSaveValue !== original) throw new Error('Unchanged-value browser Save did not produce the expected correlated receipt');
      await page.screenshot({ path: path.join(privateDir, 'save-confirmed.png'), fullPage: true });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => document.querySelector('select[aria-label="Settings bot owner"]')?.options.length > 1);
      await page.getByLabel('Settings bot owner').selectOption(receipt.saveRequests[0].ownerId);
      receipt.reloadConfiguration = JSON.parse(await page.locator('.settings-identity').textContent());
      await page.getByLabel('Search settings', { exact: true }).fill(key);
      receipt.reloadValue = await page.locator('input[data-path="' + key + '"]').inputValue();
      if (receipt.reloadValue !== original || JSON.stringify(receipt.reloadConfiguration) !== JSON.stringify(receipt.configuration)) throw new Error('Browser reload did not retain the unchanged configuration');
      if (afterDelivery) {
        receipt.effectFilters = [];
        for (const bucket of ['next', 'new']) {
          await page.locator('.settings-effect-filter[data-bucket="' + bucket + '"]').click();
          const row = page.locator('.settings-field[data-path="' + key + '"]');
          const visible = await row.isVisible();
          const label = visible ? await row.locator('.settings-effect').innerText() : null;
          receipt.effectFilters.push({ bucket, visible, label });
          if (!visible || label?.toLowerCase() !== 'next evaluation / new trades') throw new Error('Mixed timing did not appear truthfully in both filters');
        }
        await page.locator('.settings-effect-filter[data-bucket="all"]').click();
        await page.screenshot({ path: path.join(privateDir, 'controls-timing-after.png'), fullPage: true });
      }
      receipt.completed = true;
      return;
    }
    for (const key of wanted) {
      await page.getByLabel('Search settings', { exact: true }).fill(key);
      const found = await page.locator('.settings-field[data-path="' + key + '"]').count();
      if (!found) { receipt.controls.push({ path: key, present: false }); continue; }
      receipt.controls.push(await page.locator('.settings-field[data-path="' + key + '"]').evaluate(el => {
        const control = el.querySelector('input[data-path],select[data-path],button[data-path],textarea[data-path]');
        return { path: el.dataset.path, present: true, value: control?.getAttribute('role') === 'switch' ? control.getAttribute('aria-checked') : control?.value,
          disabled: control?.disabled, label: el.querySelector('label')?.textContent, effect: el.querySelector('.settings-effect')?.textContent,
          detail: el.querySelector('.settings-field-details')?.textContent, text: el.innerText };
      }));
    }
    await page.getByLabel('Search settings', { exact: true }).fill('positionSizing.learningSizing');
    await page.screenshot({ path: path.join(privateDir, afterDelivery ? 'controls-after.png' : 'controls-before.png'), fullPage: true });
    fs.writeFileSync(path.join(privateDir, 'controls-text.txt'), await page.locator('body').innerText(), { mode: 0o600 });
    const dashboard = await context.newPage();
    observe(dashboard, 'dashboard');
    const dashResponse = await dashboard.goto('https://ogzprime.com/unified-dashboard-v2.html', { waitUntil: 'domcontentloaded' });
    receipt.dashboardPage = { status: dashResponse.status(), cacheControl: dashResponse.headers()['cache-control'] };
    await dashboard.waitForTimeout(65000);
    if (afterDelivery) {
      for (const detail of await dashboard.locator('#sizePreview details').all()) {
        if (!(await detail.evaluate(el => el.open))) await detail.locator('summary').click();
      }
      receipt.sizingRows = await dashboard.locator('#sizePreview .sp-position').evaluateAll(rows => rows.map(row => ({
        tradeId: row.dataset.tradeId,
        identity: row.querySelector('strong')?.textContent,
        cells: Object.fromEntries([...row.querySelectorAll('.sp-cell')].map(cell => [cell.querySelector('.sp-cell-k').textContent, cell.querySelector('.sp-cell-v').textContent])),
        detailVisible: row.querySelector('details')?.open,
        text: row.innerText
      })));
    }
    receipt.dashboardText = await dashboard.locator('body').innerText();
    receipt.sizingText = await dashboard.locator('#sizePreview').innerText();
    await dashboard.screenshot({ path: path.join(privateDir, afterDelivery ? 'dashboard-after.png' : 'dashboard-before.png'), fullPage: true });
    if (afterDelivery) await dashboard.locator('#sizePreview').screenshot({ path: path.join(privateDir, 'sizing-after.png') });
    receipt.completed = true;
  } catch (error) {
    receipt.failure = { name: error.name, message: error.message };
    process.exitCode = 1;
  } finally {
    receipt.after = Object.fromEntries(Object.keys(before).map(p => [p, sha(fs.readFileSync(p))]));
    receipt.finishedAt = new Date().toISOString();
    fs.writeFileSync(path.join(privateDir, 'browser-' + tag + '.json'), JSON.stringify(receipt, null, 2) + '\n', { mode: 0o600 });
    fs.writeFileSync(path.join(privateDir, 'browser-frames-' + tag + '.json'), JSON.stringify(raw, null, 2) + '\n', { mode: 0o600 });
    await context.close();
    await browser.close();
    console.log(JSON.stringify({ completed: receipt.completed === true, failure: receipt.failure,
      controls: receipt.controls.length, pageErrors: receipt.pageErrors, http: receipt.http,
      configUnchanged: JSON.stringify(before) === JSON.stringify(receipt.after), privateReceipt: path.join(privateDir, 'browser-' + tag + '.json') }));
  }
}
main().catch(error => { console.error(error.name + ': ' + error.message); process.exitCode = 1; });
