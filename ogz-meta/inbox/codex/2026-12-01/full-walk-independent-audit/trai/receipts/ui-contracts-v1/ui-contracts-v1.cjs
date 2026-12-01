'use strict';
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const fs = require('fs');
const vm = require('vm');
const assert = require('assert/strict');
const crypto = require('crypto');
const brain = fs.readFileSync('public/js/panels/trai-brain.js', 'utf8');
const marker = '<img src=x onerror="SYNTHETIC_MARKER()">';
const created = [];
const makeElement = () => ({ children: [], innerHTML: '', textContent: '', appendChild(e) { this.children.push(e); }, addEventListener() {} });
const document = { createElement() { const e = makeElement(); created.push(e); return e; } };
const section = makeElement();
const state = { selectedTicker: 'FIX', news: [{ ticker: 'FIX', headline: marker, source: marker, ts: 1, sentiment: 'neutral' }], domRefs: { newsSection: section } };
const code = brain.slice(brain.indexOf('    function formatTime(ts)'), brain.indexOf('    function renderWhale()'));
vm.runInNewContext(code + '\nrenderNews();', { state, document, NEWS_VISIBLE_COUNT: 5, Date });
const html = created.find(e => e.className === 'tb-news-item neutral').innerHTML;
assert.ok(html.includes(marker)); assert.ok(!html.includes('&lt;img'));
console.log('RECEIPT ' + JSON.stringify({ name: 'news_html_sink', method_sha256: crypto.createHash('sha256').update(code).digest('hex'), html, limitation: 'Captured DOM innerHTML assignment; no actual browser event execution.' }));

let intelligence;
const display = makeElement();
vm.runInNewContext(fs.readFileSync('public/js/panels/bot-intelligence.js', 'utf8'), {
  window: { OGZ: { register: (name, object) => { intelligence = object; } } },
  document: { getElementById: () => display }
});
intelligence.updateWinnerHUD({ message: marker, confidence: '50.0', step: 'trai_analysis', data: { recommendation: 'BUY' } });
assert.ok(display.innerHTML.includes(marker));
assert.ok(display.innerHTML.includes('HOLD'));
console.log('RECEIPT ' + JSON.stringify({ name: 'observer_reasoning_html_sink_and_hud_hold_label', html: display.innerHTML }));

(async () => {
  const start = brain.indexOf('                async function checkStatus()');
  const end = brain.indexOf('\n\n                checkStatus();', start);
  const statusCode = brain.slice(start, end);
  let label;
  await vm.runInNewContext(statusCode + '\ncheckStatus();', {
    fetch: async () => ({ ok: true, json: async () => ({ ready: false, model: 'synthetic-model', providerName: 'synthetic-provider' }) }),
    setConnectionStatus: text => { label = text; }
  });
  assert.equal(label, 'Connected to synthetic-model / synthetic-provider');
  console.log('RECEIPT ' + JSON.stringify({ name: 'ready_false_displayed_connected', statusCode_sha256: crypto.createHash('sha256').update(statusCode).digest('hex'), label }));
  console.log('ALL_SYNTHETIC_UI_ASSERTIONS_PASSED');
})().catch(e => { console.error(e.stack); process.exitCode = 1; });
