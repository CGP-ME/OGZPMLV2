'use strict';
// Complete-page consumer proof only. Run through scripts/test-isolated.py.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), crypto = require('crypto');
require(path.resolve('test/helpers/require-isolation.cjs'))();
const { boot } = require('./browser-harness.cjs');
const sha = text => crypto.createHash('sha256').update(text).digest('hex');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const clone = value => JSON.parse(JSON.stringify(value));
const errorReceipt = error => ({ name: error.name, message: error.message, stack: error.stack });
const evidence = { observations: [], blobs: {}, checks: [], unhandledRejections: [], failure: null, actualChildExit: null };
const check = (name, fn) => { fn(); evidence.checks.push(name); };
const keep = text => { const hash = sha(text); evidence.blobs[hash] = text; return hash; };
let activeCase = null;
process.on('unhandledRejection', error => evidence.unhandledRejections.push({ case: activeCase, ...errorReceipt(error) }));
const operations = list => list.map(operation => {
  const item = { ...operation };
  if (typeof item.value === 'string') { item.valueSha256 = keep(item.value); delete item.value; }
  return item;
});
const dataAt = snapshot => JSON.parse(evidence.blobs[snapshot.dataSha256]);
const inline = html => {
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter(match => !/\bsrc\s*=/.test(match[1]));
  assert.strictEqual(scripts.length, 1); return scripts[0][2];
};

function snapshot(browser) {
  return {
    dataSha256: keep(new vm.Script('JSON.stringify(state.data)').runInContext(browser.context)),
    storage: [...browser.values].map(([key, value]) => [key, keep(value)]),
    header: browser.get('date-range').textContent, footer: browser.get('timestamp').textContent,
    tableSha256: keep(browser.get('tab-trades').innerHTML), metricsSha256: keep(browser.get('metrics').innerHTML),
    overviewSha256: keep(browser.get('tab-overview').innerHTML), listSha256: keep(browser.get('runs-list').innerHTML),
    status: browser.get('storage-status').textContent,
    landingDisplay: browser.get('landing').style.display, dashboardDisplay: browser.get('dashboard').style.display,
  };
}

async function act(browser, observation, name, callback) {
  const offset = browser.operations.length;
  let callbackError = null;
  try { callback(); } catch (error) { callbackError = errorReceipt(error); }
  await new Promise(resolve => setImmediate(resolve));
  const step = { name, callbackError, operations: operations(browser.operations.slice(offset)), ...snapshot(browser) };
  observation.steps.push(step); assert.strictEqual(callbackError, null); return step;
}

function openSaved(browser, key) {
  assert.strictEqual(browser.get('landing').style.display, 'block');
  assert.ok(browser.get('runs-list').innerHTML.includes(`data-key="${key}"`));
  browser.get('runs-list').handlers.click({ target: {
    closest: selector => selector === '.run-item' ? { dataset: { key } } : null,
  } });
}
const tradesTab = browser => browser.get('tabs-container').handlers.click({ target: browser.tabs.find(tab => tab.dataset.tab === 'trades') });
const withoutBounds = value => {
  const data = clone(value); delete data.summary.startDate; delete data.summary.endDate; return data;
};
const tableDays = step => [...evidence.blobs[step.tableSha256].matchAll(/<tr>([\s\S]*?)<\/tr>/g)]
  .map(row => [...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map(cell => cell[1])).filter(row => row.length);

async function importedCase(phase, script, control, clockInput) {
  activeCase = `${phase}/${control.name}`;
  const clock = { instant: Date.parse(clockInput.importIso) }, browser = boot(script, [], [], clock);
  const observation = { phase, name: control.name, nature: control.nature, steps: [], startupOperations: operations(browser.operations), startup: snapshot(browser) };
  evidence.observations.push(observation); assert.strictEqual(browser.initializationError, null);
  const imported = await act(browser, observation, 'file-drop-import-save', () => browser.get('dropzone').handlers.drop({
    preventDefault() {}, dataTransfer: { files: [{ name: `${control.name}.csv`, csv: control.csv }] },
  }));
  assert.ok(browser.get('format-info').innerHTML.includes(`>${control.format}</span>`));
  const catalog = JSON.parse(browser.values.get('ogz-run-list')); assert.strictEqual(catalog.length, 1);
  const key = catalog[0].key, saved = browser.values.get(key);
  observation.savedJsonSha256 = keep(saved); observation.readerCalls = clone(browser.reads);
  clock.instant = Date.parse(clockInput.viewIso);
  const viewed = await act(browser, observation, 'later-trades-tab', () => tradesTab(browser));
  await act(browser, observation, 'back-to-saved-list', () => browser.get('back-btn').handlers.click());
  const reopened = await act(browser, observation, 'same-page-saved-reopen', () => openSaved(browser, key));
  check(`${activeCase}: save/reopen preserve data, storage and exact clock meanings`, () => {
    assert.strictEqual(imported.dataSha256, observation.savedJsonSha256);
    assert.strictEqual(viewed.dataSha256, imported.dataSha256); assert.strictEqual(reopened.dataSha256, imported.dataSha256);
    assert.deepStrictEqual(imported.storage, reopened.storage);
    assert.strictEqual(imported.operations.filter(op => op.method === 'setItem').length, 2);
    assert.ok(observation.steps.slice(1).every(step => step.operations.every(op => op.method === 'getItem')));
    assert.strictEqual(catalog[0].date, clockInput.importIso);
    const prefix = phase === 'after' ? 'Viewed (UTC): ' : '';
    assert.strictEqual(imported.footer, prefix + '2030-07-02 23:58');
    assert.strictEqual(viewed.footer, prefix + '2030-07-03 00:02'); assert.strictEqual(reopened.footer, viewed.footer);
    const localDate = new Date(catalog[0].date).toLocaleDateString();
    assert.ok(evidence.blobs[viewed.listSha256].includes(`class="run-date">${phase === 'after' ? 'Saved (local date): ' : ''}${localDate}</span>`));
  });
  const data = dataAt(imported);
  check(`${activeCase}: date header and table retain their declared meaning`, () => {
    if (control.format === 'ogzprime') {
      const expected = phase === 'after' ? control.expectedBounds : [data.trades[0].date, data.trades.at(-1).date];
      assert.deepStrictEqual([data.summary.startDate, data.summary.endDate], expected);
      assert.strictEqual(viewed.header, `${phase === 'after' ? 'Entry dates (UTC): ' : ''}${expected[0]} → ${expected[1]}`);
      assert.ok(evidence.blobs[viewed.tableSha256].includes(`<th>${phase === 'after' ? 'Entry date (UTC)' : 'Date'}</th>`));
      assert.deepStrictEqual(tableDays(viewed).map(row => [row[0], row[1]]), data.trades.map(trade => [String(trade.id), trade.entryTime.slice(0, 10)]));
    } else if (control.format === 'matrix') {
      assert.strictEqual(viewed.header, '1 configs'); assert.deepStrictEqual([data.summary.startDate, data.summary.endDate], ['—', '—']);
      assert.strictEqual(data.summary.totalFees, 0); assert.strictEqual(data.configs[0].fees, 4.5);
    } else {
      assert.strictEqual(viewed.header, '2026-01-06 → 2026-01-05');
      assert.ok(evidence.blobs[viewed.tableSha256].includes('<th>Date</th>'));
    }
    assert.strictEqual(reopened.header, viewed.header); assert.strictEqual(reopened.tableSha256, viewed.tableSha256);
  });
  return { observation, imported, viewed, reopened };
}

async function savedCase(phase, script, control, clockInput) {
  activeCase = `${phase}/${control.name}`;
  const browser = boot(script, control.storedEntries, [], { instant: Date.parse(clockInput.viewIso) });
  const observation = { phase, name: control.name, nature: control.nature, steps: [], startupOperations: operations(browser.operations), startup: snapshot(browser) };
  evidence.observations.push(observation); assert.strictEqual(browser.initializationError, null);
  const opened = await act(browser, observation, 'open-existing-save', () => openSaved(browser, control.key));
  const viewed = await act(browser, observation, 'existing-save-trades-tab', () => tradesTab(browser));
  check(`${activeCase}: old saved body is read without migration and labels follow available evidence`, () => {
    assert.strictEqual(evidence.blobs[opened.dataSha256], new Map(control.storedEntries).get(control.key));
    assert.strictEqual(viewed.dataSha256, opened.dataSha256); assert.deepStrictEqual(viewed.storage, observation.startup.storage);
    assert.ok([...observation.startupOperations, ...observation.steps.flatMap(step => step.operations)].every(op => op.method === 'getItem'));
    const known = control.name === 'existing-complete-native';
    assert.strictEqual(viewed.header, phase === 'after'
      ? known ? 'Entry dates (UTC): 2026-01-05 → 2026-01-06' : 'Stored dates: 2026-01-06 → 2026-01-05'
      : '2026-01-06 → 2026-01-05');
    const label = phase === 'after' ? known ? 'Entry date (UTC)' : 'Date (as stored)' : 'Date';
    assert.ok(evidence.blobs[viewed.tableSha256].includes(`<th>${label}</th>`));
    const data = dataAt(viewed);
    assert.deepStrictEqual([data.summary.startDate, data.summary.endDate], ['2026-01-06', '2026-01-05']);
    assert.deepStrictEqual(tableDays(viewed).map(row => [row[0], row[1]]), data.trades.map(trade => [String(trade.id), known ? trade.entryTime.slice(0, 10) : trade.date]));
  });
  return { observation, imported: opened, viewed };
}

async function main() {
  try {
    const identities = JSON.parse(read('identities.json')), inputsRaw = read('inputs.json'), inputs = JSON.parse(inputsRaw);
    assert.strictEqual(sha(inputsRaw), identities.inputCarrier.sha256);
    assert.strictEqual(sha(read('page-baseline.json')), identities.baselineCarrier.sha256);
    const pages = { before: JSON.parse(read('page-baseline.json')), after: fs.readFileSync('public/command-center.html', 'utf8') };
    assert.strictEqual(sha(pages.before), identities.baselinePageSha256); assert.strictEqual(sha(pages.after), identities.candidatePageSha256);
    for (const item of identities.imports) {
      const control = inputs.imports.find(control => control.name === item.name);
      assert.strictEqual(sha(control.csv), item.sha256); assert.strictEqual(Buffer.byteLength(control.csv), item.bytes);
    }
    assert.strictEqual(sha(inputs.existingNative.savedJson), identities.peerSavedJsonSha256);
    evidence.loaded = { identities, node: process.version, locale: Intl.DateTimeFormat().resolvedOptions(), clock: inputs.clock,
      pageHashes: Object.fromEntries(Object.entries(pages).map(([phase, page]) => [phase, { page: sha(page), inline: sha(inline(page)) }])) };
    const saved = [{ ...inputs.existingNative, name: 'existing-complete-native' }];
    for (const variant of inputs.legacyVariants) {
      const value = JSON.parse(inputs.existingNative.savedJson);
      if (variant.operation === 'delete') delete value.trades[0].entryTime;
      else value.trades[0].entryTime = variant.entryTime;
      saved.push({ name: variant.name, key: inputs.existingNative.key, nature: 'Explicit synthetic derivative of the exact existing save; only first trade entryTime changed/deleted.',
        storedEntries: inputs.existingNative.storedEntries.map(([key, body]) => [key, key === inputs.existingNative.key ? JSON.stringify(value) : body]) });
    }
    const results = { before: {}, after: {} };
    for (const phase of ['before', 'after']) {
      const script = inline(pages[phase]);
      for (const control of inputs.imports) results[phase][control.name] = await importedCase(phase, script, control, inputs.clock);
      for (const control of saved) results[phase][control.name] = await savedCase(phase, script, control, inputs.clock);
    }
    for (const name of Object.keys(results.before)) check(`${name}: entire data/schema/order and rendered metrics unchanged except new native summary bounds`, () => {
      const before = results.before[name], after = results.after[name];
      const a = dataAt(before.imported), b = dataAt(after.imported);
      const importedNative = inputs.imports.some(control => control.name === name && control.format === 'ogzprime');
      assert.deepStrictEqual(importedNative ? withoutBounds(b) : b, importedNative ? withoutBounds(a) : a);
      assert.strictEqual(before.imported.metricsSha256, after.imported.metricsSha256);
      assert.strictEqual(before.imported.overviewSha256, after.imported.overviewSha256);
      assert.deepStrictEqual(b.trades, a.trades); assert.deepStrictEqual(b.equityCurve, a.equityCurve);
      assert.strictEqual(evidence.blobs[after.viewed.tableSha256].replace('<th>Entry date (UTC)</th>', '<th>Date</th>').replace('<th>Date (as stored)</th>', '<th>Date</th>'), evidence.blobs[before.viewed.tableSha256]);
    });
    check('concrete retained numerical controls and interior extrema', () => {
      const genuine = dataAt(results.after['genuine-native'].imported);
      assert.strictEqual(genuine.summary.netPnL, 3.7121000000005893); assert.strictEqual(genuine.summary.totalFees, 4.5);
      assert.strictEqual(genuine.summary.finalBalance, 10003.712100000002); assert.deepStrictEqual(genuine.trades.map(trade => trade.id), [1, 2, 3, 4]);
      const close = dataAt(results.after['native-close-order'].imported);
      assert.strictEqual(close.summary.netPnL, 0.75); assert.strictEqual(close.summary.totalFees, 0.25); assert.strictEqual(close.summary.finalBalance, 10000.75);
      const interior = dataAt(results.after['native-interior-extrema'].imported);
      assert.deepStrictEqual(interior.trades.map(trade => trade.date), ['2026-01-06', '2026-01-04', '2026-01-07', '2026-01-05']);
      assert.strictEqual(interior.summary.netPnL, 1.5); assert.strictEqual(interior.summary.totalFees, 0.5); assert.strictEqual(interior.summary.finalBalance, 10001.5);
      assert.ok(interior.trades.every((trade, index, trades) => trade.entryTime < trade.exitTime && (!index || trades[index - 1].exitTime < trade.exitTime)));
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.deepStrictEqual(evidence.unhandledRejections, []);
  } catch (error) { evidence.failure = { case: activeCase, ...errorReceipt(error) }; process.exitCode = 1; }
  evidence.actualChildExit = process.exitCode || 0;
  process.stdout.write('NATIVE_DATE_DISPLAY_BEGIN\n' + JSON.stringify(evidence, null, 2) + '\nNATIVE_DATE_DISPLAY_END\n');
}
main();
