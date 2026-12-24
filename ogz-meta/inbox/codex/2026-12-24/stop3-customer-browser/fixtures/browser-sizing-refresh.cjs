'use strict';
// Observe a natural snapshot while a customer reads expanded entry sizing.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { chromium } = require('/home/linuxuser/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const dotenv = require('dotenv');
const packet = path.resolve(__dirname, '..');
const after = process.argv.includes('--expect-preserved');
const candidate = process.argv.includes('--candidate');
async function main() {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
    const receipt = { startedAt: new Date().toISOString(), pageErrors: [], snapshots: [] };
    try {
        const page = await context.newPage();
        receipt.localPanelOverride = candidate;
        if (candidate) await page.route(url => url.pathname === '/js/panels/size-preview.js', route => route.fulfill({
            status: 200, contentType: 'application/javascript',
            body: fs.readFileSync(path.join(__dirname, 'size-preview.refresh-candidate.js'))
        }));
        page.on('pageerror', error => receipt.pageErrors.push(error.message));
        page.on('websocket', socket => socket.on('framereceived', frame => {
            let data;
            try { data = JSON.parse(String(frame.payload)); } catch { return; }
            if (data.type === 'state_update') receipt.snapshots.push({ receivedAt: new Date().toISOString(), timestamp: data.timestamp });
        }));
        page.on('response', async response => {
            if (new URL(response.url()).pathname === '/js/panels/size-preview.js') {
                receipt.servedPanelSha256 = crypto.createHash('sha256').update(await response.body()).digest('hex');
            }
        });
        await page.goto('https://ogzprime.com/control-panel.html', { waitUntil: 'domcontentloaded' });
        await page.locator('#cpSignIn').waitFor({ state: 'visible' });
        await page.locator('#cpToken').fill(dotenv.parse(fs.readFileSync('.env')).WEBSOCKET_AUTH_TOKEN);
        await page.locator('#cpSubmit').click();
        await page.waitForFunction(() => document.querySelector('select[aria-label="Settings bot owner"]')?.options.length > 1);
        await page.goto('https://ogzprime.com/unified-dashboard-v2.html', { waitUntil: 'domcontentloaded' });
        const detail = page.locator('#sizePreview details').first();
        await detail.waitFor({ state: 'visible' });
        if (candidate && receipt.servedPanelSha256 !== crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, 'size-preview.refresh-candidate.js'))).digest('hex')) throw new Error('Candidate was not the served panel');
        await detail.locator('summary').click();
        receipt.openBefore = await detail.evaluate(el => el.open);
        receipt.snapshotBefore = await page.locator('#sizePreview .sp-owner > .sp-foot').nth(1).textContent();
        await page.waitForFunction(previous => document.querySelectorAll('#sizePreview .sp-owner > .sp-foot')[1]?.textContent !== previous, receipt.snapshotBefore, { timeout: 45000 });
        receipt.openAfter = await detail.evaluate(el => el.open);
        receipt.snapshotAfter = await page.locator('#sizePreview .sp-owner > .sp-foot').nth(1).textContent();
        receipt.amount = await page.locator('#sizePreview .sp-cell').filter({ has: page.locator('.sp-cell-k', { hasText: /^Executed entry$/ }) }).first().innerText();
        if (!receipt.openBefore) throw new Error('Details were not opened');
        if ((after || candidate) && !receipt.openAfter) throw new Error('Fresh snapshot closed the customer details');
        receipt.completed = true;
    } catch (error) {
        receipt.failure = error.message;
        process.exitCode = 1;
    } finally {
        receipt.finishedAt = new Date().toISOString();
        fs.writeFileSync(path.join(packet, 'browser-sizing-refresh-' + (candidate ? 'candidate' : after ? 'after' : 'before') + '.json'), JSON.stringify(receipt, null, 2) + '\n');
        await context.close();
        await browser.close();
        console.log(JSON.stringify(receipt, null, 2));
    }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
