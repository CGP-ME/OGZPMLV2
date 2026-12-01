'use strict';
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');
const assert = require('assert/strict');
const { makePage } = require('./browser.cjs');
const stage = process.argv[2];
assert(['baseline', 'candidate'].includes(stage));
const html = fs.readFileSync(stage === 'baseline' ? path.join(__dirname, 'baseline.html') : 'public/command-center.html', 'utf8');
const cases = [
  { name: 'raw-candles', reject: true, csv: 'time,open,high,low,close,volume\n1700000000,100,102,99,101,5\n1700000060,101,104,100,103,7\n' },
  { name: 'raw-short-headers', reject: true, csv: 't,o,h,l,c,v\n1700000000000,100,102,99,101,5\n' },
  { name: 'unrelated-table', reject: true, csv: 'name,quantity\npaper,4\n' },
  { name: 'generic-results', reject: false, csv: 'date,side,entry,exit,profit\n2026-01-02,long,100,102,2\n2026-01-03,short,103,105,-2\n' },
  { name: 'mt4-results', reject: false, csv: 'time,type,open,close,profit\n2026-01-02,buy,100,102,2\n' },
  { name: 'native-results', reject: false, csv: 'trade_number,entry_price,exit_price,entry_time,exit_time,direction,net_pnl_dollars,fees_dollars,balance_after,strategy_name\n1,100,101,2026-01-02T14:30:00.000Z,2026-01-02T14:31:00.000Z,long,0.9,0.1,10000.9,RSI\n' },
];
for (const item of cases) {
  const prior = [['ogz-run-list', '[]'], ['unrelated-browser-value', 'preserve']];
  const page = makePage(html, prior);
  const parsed = page.context.parseCSV(item.csv);
  page.drop(item.csv);
  const data = vm.runInContext('state.data', page.context);
  const saved = JSON.parse(page.storageMap.get('ogz-run-list'));
  const status = page.elements.get('format-info');
  const shouldReject = stage === 'candidate' && item.reject;
  if (shouldReject) {
    assert.equal(data, null);
    assert.equal(saved.length, 0);
    assert.deepEqual([...page.storageMap], prior);
    assert.equal(status.style.display, 'block');
    assert.match(status.textContent, /not.*trade|not.*result|unrecognized|not supported/i);
  } else {
    assert.equal(saved.length, 1);
    assert(data && data.summary.totalTrades > 0);
    assert.equal(page.storageMap.get('unrelated-browser-value'), 'preserve');
  }
  console.log(JSON.stringify({ case: item.name, stage, csv: item.csv, parsedFormat: parsed.format,
    inputSha256: crypto.createHash('sha256').update(item.csv).digest('hex'),
    sourceSha256: crypto.createHash('sha256').update(html).digest('hex'),
    data, savedRuns: saved.length, storedData: saved.length ? JSON.parse(page.storageMap.get(saved[0].key)) : null,
    message: status.textContent || status.innerHTML, messageDisplay: status.style.display }));
}
console.log(JSON.stringify({ event: 'complete', stage, cases: cases.length,
  proof: 'Actual inline parser, drop callback, metrics, save and render with explicit DOM/FileReader/storage shims; not a graphical browser or replay.' }));
