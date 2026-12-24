'use strict';
// Actual public page observation. No source override, fabricated frame or trading import.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { chromium } = require('/home/linuxuser/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const dotenv = require('dotenv');
const packet = path.resolve(__dirname, '..');
const privateDir = path.join(packet, 'private');
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
async function main() {
  fs.mkdirSync(privateDir, { recursive: true, mode: 0o700 });
  const receipt = { startedAt: new Date().toISOString(), pageErrors: [], localSourceOverride: false,
    fabricatedFrames: false, observations: [], dashboardSocketOpened: 0, dashboardSocketClosed: 0 };
  const initialHashes = Object.fromEntries(['config/settings.json', 'config/internals.json', '.env'].map(p => [p, hash(fs.readFileSync(p))]));
  const browser = await chromium.launch({ headless: true });
  receipt.browserVersion = browser.version();
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
  const page = await context.newPage();
  const bodies = [];
  let dashboardPhase = false;
  page.on('pageerror', e => receipt.pageErrors.push(e.message));
  page.on('websocket', socket => {
    if (!dashboardPhase) return;
    receipt.dashboardSocketOpened++;
    socket.on('close', () => receipt.dashboardSocketClosed++);
  });
  page.on('response', response => {
    if (new URL(response.url()).pathname === '/js/panels/header-strip.js') {
      bodies.push(response.body().then(body => { receipt.servedHeaderSha256 = hash(body); }));
    }
  });
  try {
    await page.goto('https://ogzprime.com/control-panel.html', { waitUntil: 'domcontentloaded' });
    await page.locator('#cpSignIn').waitFor({ state: 'visible' });
    await page.locator('#cpToken').fill(dotenv.parse(fs.readFileSync('.env')).WEBSOCKET_AUTH_TOKEN);
    await page.locator('#cpSubmit').click();
    await page.waitForFunction(() => document.querySelector('select[aria-label="Settings bot owner"]')?.options.length > 1);
    dashboardPhase = true;
    const response = await page.goto('https://ogzprime.com/unified-dashboard-v2.html', { waitUntil: 'domcontentloaded' });
    receipt.pageStatus = response.status(); receipt.pageCacheControl = response.headers()['cache-control'];
    await page.waitForFunction(() => Number.isFinite(window.OGZ?.get('HeaderStrip')?.getEquity().equity));
    await page.evaluate(() => {
      const observations = window.__disconnectObservations = [];
      const socket = window.OGZ.get('Socket');
      const observe = (event, message) => {
        const s = message?.state;
        observations.push({ event, observedAt: new Date().toISOString(), connected: socket.isConnected(),
          message: message ? { type: message.type, ownerId: message.ownerId, timestamp: message.timestamp,
            state: s ? { equity: s.equity, totalPnL: s.totalPnL, initialBalance: s.initialBalance,
              unrealizedPnL: s.unrealizedPnL, tradeCount: s.tradeCount, closedTradeCount: s.closedTradeCount,
              winningTrades: s.winningTrades, losingTrades: s.losingTrades } : undefined } : null,
          view: { equity: document.querySelector('#hsHeroPriceMain')?.innerText,
            pnl: document.querySelector('#hsHeroPriceDelta')?.innerText,
            risk: document.querySelector('#hsRiskPercent')?.innerText,
            riskLevel: document.querySelector('#hsRiskLevel')?.innerText,
            api: window.OGZ.get('HeaderStrip').getEquity() } });
      };
      observe('initial', null);
      socket.registerHandler('bot_disconnected', message => observe('bot_disconnected', message));
      socket.registerHandler('state_update', message => observe('state_update', message));
      socket.registerHandler('socket_disconnected', message => observe('socket_disconnected', message));
    });
    await Promise.all(bodies);
    assert.equal(receipt.servedHeaderSha256, hash(fs.readFileSync('public/js/panels/header-strip.js')));
    await page.locator('#dashHeader').screenshot({ path: path.join(privateDir, 'header-before-disconnect.png') });
    fs.writeFileSync(path.join(privateDir, 'browser-ready.json'), JSON.stringify({ readyAt: new Date().toISOString(), servedHeaderSha256: receipt.servedHeaderSha256 }), { mode: 0o600 });
    console.log('Actual public dashboard is ready for the authorized bot-only restart.');
    await page.waitForFunction(() => window.__disconnectObservations.some(o => o.event === 'bot_disconnected'), null, { timeout: 120000 });
    const current = await page.evaluate(() => window.OGZ.get('HeaderStrip').getEquity());
    receipt.disconnectScreenshotCapturedWhileUnavailable = current.equity === null;
    await page.locator('#dashHeader').screenshot({ path: path.join(privateDir, 'header-bot-disconnected.png') });
    await page.waitForFunction(() => {
      const rows = window.__disconnectObservations;
      const index = rows.findIndex(o => o.event === 'bot_disconnected');
      return index >= 0 && rows.slice(index + 1).some(o => o.event === 'state_update' && Number.isFinite(o.view.api.equity));
    }, null, { timeout: 180000 });
    await page.locator('#dashHeader').screenshot({ path: path.join(privateDir, 'header-bot-reconnected.png') });
    await page.waitForFunction(() => {
      const rows = window.__disconnectObservations;
      const index = rows.findIndex(o => o.event === 'bot_disconnected');
      return rows.slice(index + 1).filter(o => o.event === 'state_update' && Number.isFinite(o.view.api.equity)).length >= 2;
    }, null, { timeout: 60000 });
    receipt.observations = await page.evaluate(() => window.__disconnectObservations);
    const rows = receipt.observations;
    const initial = rows[0];
    const i = rows.findIndex(o => o.event === 'bot_disconnected');
    const disconnected = rows[i];
    assert.ok(disconnected.connected, 'Dashboard remains connected during bot disconnect');
    assert.equal(disconnected.message.ownerId, initial.view.api.ownerId);
    for (const key of ['equity','totalPnL','totalPnLPercent','initialBalance','unrealizedPnL','trades','wins','losses','ownerId']) {
      assert.equal(disconnected.view.api[key], null, 'Unavailable header ' + key);
    }
    assert.equal(disconnected.view.equity, '$--.--');
    assert.equal(disconnected.view.riskLevel, 'WAIT');
    assert.match(disconnected.view.pnl, /unavailable/i);
    const fresh = rows.slice(i + 1).filter(o => o.event === 'state_update');
    assert.ok(fresh.length >= 2);
    for (const row of fresh) {
      assert.ok(row.connected);
      assert.notEqual(row.message.ownerId, disconnected.message.ownerId);
      assert.equal(row.view.api.ownerId, row.message.ownerId);
      for (const key of ['equity','initialBalance','totalPnL','unrealizedPnL']) assert.equal(row.view.api[key], row.message.state[key]);
      assert.equal(row.view.api.trades, row.message.state.tradeCount);
      assert.match(row.view.pnl, /since start/i);
    }
    assert.equal(receipt.dashboardSocketOpened, 1);
    assert.equal(receipt.dashboardSocketClosed, 0);
    assert.ok(!rows.some(o => o.event === 'socket_disconnected'));
    assert.deepEqual(receipt.pageErrors, []);
    for (const [p, digest] of Object.entries(initialHashes)) assert.equal(hash(fs.readFileSync(p)), digest, p);
    receipt.canonicalConfigsAndCredentialsUnchanged = true;
    receipt.completed = true;
  } catch(error) { receipt.failure = error.message; process.exitCode = 1; }
  finally {
    receipt.finishedAt = new Date().toISOString();
    if (!receipt.observations.length) receipt.observations = await page.evaluate(() => window.__disconnectObservations || []).catch(() => []);
    fs.writeFileSync(path.join(privateDir, 'browser-full.json'), JSON.stringify(receipt, null, 2) + '\n', { mode: 0o600 });
    const publicReceipt = structuredClone(receipt);
    const owners = new Map();
    const alias = owner => { if (owner == null) return null; if (!owners.has(owner)) owners.set(owner, 'connection-' + (owners.size + 1)); return owners.get(owner); };
    for (const row of publicReceipt.observations) {
      if (row.message) row.message.ownerId = alias(row.message.ownerId);
      row.view.api.ownerId = alias(row.view.api.ownerId);
    }
    publicReceipt.ownerIdentifiers = 'Stable aliases; exact frame identities retained privately.';
    fs.writeFileSync(path.join(packet, 'browser-verification.json'), JSON.stringify(publicReceipt, null, 2) + '\n');
    console.log(JSON.stringify(publicReceipt, null, 2));
    await context.close(); await browser.close();
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
