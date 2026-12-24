'use strict';
// Authorized read-only public browser observation; no trading imports or injected data.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const dotenv = require('dotenv');
const { chromium } = require('/home/linuxuser/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const packet = path.resolve(__dirname, '..');
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
async function main() {
  const receipt = { startedAt: new Date().toISOString(), pageErrors: [],
    sourceOverride: false, fabricatedFrames: false, settingsChanged: false };
  const unchanged = Object.fromEntries(['config/settings.json', 'config/internals.json', '.env']
    .map(name => [name, digest(fs.readFileSync(name))]));
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
  const page = await context.newPage();
  const served = [];
  receipt.servedSource = {};
  try {
    receipt.browserVersion = browser.version();
    page.on('pageerror', error => receipt.pageErrors.push(error.message));
    page.on('response', response => {
      const pathname = new URL(response.url()).pathname;
      if (['/js/panels/live-report.js', '/js/panels/confidence-heatbar.js'].includes(pathname)) {
        served.push(response.body().then(body => { receipt.servedSource['public' + pathname] = digest(body); }));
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
      window.__measurementRows = [];
      window.OGZ.get('Socket').registerHandler('signal_analysis', frame => {
        const filtered = frame.signal?.filteredResults || [];
        window.__measurementRows.push({ observedAt: new Date().toISOString(), frame,
          connected: window.OGZ.get('Socket').isConnected(), filtered,
          displayedSegments: [...document.querySelectorAll('#confidenceHeatbar .hb-segment')]
            .map(element => ({ text: element.textContent, title: element.title })) });
      });
    });
    await page.waitForFunction(() => window.__measurementRows.length >= 2
      && [...document.querySelectorAll('#confidenceHeatbar .hb-segment')].some(element => /ATR .*below/.test(element.title)),
      null, { timeout: 110000 });
    const rows = await page.evaluate(() => window.__measurementRows);
    fs.writeFileSync(path.join(packet, 'private', 'browser-frames.json'), JSON.stringify(rows, null, 2) + '\n', { mode: 0o600 });
    receipt.naturalSignalCount = rows.length;
    receipt.observations = rows.map(row => ({ observedAt: row.observedAt, connected: row.connected,
      symbol: row.frame.symbol || row.frame.signal?.symbol, timeframe: row.frame.timeframe,
      direction: row.frame.signal?.direction,
      rejected: row.filtered.map(candidate => ({ name: candidate.name, rejectedBy: candidate.rejectedBy,
        rejectReason: candidate.rejectReason, atrGate: candidate.decisionAttribution?.atrGate })),
      displayedSegments: row.displayedSegments,
      rawFrameSha256: digest(JSON.stringify(row.frame)) }));
    const heatbar = page.locator('#confidenceHeatbar');
    await heatbar.scrollIntoViewIfNeeded();
    receipt.heatbarVisible = await heatbar.isVisible();
    receipt.visibleRejections = await page.locator('#confidenceHeatbar .hb-segment').evaluateAll(elements =>
      elements.filter(element => /ATR .*below/.test(element.title)).map(element => ({ text: element.textContent, title: element.title })));
    await heatbar.screenshot({ path: path.join(packet, 'private', 'heatbar.png') });
    receipt.screenshotSha256 = digest(fs.readFileSync(path.join(packet, 'private', 'heatbar.png')));
    receipt.latestBotReason = await page.locator('#liveReport [data-k="reason"]').textContent();
    await Promise.all(served);
    for (const name of ['public/js/panels/live-report.js', 'public/js/panels/confidence-heatbar.js']) {
      assert.equal(receipt.servedSource[name], digest(fs.readFileSync(name)));
    }
    assert.equal(receipt.pageStatus, 200);
    assert.match(receipt.cacheControl, /no-store/);
    assert.deepEqual(receipt.pageErrors, []);
    assert.ok(receipt.heatbarVisible && receipt.visibleRejections.length > 0);
    assert.ok(rows.every(row => row.connected));
    assert.ok(rows.some(row => row.filtered.some(candidate => /ATR .*below/.test(candidate.rejectReason))));
    for (const [name, hash] of Object.entries(unchanged)) assert.equal(digest(fs.readFileSync(name)), hash, name);
    receipt.configurationAndCredentialsUnchanged = true;
    receipt.completed = true;
    receipt.limits = 'Natural ordinary ATR rejection and actual page rendering; no forced zero ATR, setting change, trade, real broker fill or visible capacity rejection.';
  } catch (error) { receipt.failure = error.message; process.exitCode = 1; }
  finally {
    receipt.finishedAt = new Date().toISOString();
    fs.writeFileSync(path.join(packet, 'browser-verification.json'), JSON.stringify(receipt, null, 2) + '\n');
    await context.close(); await browser.close();
    console.log(JSON.stringify(receipt, null, 2));
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
