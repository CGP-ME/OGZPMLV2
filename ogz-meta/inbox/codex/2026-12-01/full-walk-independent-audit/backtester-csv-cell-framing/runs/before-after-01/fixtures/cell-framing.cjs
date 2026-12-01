'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');
const assert = require('assert');
require(path.resolve('test/helpers/require-isolation.cjs'))();
const { boot, inspect, reopen } = require('./browser-harness.cjs');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const identities = JSON.parse(fs.readFileSync(path.join(__dirname, 'identities.json'), 'utf8'));
const controls = JSON.parse(fs.readFileSync(path.join(__dirname, 'controls.json'), 'utf8'));
for (const value of Object.values(controls)) assert.strictEqual(sha(value.csvText), value.csvSha256);
const before = fs.readFileSync(path.join(__dirname, 'before-command-center.html'), 'utf8');
const candidate = fs.readFileSync('public/command-center.html', 'utf8');
assert.strictEqual(sha(before), identities.beforeSha256);
assert.strictEqual(sha(candidate), identities.candidateSha256);
assert.strictEqual(candidate, fs.readFileSync(path.join(__dirname, 'candidate-command-center.html'), 'utf8'));
const getScript = html => {
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]).filter(s => s.trim());
  assert.strictEqual(scripts.length, 1); return scripts[0];
};
const scripts = { before: getScript(before), candidate: getScript(candidate) };
const clean = value => JSON.parse(JSON.stringify(value));
const observations = [], checks = [];
const check = (name, fn) => { fn(); checks.push({ name, satisfied: true }); };

function runOne(script, spec) {
  const browser = boot(script, [['fixture:unrelated', 'preserve-me']]);
  let parsed, thrown = null;
  try {
    parsed = browser.context.parseCSV(spec.csv);
    browser.context.handleFile({ name: spec.name + '.csv', csv: spec.csv });
  } catch (error) { thrown = { name: error.name, message: error.message, stack: error.stack }; }
  const imported = inspect(browser), stored = [...browser.values.entries()];
  const list = JSON.parse(browser.values.get('ogz-run-list') || '[]');
  return {
    parsed, rowPrototypesNull: parsed?.rows?.every(row => Object.getPrototypeOf(row) === null) ?? null,
    imported, stored, storageOperations: browser.operations, readerCalls: browser.reads, thrown,
    reopened: list.length ? reopen(script, stored, list[list.length - 1].key) : null,
    landingDisplay: browser.get('landing').style.display,
    formatInfoDisplay: browser.get('format-info').style.display,
  };
}

const withBlankTsv = csv => '\t \t\r\n' + csv.replace(/,/g, '\t').replace(/\n/g, '\n\t \t\n') + '\n\t\t\n';
const valid = [
  { name: 'ordinary-csv', csv: 'profit,entry_price,exit_price\n25,100,110\n-5,110,105\n', same: true, count: 2 },
  { name: 'ordinary-tsv', csv: 'profit\tnote\n25\talpha\n-5\tbeta\n', same: true, count: 2 },
  { name: 'tsv-data-comma', csv: 'profit\tnote\n25\talpha,beta\n', count: 1, cells: { note: 'alpha,beta', profit: '25' } },
  { name: 'csv-data-tab', csv: 'profit,note\n25,alpha\tbeta\n', same: true, count: 1, cells: { note: 'alpha\tbeta' } },
  { name: 'quoted-crlf-escaped-quotes', csv: 'profit,note\r\n25,"line one,\r\nline ""two""\tend"\r\n', count: 1, cells: { note: 'line one,\r\nline "two"\tend' } },
  { name: 'quoted-tsv-lf', csv: 'profit\tnote\n25\t"line\tone\nline ""two"",end"\n', count: 1, cells: { note: 'line\tone\nline "two",end' } },
  { name: 'empty-trailing-cells', csv: 'profit,note,last\n25,,\n-5,x,\n', same: true, count: 2, cells: { note: '', last: '' } },
  { name: 'bom-crlf-no-final-newline', csv: '\uFEFFprofit,note\r\n25,x', same: true, count: 1 },
  { name: 'lone-cr-records', csv: 'profit,note\r25,x\r-5,y\r', count: 2 },
  { name: 'legacy-apostrophe-trim', csv: "'profit','entry_price','exit_price'\n  '25'  , '100' , '110'\n", same: true, count: 1, cells: { profit: '25', entry_price: '100', exit_price: '110' } },
  { name: 'legacy-single-edge-apostrophes', csv: "profit,note\n'25,left\n25',right\n", same: true, count: 2 },
  { name: 'quoted-whitespace-apostrophes', csv: '"profit","note"\n"25","  \'value\'  "\n', same: true, count: 1, cells: { note: "  'value'  " } },
  { name: 'blank-tsv-generic', csv: '\t\t\nprofit\tnote\n25\ta\n\t \t\n-5\tb\n\t\n', same: true, count: 2 },
  { name: 'explicit-quoted-empty-tsv', csv: 'profit\tnote\n""\t""\n', same: true, count: 1, cells: { profit: '', note: '' } },
  { name: 'own-property-headers', csv: 'profit,__proto__,constructor,toString\n25,kept-p,kept-c,kept-t\n', same: true, count: 1, cells: { __proto__: 'kept-p', constructor: 'kept-c', toString: 'kept-t' }, ownNames: ['__proto__', 'constructor', 'toString'] },
  { name: 'native-control', csv: controls.native.csvText, same: true, count: 4, format: 'ogzprime' },
  { name: 'matrix-control', csv: controls.matrix.csvText, same: true, count: 1, format: 'matrix' },
  { name: 'blank-tsv-native', csv: withBlankTsv(controls.native.csvText), same: true, count: 4, format: 'ogzprime' },
  { name: 'blank-tsv-matrix', csv: withBlankTsv(controls.matrix.csvText), same: true, count: 1, format: 'matrix' },
  { name: 'tradingview-shape', csv: 'time,open,high,low,close,VAH,VAL,Long,Short,Long SL,Long TP,Short SL,Short TP\n1704067200,100,101,99,100,110,90,1,0,90,110,,\n1704067260,100,111,99,110,110,90,0,0,90,110,,\n', same: true, count: 2, format: 'tradingview' },
  { name: 'mt4-detection-shape', csv: 'type,profit\nbuy,25\nsell,-5\n', same: true, count: 2, format: 'mt4' },
  { name: 'financial-semantics-still-unchanged', csv: 'return_pct,net_profit_usd,fees_usd,balance_after\n2,97,3,5097\n', same: true, count: 1 },
  { name: 'quoted-grouped-money-remains-nonnumeric', csv: 'profit,note\n"1,234.50",x\n', count: 1, cells: { profit: '1,234.50' } },
];
const invalid = [
  { name: 'empty-file', csv: '', reason: 'no header' },
  { name: 'unterminated-quote', csv: 'profit,note\n25,"never closes', reason: 'not closed' },
  { name: 'quote-inside-unquoted', csv: 'profit,note\n25,not"quoted\n', reason: 'must begin' },
  { name: 'content-after-closing-quote', csv: 'profit,note\n25,"done"x\n', reason: 'follow a closing' },
  { name: 'space-before-opening-quote', csv: 'profit,note\n25, "done"\n', reason: 'must begin' },
  { name: 'space-after-closing-quote', csv: 'profit,note\n25,"done" \n', reason: 'follow a closing' },
  { name: 'too-many-cells', csv: 'profit,note\n25,x,unexpected\n', reason: 'Expected 2 cells but found 3' },
  { name: 'too-few-cells', csv: 'profit,note\n25\n', reason: 'Expected 2 cells but found 1' },
  { name: 'duplicate-header', csv: 'profit, profit\n25,30\n', reason: 'duplicated' },
  { name: 'empty-header', csv: 'profit,\n25,x\n', reason: 'must not be empty' },
  { name: 'ambiguous-header', csv: 'profit,note\tdetail\n25,x\ty\n', reason: 'both comma and tab' },
  { name: 'apostrophes-do-not-frame-delimiters', csv: "profit,note\n'1,234',x\n", reason: 'Expected 2 cells but found 3' },
];

function diagnostic() {
  for (const spec of [...valid, ...invalid]) {
    const result = { name: spec.name, input: { csv: spec.csv, sha256: sha(spec.csv) }, before: runOne(scripts.before, spec), candidate: runOne(scripts.candidate, spec) };
    observations.push(result);
    check(spec.name, () => {
      const actual = result.candidate;
      assert.strictEqual(actual.thrown, null);
      if (spec.reason) {
        assert.ok(actual.parsed.importError.includes(spec.reason));
        assert.strictEqual(actual.imported.formatInfoText, actual.parsed.importError);
        assert.strictEqual(actual.formatInfoDisplay, 'block');
        assert.strictEqual(actual.landingDisplay, 'block');
        assert.strictEqual(actual.imported.data, null);
        assert.strictEqual(actual.reopened, null);
        assert.strictEqual(actual.storageOperations.filter(op => op.method === 'setItem').length, 0);
        assert.deepStrictEqual(actual.stored, [['fixture:unrelated', 'preserve-me']]);
      } else {
        assert.strictEqual(actual.parsed.importError, undefined);
        assert.strictEqual(actual.parsed.rows.length, spec.count);
        assert.strictEqual(actual.rowPrototypesNull, true);
        if (spec.format) assert.strictEqual(actual.parsed.format, spec.format);
        for (const [key, value] of Object.entries(spec.cells || {})) assert.strictEqual(actual.parsed.rows[0][key], value);
        for (const key of spec.ownNames || []) assert.strictEqual(Object.prototype.hasOwnProperty.call(actual.parsed.rows[0], key), true);
        if (spec.ownNames) assert.strictEqual(actual.parsed.rows[0].__proto__, 'kept-p');
        assert.ok(actual.imported.data);
        assert.strictEqual(actual.storageOperations.filter(op => op.method === 'setItem').length, 2);
        assert.deepStrictEqual(clean(actual.imported.data), clean(actual.reopened.data));
        if (spec.same) {
          assert.strictEqual(result.before.thrown, null);
          assert.deepStrictEqual(clean(actual.imported.data), clean(result.before.imported.data));
        }
      }
    });
  }
  const browser = boot(scripts.candidate);
  browser.context.handleFile({ name: 'first.csv', csv: 'profit\n7\n' });
  browser.get('back-btn').handlers.click();
  const storedBefore = [...browser.values.entries()], writesBefore = browser.operations.filter(op => op.method === 'setItem').length;
  browser.context.handleFile({ name: 'invalid.csv', csv: 'profit,note\n25,x,extra\n' });
  const afterInvalid = inspect(browser);
  observations.push({ name: 'invalid-after-return-to-import', storedBefore, storedAfter: [...browser.values.entries()], afterInvalid, storageOperations: browser.operations });
  check('invalid-after-return-to-import-preserves-previous-save', () => {
    assert.deepStrictEqual([...browser.values.entries()], storedBefore);
    assert.strictEqual(browser.operations.filter(op => op.method === 'setItem').length, writesBefore);
    assert.strictEqual(afterInvalid.data, null);
    assert.ok(afterInvalid.formatInfoText.includes('Expected 2 cells but found 3'));
    assert.strictEqual(browser.get('landing').style.display, 'block');
  });
  const single = boot(scripts.candidate);
  single.context.handleFile({ name: 'header-only.csv', csv: 'profit\n' });
  observations.push({ name: 'header-only', parsed: single.context.parseCSV('profit\n'), state: inspect(single), stored: [...single.values.entries()] });
  check('header-only-remains-no-result-without-new-policy', () => {
    assert.strictEqual(new vm.Script('state.data').runInContext(single.context), null);
    assert.strictEqual(single.values.size, 0);
  });
}

let failure = null;
try { diagnostic(); } catch (error) { failure = { name: error.name, message: error.message, stack: error.stack }; process.exitCode = 1; }
const receipt = {
  kind: 'ACTUAL_COMPLETE_INLINE_SCRIPT_BEFORE_AFTER_WITH_SYNTHETIC_BROWSER_IO',
  beforeSha256: sha(before), candidateSha256: sha(candidate),
  beforeInlineSha256: sha(scripts.before), candidateInlineSha256: sha(scripts.candidate),
  fixtureSha256: sha(fs.readFileSync(__filename)), nodeVersion: process.version,
  controls: Object.fromEntries(Object.entries(controls).map(([key, value]) => [key, { source: value.source, csvSha256: value.csvSha256 }])),
  observations, checks, actualChildExit: process.exitCode || 0, failure,
  limits: ['Actual unchanged inline function bodies, synthetic DOM/FileReader/localStorage.', 'No real browser, external script, provider, credentials or runtime state.', 'No trading worker, money-contract change, saved-record migration or independent-review verdict.'],
};
console.log('CELL_FRAMING_BEGIN');
console.log(JSON.stringify(receipt, (key, value) => typeof value === 'number' && !Number.isFinite(value) ? { nonFiniteNumber: String(value) } : value, 2));
console.log('CELL_FRAMING_END');
