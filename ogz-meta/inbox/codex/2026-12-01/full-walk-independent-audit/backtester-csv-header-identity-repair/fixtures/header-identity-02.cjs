'use strict';
// Run only through scripts/test-isolated.py. No page function or result is replaced.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const crypto = require('crypto');
const { boot, inspect, reopen } = require('./browser-harness.cjs');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const csvInputs = JSON.parse(fs.readFileSync(path.join(__dirname, 'csv-inputs.json'), 'utf8'));
const read = name => name.endsWith('.csv') ? csvInputs[name] : fs.readFileSync(path.join(__dirname, name), 'utf8');
const clone = value => JSON.parse(JSON.stringify(value));
const evidence = { observations: [], checks: [], variantReferences: [], failure: null, actualChildExit: null };
const check = (name, fn) => { fn(); evidence.checks.push(name); };
const scripts = {};

function pageScript(html) {
  const inline = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]
    .filter(match => !/\bsrc\s*=/.test(match[1]));
  assert.strictEqual(inline.length, 1, 'Exactly one complete inline script is expected');
  return inline[0][2];
}

function importCase(version, name, csv, seed) {
  const browser = boot(scripts[version]);
  const drop = text => browser.get('dropzone').handlers.drop({
    preventDefault() {}, dataTransfer: { files: [{ name: `${name}.csv`, csv: text }] },
  });
  if (seed) drop(seed);
  const storedBefore = [...browser.values];
  const writesBefore = browser.operations.filter(op => op.method === 'setItem').length;
  const beforeData = JSON.stringify(new vm.Script('state.data').runInContext(browser.context));
  browser.context.fixtureCsv = csv;
  const parsed = new vm.Script('parseCSV(fixtureCsv)').runInContext(browser.context);
  let callbackError = null;
  try { drop(csv); } catch (error) { callbackError = { name: error.name, message: error.message, stack: error.stack }; }
  const view = inspect(browser);
  const stored = [...browser.values];
  const runs = JSON.parse(browser.values.get('ogz-run-list') || '[]');
  const latest = runs.at(-1);
  const savedJson = latest ? browser.values.get(latest.key) : null;
  const reopened = latest ? reopen(scripts[version], stored, latest.key) : null;
  const observation = {
    version, name, inputSha256: sha(csv), inputBytes: Buffer.byteLength(csv),
    parsed: parsed.importError ? clone(parsed) : {
      format: parsed.format, headers: [...parsed.headers],
      rowValues: Array.from(parsed.rows, row => Object.values(row)),
      nullPrototypeRows: parsed.rows.every(row => Object.getPrototypeOf(row) === null),
    },
    callbackError, fileReaderReads: browser.reads, visibleError: view.formatInfoText,
    data: clone(view.data), savedJson, savedRunList: runs,
    writes: browser.operations.filter(op => op.method === 'setItem').length - writesBefore,
    storageUnchanged: JSON.stringify(storedBefore) === JSON.stringify(stored),
    priorDataUnchanged: beforeData === JSON.stringify(view.data),
    reopenDataSha256: reopened ? sha(JSON.stringify(reopened.data)) : null,
    reopenMatchesSaved: reopened ? JSON.stringify(reopened.data) === savedJson : null,
    reopenStorageWrites: reopened ? reopened.storageOperations.filter(op => op.method !== 'getItem').length : 0,
    render: Object.fromEntries(['metricsHtml', 'overviewHtml', 'tradesHtml', 'analysisHtml'].map(key =>
      [key, { sha256: sha(view[key]), bytes: Buffer.byteLength(view[key]) }])),
  };
  evidence.observations.push(observation);
  return { observation, parsed, stored, latest };
}

function headerVariant(csv, style) {
  const end = csv.indexOf('\n');
  assert(end > 0);
  const header = csv.slice(0, end);
  const transformed = style === 'original' ? header : style === 'upper' ? header.toUpperCase()
    : style === 'lower' ? header.toLowerCase()
      : [...header.toLowerCase()].map((c, i) => i % 2 ? c : c.toUpperCase()).join('');
  const result = transformed + csv.slice(end);
  assert.strictEqual(result.slice(result.indexOf('\n')), csv.slice(end), 'Only headers may vary');
  return result;
}

try {
  const identities = JSON.parse(read('identities.json'));
  const baseline = read('baseline.html'), candidate = read('candidate.html');
  check('exact baseline/current page and genuine CSV identities', () => {
    assert.strictEqual(sha(baseline), identities.baselinePageSha256);
    assert.strictEqual(sha(candidate), identities.candidatePageSha256);
    assert.strictEqual(sha(fs.readFileSync('public/command-center.html')), identities.candidatePageSha256);
    for (const control of identities.controls) assert.strictEqual(sha(read(control.fixture)), control.sha256);
  });
  scripts.before = pageScript(baseline); scripts.after = pageScript(candidate);
  evidence.identities = identities;
  evidence.completeInlineScriptSha256 = Object.fromEntries(Object.entries(scripts).map(([k, v]) => [k, sha(v)]));
  const quotedValue = '  Keep,MiXeD\t\'Edge\'\n"Double"  ';
  const quote = value => `"${value.replaceAll('"', '""')}"`;
  const generic = 'Date,Direction,Entry,Exit,PnL,Note,__PROTO__,Constructor,ToString\n'
    + `2025-01-06,SeLl,100,98,2,${quote(quotedValue)},protoValue,ctorValue,stringValue\n`;
  const families = {
    native: read('native.csv'), matrix: read('matrix.csv'), generic,
    mt4: 'Date,Type,Open,Close,Profit,Comment\n2025-01-06,SELL,100,98,2,KeEp\n2025-01-07,BUY,100,99,-1,MiXeD\n',
    signal: 'time,close,low,high,VAH,VAL,Long,Short,Long SL,Short SL,Long TP,Short TP\n'
      + '1736193600,100,99,101,110,90,1,0,95,110,105,100\n'
      + '1736193660,105,99,106,110,90,0,0,95,110,105,100\n'
      + '1736193720,105,104,106,110,90,0,1,95,110,105,100\n'
      + '1736193780,101,99,106,110,90,0,0,95,110,105,100\n',
  };
  const results = {};
  for (const [family, csv] of Object.entries(families)) {
    results[family] = {};
    const cache = new Map();
    for (const style of ['original', 'upper', 'lower', 'mixed']) {
      const variant = headerVariant(csv, style);
      for (const version of ['before', 'after']) {
        const cacheKey = `${version}:${sha(variant)}`;
        let result = cache.get(cacheKey);
        if (!result) {
          result = importCase(version, `${family}-${style}`, variant); cache.set(cacheKey, result);
        }
        evidence.variantReferences.push({ family, style, version, inputSha256: sha(variant), observation: result.observation.name });
        results[family][`${version}-${style}`] = result;
      }
    }
    check(`${family}: four header spellings preserve ordinary valid output/save/reopen and cell values`, () => {
      const ordinary = results[family]['before-original'].observation;
      assert.strictEqual(ordinary.callbackError, null);
      assert(ordinary.data, 'Ordinary input must establish real baseline output');
      for (const style of ['original', 'upper', 'lower', 'mixed']) {
        const result = results[family][`after-${style}`], actual = result.observation;
        assert.strictEqual(actual.callbackError, null);
        assert.deepStrictEqual(actual.data, ordinary.data);
        assert.strictEqual(actual.savedJson, ordinary.savedJson);
        assert.strictEqual(actual.reopenMatchesSaved, true);
        assert.strictEqual(actual.reopenStorageWrites, 0);
        assert.strictEqual(actual.writes, 2);
        assert.deepStrictEqual(actual.parsed.rowValues, ordinary.parsed.rowValues);
        assert.strictEqual(actual.parsed.nullPrototypeRows, true);
        assert.deepStrictEqual(actual.parsed.headers, ordinary.parsed.headers.map(h => h.trim().toLowerCase()));
      }
    });
  }
  check('baseline case-only omissions are observable; native/Matrix/signal regressions are reproduced', () => {
    for (const family of ['native', 'matrix', 'signal']) {
      assert.notDeepStrictEqual(results[family]['before-upper'].observation.data, results[family]['before-original'].observation.data);
    }
  });
  check('quoted content and own property names retain values in null-prototype rows', () => {
    const row = results.generic['after-mixed'].parsed.rows[0];
    assert.strictEqual(Object.getPrototypeOf(row), null);
    assert.strictEqual(row.note, quotedValue);
    assert.strictEqual(row.__proto__, 'protoValue');
    assert.strictEqual(row.constructor, 'ctorValue');
    assert.strictEqual(row.tostring, 'stringValue');
    assert.strictEqual(row.direction, 'SeLl');
  });
  const collisions = {
    'matrix-case': 'strategy,netPnl,NETPNL,profitFactor,winRate\nRSI,1,2,1,50\n',
    'signal-case': 'Long,long,VAH,VAL,time,close,low,high\n1,0,110,90,1736193600,100,99,101\n',
    'trim-and-case': '" PnL ",pNL\n1,2\n',
    'exact-duplicate': 'PnL,PnL\n1,2\n',
  };
  for (const [name, csv] of Object.entries(collisions)) {
    const before = importCase('before', `collision-${name}`, csv, generic);
    const after = importCase('after', `collision-${name}`, csv, generic);
    check(`${name}: visible collision refusal preserves prior record and performs no save`, () => {
      const actual = after.observation;
      assert.strictEqual(actual.callbackError, null);
      assert(actual.visibleError.includes('Header names must be unique'));
      assert.strictEqual(actual.writes, 0);
      assert.strictEqual(actual.storageUnchanged, true);
      assert.strictEqual(actual.priorDataUnchanged, true);
      assert.strictEqual(actual.reopenMatchesSaved, true);
      if (name === 'exact-duplicate') assert(before.observation.visibleError.includes('Header names must not be duplicated'));
      else assert.strictEqual(before.parsed.importError, undefined);
    });
  }
  const tsv = '\uFEFF" Date "\tSide\tProfit\tNote\r\n\t \t\t\r\n'
    + `2025-01-06\tSeLl\t'25'\t${quote(quotedValue)}\r\n""\t""\t""\t""\r\n`;
  const tsvBefore = importCase('before', 'tsv-framed-compatibility', tsv);
  const tsvAfter = importCase('after', 'tsv-framed-compatibility', tsv);
  check('BOM/trimmed quoted header, TSV blank record, apostrophe and quoted empty/value compatibility', () => {
    assert.strictEqual(tsvAfter.observation.callbackError, null);
    assert.deepStrictEqual(tsvAfter.observation.data, tsvBefore.observation.data);
    assert.deepStrictEqual(tsvAfter.observation.parsed.rowValues, tsvBefore.observation.parsed.rowValues);
    assert.strictEqual(tsvAfter.parsed.rows.length, 2);
    assert.strictEqual(tsvAfter.parsed.rows[0].profit, '25');
    assert.strictEqual(tsvAfter.parsed.rows[0].note, quotedValue);
    assert.strictEqual(tsvAfter.parsed.rows[1].profit, '');
    assert.strictEqual(tsvAfter.observation.reopenMatchesSaved, true);
  });
  const old = results.native['before-original'];
  const reopenedOld = reopen(scripts.after, old.stored, old.latest.key);
  evidence.oldSavedRecord = { savedJson: old.observation.savedJson, reopened: clone(reopenedOld.data), storageOperations: reopenedOld.storageOperations };
  check('baseline saved processed record reopens unchanged without migration or writes', () => {
    assert.strictEqual(JSON.stringify(reopenedOld.data), old.observation.savedJson);
    assert(reopenedOld.storageOperations.every(op => op.method === 'getItem'));
  });
} catch (error) {
  evidence.failure = { name: error.name, message: error.message, stack: error.stack };
}
evidence.actualChildExit = evidence.failure ? 1 : 0;
process.stdout.write(`HEADER_IDENTITY_BEGIN\n${JSON.stringify(evidence, null, 2)}\nHEADER_IDENTITY_END\n`);
process.exitCode = evidence.actualChildExit;
