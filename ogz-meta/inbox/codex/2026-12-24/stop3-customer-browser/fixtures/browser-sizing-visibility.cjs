'use strict';
// Read-only public-browser visibility check; no trading modules or settings writes.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { chromium } = require('/home/linuxuser/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const dotenv = require('dotenv');
const packet = path.resolve(__dirname, '..');
const privateDir = path.join(packet, 'private');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
async function main() {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
    const receipt = { startedAt: new Date().toISOString(), browserVersion: browser.version(), pageErrors: [], observations: [] };
    try {
        const page = await context.newPage();
        page.on('pageerror', error => receipt.pageErrors.push(error.message));
        await page.goto('https://ogzprime.com/control-panel.html', { waitUntil: 'domcontentloaded' });
        await page.locator('#cpSignIn').waitFor({ state: 'visible' });
        await page.locator('#cpToken').fill(dotenv.parse(fs.readFileSync('.env')).WEBSOCKET_AUTH_TOKEN);
        await page.locator('#cpSubmit').click();
        await page.waitForFunction(() => document.querySelector('select[aria-label="Settings bot owner"]')?.options.length > 1);
        await page.goto('https://ogzprime.com/unified-dashboard-v2.html', { waitUntil: 'domcontentloaded' });
        await page.locator('#sizePreview .sp-position .sp-cell').first().waitFor({ state: 'visible' });
        const panel = page.locator('#sizePreview');
        await panel.scrollIntoViewIfNeeded();
        const targets = [
            ['Executed entry', 'entry'],
            ['Confidence size factor', 'factors'],
            ['Available capital at entry', 'limits']
        ];
        for (const [label, name] of targets) {
            if (name === 'limits') {
                const detail = panel.locator('details').first();
                if (!(await detail.evaluate(el => el.open))) await detail.locator('summary').click();
            }
            const cell = panel.locator('.sp-cell').filter({ has: page.locator('.sp-cell-k', { hasText: new RegExp('^' + label + '$') }) }).first();
            await cell.scrollIntoViewIfNeeded();
            const observation = await cell.evaluate(el => {
                let visible = el.getBoundingClientRect();
                const box = { left: visible.left, right: visible.right, top: visible.top, bottom: visible.bottom };
                for (let ancestor = el.parentElement; ancestor; ancestor = ancestor.parentElement) {
                    const style = getComputedStyle(ancestor);
                    if (/(auto|scroll|hidden|clip)/.test(style.overflowY + ' ' + style.overflowX)) {
                        const rect = ancestor.getBoundingClientRect();
                        box.left = Math.max(box.left, rect.left); box.right = Math.min(box.right, rect.right);
                        box.top = Math.max(box.top, rect.top); box.bottom = Math.min(box.bottom, rect.bottom);
                    }
                }
                box.left = Math.max(box.left, 0); box.right = Math.min(box.right, innerWidth);
                box.top = Math.max(box.top, 0); box.bottom = Math.min(box.bottom, innerHeight);
                return { label: el.querySelector('.sp-cell-k').textContent, value: el.querySelector('.sp-cell-v').textContent,
                    visibleHeight: Math.max(0, box.bottom - box.top), height: visible.height,
                    visibleWidth: Math.max(0, box.right - box.left), width: visible.width };
            });
            if (observation.visibleHeight < observation.height - 1 || observation.visibleWidth < observation.width - 1) {
                throw new Error('Cell clipped after normal scrolling: ' + label);
            }
            const file = path.join(privateDir, 'sizing-visible-' + name + '.png');
            await panel.screenshot({ path: file });
            observation.screenshotSha256 = sha(fs.readFileSync(file));
            receipt.observations.push(observation);
        }
        receipt.completed = true;
    } catch (error) {
        receipt.failure = error.message;
        process.exitCode = 1;
    } finally {
        receipt.finishedAt = new Date().toISOString();
        fs.writeFileSync(path.join(packet, 'browser-sizing-visibility.json'), JSON.stringify(receipt, null, 2) + '\n');
        await context.close();
        await browser.close();
        console.log(JSON.stringify(receipt, null, 2));
    }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
