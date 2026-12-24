'use strict';
// Observe the actual customer page; no trading-module import or setting mutation.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { chromium } = require('/home/linuxuser/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const dotenv = require('dotenv');
const packet = path.resolve(__dirname, '..');
const after = process.argv.includes('--after');
const phase = after ? 'after' : 'before';
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
async function main() {
  const privateDir = path.join(packet, 'private');
  fs.mkdirSync(privateDir, { recursive: true, mode: 0o700 });
  const receipt = { startedAt: new Date().toISOString(), phase, localSourceOverride: false, pageErrors: [], observations: [] };
  const originals = Object.fromEntries(['config/settings.json', 'config/internals.json', '.env'].map(p => [p, hash(fs.readFileSync(p))]));
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
  const frames = [];
  const page = await context.newPage();
  page.on('pageerror', error => receipt.pageErrors.push(error.message));
  page.on('websocket', socket => socket.on('framereceived', frame => {
    let data; try { data = JSON.parse(String(frame.payload)); } catch { return; }
    if (data.type === 'state_update') frames.push(data);
  }));
  const pendingBodies = [];
  page.on('response', response => {
    if (new URL(response.url()).pathname === '/js/panels/header-strip.js') pendingBodies.push(response.body().then(body => {
      receipt.servedHeaderSha256 = hash(body);
    }));
  });
  async function observe(label) {
    const snapshot = frames.at(-1);
    const view = await page.evaluate(() => ({
      equity: document.querySelector('#hsHeroPriceMain')?.innerText,
      pnl: document.querySelector('#hsHeroPriceDelta')?.innerText,
      pnlTitle: document.querySelector('#hsHeroPriceDelta')?.title,
      risk: document.querySelector('#hsRiskPercent')?.innerText,
      riskLevel: document.querySelector('#hsRiskLevel')?.innerText,
      riskTitle: document.querySelector('.hs-risk-budget')?.title,
      api: window.OGZ.get('HeaderStrip').getEquity(),
      geometry: (() => { const r = document.querySelector('#dashHeader').getBoundingClientRect(); return { x:r.x,y:r.y,width:r.width,height:r.height }; })()
    }));
    receipt.observations.push({ label, observedAt: new Date().toISOString(), snapshot: {
      timestamp: snapshot.timestamp, initialBalance: snapshot.state.initialBalance, equity: snapshot.state.equity,
      totalPnL: snapshot.state.totalPnL, unrealizedPnL: snapshot.state.unrealizedPnL,
      tradeCount: snapshot.state.tradeCount, closedTradeCount: snapshot.state.closedTradeCount, winningTrades: snapshot.state.winningTrades
    }, view });
    if (after) {
      assert.equal(view.api.initialBalance, snapshot.state.initialBalance);
      assert.equal(view.api.totalPnL, snapshot.state.totalPnL);
      assert.equal(view.api.equity, snapshot.state.equity);
      assert.match(view.pnl, /since start/i);
      assert.doesNotMatch(view.pnl, /session/i);
      assert.ok(view.pnl.includes(snapshot.state.totalPnL.toFixed(2)));
      const percent = snapshot.state.totalPnL / snapshot.state.initialBalance * 100;
      assert.ok(view.pnl.includes(percent.toFixed(2) + '%'));
      const lossPercent = Math.min(100, Math.max(0, -percent));
      assert.equal(view.risk, Math.round(lossPercent) + '%');
      assert.equal(view.riskLevel, lossPercent >= 50 ? 'DANGER' : lossPercent >= 20 ? 'WARN' : 'SAFE');
      assert.equal(view.api.trades, snapshot.state.tradeCount);
    } else assert.match(view.pnl, /session/i);
    if (Object.hasOwn(view.api, 'ownerId')) {
      view.api.ownerIdPresent = typeof view.api.ownerId === 'string' && view.api.ownerId.length > 0;
      delete view.api.ownerId;
    }
    await page.locator('#dashHeader').screenshot({ path: path.join(privateDir, 'header-' + phase + '-' + label + '.png') });
  }
  try {
    await page.goto('https://ogzprime.com/control-panel.html', { waitUntil: 'domcontentloaded' });
    await page.locator('#cpSignIn').waitFor({ state: 'visible' });
    await page.locator('#cpToken').fill(dotenv.parse(fs.readFileSync('.env')).WEBSOCKET_AUTH_TOKEN);
    await page.locator('#cpSubmit').click();
    await page.waitForFunction(() => document.querySelector('select[aria-label="Settings bot owner"]')?.options.length > 1);
    frames.length = 0;
    const response = await page.goto('https://ogzprime.com/unified-dashboard-v2.html', { waitUntil: 'domcontentloaded' });
    receipt.pageStatus = response.status(); receipt.pageCacheControl = response.headers()['cache-control'];
    await page.waitForFunction(() => Number.isFinite(window.OGZ?.get('HeaderStrip')?.getEquity().equity));
    assert.ok(frames.length, 'Actual StateManager frame received');
    await observe('initial');
    const prior = frames.at(-1).timestamp;
    await page.waitForFunction(() => window.OGZ?.get('Socket'));
    await page.evaluate(() => { window.__headerFreshFrame = null; window.OGZ.get('Socket').registerHandler('state_update', message => { window.__headerFreshFrame = message.timestamp; }); });
    await page.waitForFunction(previous => window.__headerFreshFrame && window.__headerFreshFrame !== previous, prior, { timeout: 45000 });
    await observe('natural-refresh');
    if (after) {
      frames.length = 0;
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => Number.isFinite(window.OGZ?.get('HeaderStrip')?.getEquity().equity));
      assert.ok(frames.length, 'A fresh page received an actual account snapshot');
      await observe('reload');
    }
    await Promise.all(pendingBodies);
    assert.equal(receipt.servedHeaderSha256, hash(fs.readFileSync('public/js/panels/header-strip.js')));
    assert.deepEqual(receipt.pageErrors, []);
    for (const [p, digest] of Object.entries(originals)) assert.equal(hash(fs.readFileSync(p)), digest, 'Preserved ' + p);
    receipt.preservedFiles = Object.keys(originals);
    receipt.completed = true;
  } catch (error) { receipt.failure = error.message; process.exitCode = 1; }
  finally {
    receipt.finishedAt = new Date().toISOString();
    fs.writeFileSync(path.join(privateDir, 'frames-' + phase + '.json'), JSON.stringify(frames), { mode: 0o600 });
    fs.writeFileSync(path.join(packet, 'browser-' + phase + '.json'), JSON.stringify(receipt, null, 2) + '\n');
    await context.close(); await browser.close();
    console.log(JSON.stringify(receipt, null, 2));
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
