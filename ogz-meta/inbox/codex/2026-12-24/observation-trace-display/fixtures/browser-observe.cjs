'use strict';
// Actual served page, natural frames only. No trading imports or source overrides.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const dotenv = require('dotenv');
const { chromium } = require('/home/linuxuser/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const packet = path.resolve(__dirname, '..');
const phase = process.argv.includes('--after') ? 'after' : 'before';
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
async function main() {
  fs.mkdirSync(path.join(packet, 'private'), { recursive: true, mode: 0o700 });
  const receipt = { phase, startedAt: new Date().toISOString(), pageErrors: [],
    sourceOverride: false, fabricatedFrames: false, settingsChanged: false };
  const unchanged = Object.fromEntries(['config/settings.json', 'config/internals.json', '.env']
    .map(name => [name, hash(fs.readFileSync(name))]));
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
  const page = await context.newPage();
  const served = [];
  try {
    receipt.browserVersion = browser.version();
    page.on('pageerror', error => receipt.pageErrors.push(error.message));
    page.on('response', response => {
      if (new URL(response.url()).pathname === '/js/panels/live-report.js') {
        served.push(response.body().then(body => { receipt.servedPanelSha256 = hash(body); }));
      }
    });
    await page.goto('https://ogzprime.com/control-panel.html', { waitUntil: 'domcontentloaded' });
    await page.locator('#cpSignIn').waitFor({ state: 'visible' });
    await page.locator('#cpToken').fill(dotenv.parse(fs.readFileSync('.env')).WEBSOCKET_AUTH_TOKEN);
    await page.locator('#cpSubmit').click();
    await page.waitForFunction(() => document.querySelector('select[aria-label="Settings bot owner"]')?.options.length > 1);
    const response = await page.goto('https://ogzprime.com/unified-dashboard-v2.html', { waitUntil: 'domcontentloaded' });
    receipt.pageStatus = response.status();
    receipt.cacheControl = response.headers()['cache-control'];
    await page.waitForFunction(() => window.OGZ?.get('LiveReport')?._compute().mounted);
    await page.evaluate(() => {
      window.__observationTraceRows = [];
      window.OGZ.get('Socket').registerHandler('trace_event', frame => {
        if (frame.event !== 'CANDLE_OBSERVATION_ONLY') return;
        window.__observationTraceRows.push({ observedAt: new Date().toISOString(), frame,
          connected: window.OGZ.get('Socket').isConnected(),
          summary: document.querySelector('#liveReport [data-k="trace"]')?.textContent,
          meta: document.querySelector('#liveReport [data-k="traceMeta"]')?.textContent });
      });
    });
    await page.waitForFunction(() => window.__observationTraceRows.length >= 2, null, { timeout: 90000 });
    const rows = await page.evaluate(() => window.__observationTraceRows);
    fs.writeFileSync(path.join(packet, 'private', phase + '-frames.json'), JSON.stringify(rows, null, 2) + '\n', { mode: 0o600 });
    receipt.observations = rows.map(row => ({ observedAt: row.observedAt, connected: row.connected,
      event: row.frame.event, symbol: row.frame.symbol || row.frame.fields?.symbol,
      timeframe: row.frame.timeframe || row.frame.fields?.timeframe,
      reason: row.frame.fields?.reason, summary: row.summary,
      actionRequired: /action required/i.test(row.meta), rawFrameSha256: hash(JSON.stringify(row.frame)) }));
    await Promise.all(served);
    assert.equal(receipt.servedPanelSha256, hash(fs.readFileSync('public/js/panels/live-report.js')));
    assert.equal(receipt.pageStatus, 200);
    assert.match(receipt.cacheControl, /no-store/);
    assert.deepEqual(receipt.pageErrors, []);
    for (const row of receipt.observations) {
      assert.ok(row.connected);
      assert.equal(row.reason, 'configured_for_observation_not_entry');
      if (phase === 'before') {
        assert.match(row.summary, /UNMAPPED_TRACE_EVENT/);
        assert.ok(row.actionRequired);
      } else {
        assert.doesNotMatch(row.summary, /UNMAPPED_TRACE_EVENT|action required/);
        assert.match(row.summary, /Candle received for observation; this timeframe does not trigger entries/);
        assert.match(row.summary, /configured_for_observation_not_entry/);
        assert.equal(row.actionRequired, false);
      }
    }
    if (phase === 'after') {
      const trace = page.locator('#liveReport [data-k="trace"]');
      await trace.scrollIntoViewIfNeeded();
      receipt.traceVisible = await trace.isVisible();
      receipt.screenshotAttempts = [];
      for (let attempt = 1; attempt <= 3; attempt++) {
        await page.waitForFunction(() => document.querySelector('#liveReport [data-k="trace"]')?.textContent.includes('Candle received for observation; this timeframe does not trigger entries'), null, { timeout: 90000 });
        receipt.traceTextAtScreenshot = await trace.textContent();
        const clip = await trace.boundingBox();
        await page.screenshot({ path: path.join(packet, 'private', `after-visible-trace-${attempt}.png`), clip });
        receipt.traceTextAfterScreenshot = await trace.textContent();
        receipt.screenshotAttempts.push({ attempt, before: receipt.traceTextAtScreenshot, after: receipt.traceTextAfterScreenshot });
        if (receipt.traceTextAfterScreenshot.includes('Candle received for observation')) break;
      }
      assert.ok(receipt.traceVisible);
      assert.match(receipt.traceTextAtScreenshot, /Candle received for observation/);
      assert.match(receipt.traceTextAfterScreenshot, /Candle received for observation/);
    }
    await page.locator('#liveReport').screenshot({ path: path.join(packet, 'private', phase + '-live-report.png') });
    for (const [name, digest] of Object.entries(unchanged)) assert.equal(hash(fs.readFileSync(name)), digest, name);
    receipt.configurationAndCredentialsUnchanged = true;
    receipt.completed = true;
  } catch (error) { receipt.failure = error.message; process.exitCode = 1; }
  finally {
    receipt.finishedAt = new Date().toISOString();
    fs.writeFileSync(path.join(packet, 'browser-' + phase + '.json'), JSON.stringify(receipt, null, 2) + '\n');
    await context.close(); await browser.close();
    console.log(JSON.stringify(receipt, null, 2));
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
