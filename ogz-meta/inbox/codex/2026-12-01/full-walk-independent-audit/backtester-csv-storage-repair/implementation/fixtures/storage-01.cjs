'use strict';
// Run only with scripts/test-isolated.py. Faults belong solely to synthetic browser I/O.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), crypto = require('crypto');
const { boot } = require('./browser-harness.cjs');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const clone = value => JSON.parse(JSON.stringify(value));
const errorReceipt = error => ({ name: error?.name, message: error?.message ?? String(error), stack: error?.stack });
const evidence = { observations: [], storageSnapshots: {}, dataSnapshots: {}, checks: [], unhandledRejections: [], failure: null, actualChildExit: null };
const check = (name, fn) => { fn(); evidence.checks.push(name); };
let activeCase = null;
process.on('unhandledRejection', error => evidence.unhandledRejections.push({ case: activeCase, ...errorReceipt(error) }));
const catalogKey = 'ogz-run-list', scripts = {}, results = {};
const fault = (method, key, name, occurrence = 1) => ({ method, key, message: `synthetic ${name}`, occurrence });

function inline(html) {
  const matches = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter(match => !/\bsrc\s*=/.test(match[1]));
  assert.strictEqual(matches.length, 1); return matches[0][2];
}

function snapshot(browser) {
  const stored = [...browser.values].sort(([a], [b]) => a.localeCompare(b));
  const storageSha = sha(JSON.stringify(stored)); evidence.storageSnapshots[storageSha] = stored;
  const dataJson = new vm.Script('JSON.stringify(state.data)').runInContext(browser.context);
  const dataSha = sha(dataJson); evidence.dataSnapshots[dataSha] = dataJson;
  return {
    storageSha, dataSha, listHtml: browser.get('runs-list').innerHTML,
    savedRuns: clone(new vm.Script('state.savedRuns').runInContext(browser.context)),
    statusText: browser.get('storage-status').textContent, statusDisplay: browser.get('storage-status').style.display ?? null,
    landingDisplay: browser.get('landing').style.display ?? null, dashboardDisplay: browser.get('dashboard').style.display ?? null,
    savedRunsDisplay: browser.get('saved-runs').style.display ?? null,
    metricsHtmlSha256: sha(browser.get('metrics').innerHTML),
    handlers: { drop: !!browser.get('dropzone').handlers.drop, list: !!browser.get('runs-list').handlers.click, back: !!browser.get('back-btn').handlers.click },
    pendingFaults: clone(browser.faults),
  };
}

async function act(browser, observation, name, kind, argument) {
  const offset = browser.operations.length;
  let callbackError = null, invoked = false, unavailable = null;
  try {
    if (kind === 'import') {
      const handler = browser.get('dropzone').handlers.drop;
      if (handler) { invoked = true; handler({ preventDefault() {}, dataTransfer: { files: [{ name: 'matrix.csv', csv: argument }] } }); }
      else unavailable = 'Drop handler was not installed.';
    } else if (kind === 'back') {
      const handler = browser.get('back-btn').handlers.click;
      if (handler && browser.get('dashboard').style.display === 'block') { invoked = true; handler(); }
      else unavailable = 'Back is not available in the current view.';
    } else {
      const handler = browser.get('runs-list').handlers.click;
      const listed = browser.get('runs-list').innerHTML.includes(`data-key="${argument}"`);
      if (handler && listed && browser.get('landing').style.display !== 'none' && browser.get('saved-runs').style.display !== 'none') {
        invoked = true;
        handler({ stopPropagation() {}, target: { closest: selector =>
          selector === (kind === 'delete' ? '.run-delete' : '.run-item') ? { dataset: { key: argument } } : null } });
      } else unavailable = 'Selected row is not available on the visible landing list.';
    }
  } catch (error) { callbackError = errorReceipt(error); }
  await new Promise(resolve => setImmediate(resolve));
  const step = { name, kind, key: kind === 'open' || kind === 'delete' ? argument : undefined,
    invoked, unavailable, callbackError, operations: clone(browser.operations.slice(offset)), ...snapshot(browser) };
  observation.steps.push(step); return step;
}

const storedAt = step => new Map(evidence.storageSnapshots[step.storageSha]);
const dataAt = step => evidence.dataSnapshots[step.dataSha];
const mutations = step => step.operations.filter(operation => operation.method !== 'getItem');
const stepAt = (observation, name) => observation.steps.find(step => step.name === name);

async function main() {
  const identities = JSON.parse(read('identities.json')), inputs = JSON.parse(read('inputs.json'));
  const pages = { before: read('baseline.html'), after: read('candidate.html') };
  check('pinned source, input carrier, original CSV and exact prior saved records', () => {
    assert.strictEqual(sha(pages.before), identities.baselinePageSha256);
    assert.strictEqual(sha(pages.after), identities.candidatePageSha256);
    assert.strictEqual(sha(fs.readFileSync('public/command-center.html')), identities.candidatePageSha256);
    assert.strictEqual(sha(read('inputs.json')), identities.inputCarrier.sha256);
    assert.strictEqual(sha(inputs.genuineCsv), identities.genuineCsvOriginal.sha256);
    for (const record of inputs.records) assert.strictEqual(sha(record.savedJson), identities.recordSources.find(source => source.name === record.observation).savedJsonSha256);
    const status = pages.after.indexOf('id="storage-status"');
    assert(status > pages.after.indexOf('<body>') && status < pages.after.indexOf('id="landing"'));
    assert(status < pages.after.indexOf('id="dashboard"'));
  });
  for (const version of ['before', 'after']) scripts[version] = inline(pages[version]);
  evidence.identities = identities;
  evidence.completeInlineScriptSha256 = Object.fromEntries(Object.entries(scripts).map(([version, source]) => [version, sha(source)]));
  const seed = [[catalogKey, JSON.stringify(inputs.records.map(record => record.entry))], ...inputs.records.map(record => [record.entry.key, record.savedJson])];
  const selected = inputs.records[0].entry.key, survivor = inputs.records[1].entry.key, expectedData = inputs.records[0].savedJson;
  const names = ['normal-empty', 'normal-seeded', 'catalog-read', 'catalog-json', 'catalog-shape', 'result-write', 'catalog-write', 'save-refresh',
    'reopen-read', 'reopen-missing', 'reopen-json', 'delete-read', 'delete-remove', 'delete-write', 'delete-refresh'];
  for (const name of names) for (const version of ['before', 'after']) {
    activeCase = `${version}/${name}`;
    let initial = new Map(name === 'normal-empty' ? [] : seed), target = selected;
    if (name === 'catalog-json') initial.set(catalogKey, '{');
    if (name === 'catalog-shape') initial.set(catalogKey, '{}');
    if (name === 'reopen-json') initial.set(selected, '{');
    if (name === 'reopen-missing') {
      const source = results['before/result-write'];
      initial = storedAt(stepAt(source, 'import')); target = source.newKey;
      assert(!initial.has(target)); assert(JSON.parse(initial.get(catalogKey)).some(row => row.key === target));
    }
    const initialFaults = name === 'catalog-read' ? [fault('getItem', catalogKey, 'startup catalog read')] : [];
    const browser = boot(scripts[version], [...initial], initialFaults);
    const observation = { version, name, target, initializationError: browser.initializationError,
      steps: [{ name: 'startup', operations: clone(browser.operations), ...snapshot(browser) }] };
    evidence.observations.push(observation); results[activeCase] = observation;
    if (name.startsWith('reopen-')) {
      if (name === 'reopen-read') browser.armFault(fault('getItem', target, 'selected record read'));
      await act(browser, observation, 'selected-open', 'open', target);
      await act(browser, observation, 'survivor-open', 'open', survivor);
    } else if (name.startsWith('delete-')) {
      if (name === 'delete-read') browser.armFault(fault('getItem', catalogKey, 'delete catalog read'));
      if (name === 'delete-remove') browser.armFault(fault('removeItem', target, 'selected removal'));
      if (name === 'delete-write') browser.armFault(fault('setItem', catalogKey, 'delete catalog publication'));
      if (name === 'delete-refresh') browser.armFault(fault('getItem', catalogKey, 'delete refresh', 2));
      await act(browser, observation, 'selected-delete', 'delete', target);
      await act(browser, observation, 'survivor-open', 'open', survivor);
    } else {
      if (name === 'catalog-read') browser.armFault(fault('getItem', catalogKey, 'import catalog read'));
      if (name === 'result-write') browser.armFault({ method: 'setItem', keyPrefix: 'run:', message: 'synthetic result body write', occurrence: 1 });
      if (name === 'catalog-write') browser.armFault(fault('setItem', catalogKey, 'save catalog publication'));
      if (name === 'save-refresh') browser.armFault(fault('getItem', catalogKey, 'save refresh', 2));
      const imported = await act(browser, observation, 'import', 'import', inputs.genuineCsv);
      observation.newKey = mutations(imported).find(operation => operation.method === 'setItem' && operation.key.startsWith('run:'))?.key;
      await act(browser, observation, 'back', 'back');
      if (name.startsWith('normal-')) {
        await act(browser, observation, 'new-open', 'open', observation.newKey);
        if (name === 'normal-seeded') {
          await act(browser, observation, 'back-before-delete', 'back');
          await act(browser, observation, 'new-delete', 'delete', observation.newKey);
          await act(browser, observation, 'survivor-open', 'open', survivor);
        }
      }
    }
    observation.fileReaderReads = clone(browser.reads);
  }
  for (const name of names) check(`${name}: candidate callbacks, visible outcomes and unchanged unselected data`, () => {
    const after = results[`after/${name}`], startup = stepAt(after, 'startup');
    assert.strictEqual(after.initializationError, null);
    assert.deepStrictEqual(startup.handlers, { drop: true, list: true, back: true });
    for (const step of after.steps.slice(1)) {
      assert.strictEqual(step.callbackError, null);
      if (step.statusText) assert.strictEqual(step.statusDisplay, 'block');
    }
    assert.strictEqual(after.steps.at(-1).pendingFaults.length, 0);
    if (name !== 'normal-empty') for (const step of after.steps) assert.strictEqual(storedAt(step).get(survivor), inputs.records[1].savedJson);
    assert(!evidence.unhandledRejections.some(error => error.case === `after/${name}`));
    const survivorOpen = stepAt(after, 'survivor-open');
    if (survivorOpen) { assert.strictEqual(survivorOpen.invoked, true); assert.strictEqual(dataAt(survivorOpen), expectedData); }
    const imported = stepAt(after, 'import');
    if (imported) {
      assert.strictEqual(imported.invoked, true); assert.strictEqual(dataAt(imported), expectedData);
      assert.strictEqual(imported.dashboardDisplay, 'block'); assert.strictEqual(imported.statusDisplay, 'block');
      const back = stepAt(after, 'back'); assert.strictEqual(back.landingDisplay, 'block');
      assert.strictEqual(back.statusDisplay, 'block'); assert.strictEqual(back.statusText, imported.statusText);
      assert.strictEqual(imported.metricsHtmlSha256, stepAt(results['before/normal-empty'], 'import').metricsHtmlSha256);
    }
  });
  check('successful body/list publication, same-page list/reopen and selected deletion preserve valid data', () => {
    assert.strictEqual(dataAt(stepAt(results['before/normal-empty'], 'import')), expectedData);
    for (const name of ['normal-empty', 'normal-seeded']) {
      const after = results[`after/${name}`], imported = stepAt(after, 'import'), key = after.newKey;
      assert.deepStrictEqual(mutations(imported).map(operation => [operation.method, operation.key]), [['setItem', key], ['setItem', catalogKey]]);
      assert.strictEqual(storedAt(imported).get(key), expectedData);
      assert(imported.listHtml.includes(`data-key="${key}"`)); assert.strictEqual(imported.statusText, 'Result saved in this browser.');
      assert.strictEqual(stepAt(after, 'new-open').invoked, true); assert.strictEqual(dataAt(stepAt(after, 'new-open')), expectedData);
      assert.strictEqual(stepAt(results[`before/${name}`], 'new-open').invoked, false, 'Baseline list remains stale.');
    }
    const after = results['after/normal-seeded'], deleted = stepAt(after, 'new-delete');
    assert.strictEqual(deleted.invoked, true); assert(!storedAt(deleted).has(after.newKey));
    assert.deepStrictEqual(JSON.parse(storedAt(deleted).get(catalogKey)), inputs.records.map(record => record.entry));
    assert.strictEqual(storedAt(deleted).get(selected), inputs.records[0].savedJson);
    assert.strictEqual(deleted.statusText, 'Saved run deleted.'); assert.strictEqual(stepAt(after, 'survivor-open').invoked, true);
  });
  check('catalog read/JSON/container failures retain storage and leave actual import handlers usable', () => {
    for (const name of ['catalog-read', 'catalog-json', 'catalog-shape']) {
      const after = results[`after/${name}`], startup = stepAt(after, 'startup'), imported = stepAt(after, 'import');
      assert.strictEqual(imported.storageSha, startup.storageSha); assert.strictEqual(mutations(imported).length, 0);
      assert(imported.statusText.startsWith('Import completed, but this result was not saved.'));
      assert.strictEqual(startup.statusDisplay, 'block'); assert(startup.statusText.includes('Saved Runs could not be loaded.'));
    }
    assert(stepAt(results['after/catalog-read'], 'import').statusText.includes('synthetic import catalog read'));
    for (const name of ['catalog-json', 'catalog-shape']) assert(results[`before/${name}`].initializationError);
  });
  check('failed body write never publishes; failed catalog publication reports retained body accurately', () => {
    const body = stepAt(results['after/result-write'], 'import');
    assert.strictEqual(mutations(body).length, 1); assert.strictEqual(mutations(body)[0].ok, false);
    assert.strictEqual(body.storageSha, stepAt(results['after/result-write'], 'startup').storageSha);
    assert(body.statusText.includes('synthetic result body write'));
    const partial = results['after/catalog-write'], written = stepAt(partial, 'import');
    assert.strictEqual(storedAt(written).get(partial.newKey), expectedData);
    assert.strictEqual(storedAt(written).get(catalogKey), new Map(seed).get(catalogKey));
    assert(written.statusText.startsWith('Result data was written, but Saved Runs was not updated.'));
    assert(written.statusText.includes('synthetic save catalog publication'));
  });
  check('reopen read/missing/parse failures do not mutate storage and another saved result remains usable', () => {
    const prefixes = { 'reopen-read': 'Saved run could not be read.', 'reopen-missing': 'Saved run data is missing;', 'reopen-json': 'Saved run could not be parsed.' };
    for (const [name, prefix] of Object.entries(prefixes)) {
      const after = results[`after/${name}`], opened = stepAt(after, 'selected-open');
      assert.strictEqual(opened.invoked, true); assert.strictEqual(dataAt(opened), 'null');
      assert.strictEqual(opened.storageSha, stepAt(after, 'startup').storageSha);
      assert(opened.statusText.startsWith(prefix)); assert.strictEqual(opened.statusDisplay, 'block');
      assert.strictEqual(stepAt(after, 'survivor-open').invoked, true); assert.strictEqual(dataAt(stepAt(after, 'survivor-open')), expectedData);
    }
  });
  check('explicit delete stops after failed read/removal and discloses publication partial completion', () => {
    for (const name of ['delete-read', 'delete-remove']) {
      const after = results[`after/${name}`], deleted = stepAt(after, 'selected-delete');
      assert.strictEqual(deleted.storageSha, stepAt(after, 'startup').storageSha);
      assert(deleted.statusText.startsWith('Saved run was not deleted.'));
      assert.strictEqual(mutations(deleted).filter(operation => operation.method === 'setItem').length, 0);
      if (name === 'delete-read') assert.strictEqual(mutations(deleted).length, 0);
    }
    const deleted = stepAt(results['after/delete-write'], 'selected-delete');
    assert(!storedAt(deleted).has(selected)); assert.strictEqual(storedAt(deleted).get(catalogKey), new Map(seed).get(catalogKey));
    assert(deleted.statusText.startsWith('Result data was removed, but Saved Runs was not updated.'));
    assert(deleted.statusText.includes('synthetic delete catalog publication'));
  });
  check('post-success refresh failures keep last rendered list and distinguish the completed mutation', () => {
    for (const [name, action, prefix] of [['save-refresh', 'import', 'Result saved, but'], ['delete-refresh', 'selected-delete', 'Saved run deleted, but']]) {
      const after = results[`after/${name}`], step = stepAt(after, action);
      assert(step.statusText.startsWith(prefix)); assert(step.statusText.includes('synthetic'));
      assert.strictEqual(step.listHtml, stepAt(after, 'startup').listHtml);
      assert(mutations(step).every(operation => operation.ok));
    }
    const saved = results['after/save-refresh']; assert.strictEqual(storedAt(stepAt(saved, 'import')).get(saved.newKey), expectedData);
    const deleted = stepAt(results['after/delete-refresh'], 'selected-delete');
    assert(!storedAt(deleted).has(selected)); assert(!JSON.parse(storedAt(deleted).get(catalogKey)).some(row => row.key === selected));
  });
}

main().catch(error => { evidence.failure = errorReceipt(error); }).then(() => {
  evidence.actualChildExit = evidence.failure ? 1 : 0;
  process.stdout.write(`CSV_STORAGE_BEGIN\n${JSON.stringify(evidence, null, 2)}\nCSV_STORAGE_END\n`);
  process.exitCode = evidence.actualChildExit;
});
