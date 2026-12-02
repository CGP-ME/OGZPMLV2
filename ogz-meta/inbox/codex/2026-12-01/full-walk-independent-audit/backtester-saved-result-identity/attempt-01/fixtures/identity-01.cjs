'use strict';
// Prepared only. Run after source release through scripts/test-isolated.py.
const fs = require('fs');
const path = require('path');
require(path.join(process.cwd(), 'test/helpers/require-isolation.cjs'))();
const vm = require('vm');
const assert = require('assert');
const crypto = require('crypto');
const { boot } = require('./browser-harness.cjs');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const clone = value => JSON.parse(JSON.stringify(value));
const CLOCK = 1700000000000, CATALOG = 'ogz-run-list';
const evidence = { observations: [], values: {}, storageStates: {}, checks: [], unhandledRejections: [], failure: null, actualChildExit: null };
let activeCase = null;
process.on('unhandledRejection', error => evidence.unhandledRejections.push({ case: activeCase, name: error?.name, message: String(error?.message ?? error), stack: error?.stack }));
const intern = value => { const hash = sha(value); evidence.values[hash] = value; return hash; };
const serializeError = error => ({ name: error.name, message: error.message, stack: error.stack });
const scripts = {}, results = {};
const snap = browser => {
  const entries = [...browser.values.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => [key, intern(value)]);
  const storageSha = sha(JSON.stringify(entries)); evidence.storageStates[storageSha] = entries;
  const dataJson = new vm.Script('JSON.stringify(state.data)').runInContext(browser.context);
  const saved = clone(new vm.Script('state.savedRuns').runInContext(browser.context));
  const html = browser.get('runs-list').innerHTML;
  return {
    storageSha, dataSha: intern(dataJson), catalogKeys: saved.map(row => row.key),
    renderedKeys: [...html.matchAll(/class="run-item" data-key="([^"]*)"/g)].map(match => match[1]),
    listHtmlSha: sha(html), status: browser.get('storage-status').textContent,
    statusDisplay: browser.get('storage-status').style.display ?? null,
    sourceLabel: browser.get('source').textContent, dateRangeLabel: browser.get('date-range').textContent,
    footerTimestamp: browser.get('timestamp').textContent,
    landingDisplay: browser.get('landing').style.display ?? null,
    dashboardDisplay: browser.get('dashboard').style.display ?? null,
    savedRunsDisplay: browser.get('saved-runs').style.display ?? null,
    handlers: { drop: typeof browser.get('dropzone').handlers.drop === 'function', list: typeof browser.get('runs-list').handlers.click === 'function', back: typeof browser.get('back-btn').handlers.click === 'function' },
    pendingFaults: clone(browser.faults),
  };
};
const operations = items => items.map(item => {
  const { value, ...rest } = item;
  return { ...rest, ...(Object.prototype.hasOwnProperty.call(item, 'value') ? value === null ? { value: null } : { valueSha: intern(value) } : {}) };
});
function start(version, name, stored = [], clock = CLOCK, existing) {
  const observation = existing || { version, name, steps: [], boots: [] };
  if (!existing) evidence.observations.push(observation);
  activeCase = version + '/' + name;
  const browser = boot(scripts[version], stored, [], clock);
  observation.boots.push({ clockMillis: clock, initializationError: browser.initializationError });
  observation.steps.push({ name: 'startup-' + observation.boots.length, operations: operations(browser.operations), ...snap(browser) });
  return { browser, observation };
}
async function act(run, name, kind, value) {
  const { browser, observation } = run, offset = browser.operations.length, readOffset = browser.reads.length;
  let invoked = false, unavailable = null, callbackError = null;
  try {
    if (kind === 'import') {
      const handler = browser.get('dropzone').handlers.drop;
      if (!handler || browser.get('landing').style.display === 'none') unavailable = 'Import is not available in the visible landing view.';
      else { invoked = true; handler({ preventDefault() {}, dataTransfer: { files: [{ name: value.name, csv: value.csv }] } }); }
    } else if (kind === 'back') {
      const handler = browser.get('back-btn').handlers.click;
      if (!handler || browser.get('dashboard').style.display !== 'block') unavailable = 'Back is not available.';
      else { invoked = true; handler(); }
    } else {
      const handler = browser.get('runs-list').handlers.click;
      const present = browser.get('runs-list').innerHTML.includes('data-key="' + value + '"');
      if (!handler || !present || browser.get('landing').style.display === 'none' || browser.get('saved-runs').style.display === 'none') unavailable = 'Selected row is not available.';
      else {
        invoked = true;
        handler({ stopPropagation() {}, target: { closest: selector => selector === (kind === 'delete' ? '.run-delete' : '.run-item') ? { dataset: { key: value } } : null } });
      }
    }
  } catch (error) { callbackError = serializeError(error); }
  await new Promise(resolve => setImmediate(resolve));
  const step = { name, kind, key: kind === 'open' || kind === 'delete' ? value : null, invoked, unavailable, callbackError, fileReads: browser.reads.slice(readOffset), operations: operations(browser.operations.slice(offset)), ...snap(browser) };
  observation.steps.push(step);
  return step;
}
const storeAt = step => new Map(evidence.storageStates[step.storageSha].map(([key, valueSha]) => [key, evidence.values[valueSha]]));
const stepAt = (run, name) => run.observation.steps.find(step => step.name === name);
const bodyKey = step => step.operations.find(op => op.method === 'setItem' && op.key !== CATALOG && op.ok)?.key ?? null;
const mutations = step => step.operations.filter(op => op.method !== 'getItem');
const dataAt = step => evidence.values[step.dataSha];
const check = (name, inspect) => {
  try { inspect(); evidence.checks.push({ name, ok: true }); }
  catch (error) { evidence.checks.push({ name, ok: false, error: serializeError(error) }); }
};
function inline(html) {
  const matches = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter(match => !/\bsrc\s*=/.test(match[1]));
  assert.strictEqual(matches.length, 1); return matches[0][2];
}
async function main() {
  // release.json and the two page snapshots intentionally do not exist in this prepared packet.
  const release = JSON.parse(read('release.json'));
  const inputs = JSON.parse(read('csv-inputs.json'));
  assert.strictEqual(sha(read('csv-inputs.json')), release.inputCarrierSha256);
  assert.strictEqual(sha(inputs['native.csv']), '1e74ac88a3fbb92625315d9a0c5a49aadd7d9016010e4a6be18c26d65b11bde6');
  assert.strictEqual(sha(inputs['matrix.csv']), '9133721b673a4a5f542d20ad84eae32aaa64a51029d8582597647fe409326c37');
  evidence.identities = release; evidence.completeInlineScriptSha256 = {};
  for (const version of ['before', 'after']) {
    const html = read(version + '.html'); assert.strictEqual(sha(html), release[version].sha256);
    assert.strictEqual(typeof release[version].gitRef, 'string');
    scripts[version] = inline(html); evidence.completeInlineScriptSha256[version] = sha(scripts[version]);
  }
  assert.strictEqual(sha(fs.readFileSync(path.join(process.cwd(), 'public/command-center.html'))), release.after.sha256);
  const csv = name => ({ name: name + '.csv', csv: inputs[name + '.csv'] });
  for (const version of ['before', 'after']) {
    const controls = {};
    for (const name of ['native', 'matrix']) {
      const run = start(version, 'control-' + name);
      const imported = await act(run, 'import', 'import', csv(name));
      controls[name] = { run, key: bodyKey(imported), body: dataAt(imported), stored: [...storeAt(imported)] };
      await act(run, 'back', 'back'); await act(run, 'reopen', 'open', controls[name].key);
      results[version + '/control-' + name] = run;
    }
    results[version + '/controls'] = controls;
    const repeated = start(version, 'repeated-clock');
    const first = await act(repeated, 'native-import', 'import', csv('native'));
    const firstKey = bodyKey(first); await act(repeated, 'back-1', 'back');
    const second = await act(repeated, 'matrix-import', 'import', csv('matrix'));
    const secondKey = bodyKey(second); await act(repeated, 'back-2', 'back');
    await act(repeated, 'native-open', 'open', firstKey); await act(repeated, 'back-3', 'back');
    await act(repeated, 'matrix-open', 'open', secondKey); await act(repeated, 'back-4', 'back');
    await act(repeated, 'native-delete', 'delete', firstKey);
    await act(repeated, 'survivor-open', 'open', secondKey); await act(repeated, 'back-5', 'back');
    await act(repeated, 'matrix-delete', 'delete', secondKey);
    repeated.observation.keys = { firstKey, secondKey }; results[version + '/repeated-clock'] = repeated;

    const seed = new Map(controls.native.stored), rows = JSON.parse(seed.get(CATALOG));
    const catalogOnly = 'run:' + CLOCK + ':1', bodyOnly = 'run:' + CLOCK + ':2';
    rows.push({ ...rows[0], key: catalogOnly });
    seed.set(CATALOG, JSON.stringify(rows)); seed.set(bodyOnly, controls.matrix.body);
    const occupied = start(version, 'occupied-reload', [...seed]);
    occupied.observation.syntheticSeed = { fromControl: 'control-native/import', catalogOnly, bodyOnly, bodyOnlyFromControl: 'control-matrix/import' };
    const firstReload = await act(occupied, 'matrix-import', 'import', csv('matrix'));
    const reloadMatrixKey = bodyKey(firstReload);
    const reloaded = start(version, 'occupied-reload', [...storeAt(firstReload)], CLOCK, occupied.observation);
    const secondReload = await act(reloaded, 'native-import-after-reload', 'import', csv('native'));
    const reloadNativeKey = bodyKey(secondReload);
    await act(reloaded, 'back-1', 'back'); await act(reloaded, 'matrix-open', 'open', reloadMatrixKey);
    await act(reloaded, 'back-2', 'back'); await act(reloaded, 'native-open', 'open', reloadNativeKey);
    await act(reloaded, 'back-3', 'back'); await act(reloaded, 'matrix-delete', 'delete', reloadMatrixKey);
    await act(reloaded, 'survivor-open', 'open', reloadNativeKey); await act(reloaded, 'back-4', 'back');
    await act(reloaded, 'native-delete', 'delete', reloadNativeKey);
    reloaded.observation.keys = { firstKey: reloadMatrixKey, secondKey: reloadNativeKey };
    results[version + '/occupied-reload'] = reloaded;

    const failed = start(version, 'lookup-failure', controls.native.stored);
    failed.browser.armFault({ method: 'getItem', keyPrefix: 'run:', occurrence: 1, message: 'synthetic identity lookup failure' });
    await act(failed, 'matrix-import', 'import', csv('matrix'));
    await act(failed, 'back', 'back');
    results[version + '/lookup-failure'] = failed;
    const unused = start(version, 'unused-clock', controls.native.stored, CLOCK + 1000);
    const fresh = await act(unused, 'matrix-import', 'import', csv('matrix'));
    unused.observation.key = bodyKey(fresh);
    await act(unused, 'back', 'back'); await act(unused, 'reopen', 'open', unused.observation.key);
    await act(unused, 'back-2', 'back'); await act(unused, 'delete', 'delete', unused.observation.key);
    results[version + '/unused-clock'] = unused;
  }
  const after = name => results['after/' + name], before = name => results['before/' + name];
  check('distinct native/Matrix payloads and unchanged controls', () => {
    assert.notStrictEqual(after('controls').native.body, after('controls').matrix.body);
    for (const name of ['native', 'matrix']) {
      assert.notStrictEqual(after('controls')[name].body, 'null');
      assert.strictEqual(after('controls')[name].body, before('controls')[name].body);
      assert.strictEqual(dataAt(stepAt(after('control-' + name), 'reopen')), after('controls')[name].body);
      assert.strictEqual(after('controls')[name].key, 'run:' + CLOCK);
    }
  });
  check('before repeated clock demonstrates aliasing with distinct actual imports', () => {
    const run = before('repeated-clock'), { firstKey, secondKey } = run.observation.keys;
    assert.strictEqual(firstKey, secondKey);
    assert.strictEqual(storeAt(stepAt(run, 'matrix-import')).get(firstKey), before('controls').matrix.body);
    assert.strictEqual(dataAt(stepAt(run, 'native-open')), before('controls').matrix.body);
  });
  for (const name of ['repeated-clock', 'occupied-reload']) check(name + ': independent identity, reopen and selected deletion', () => {
    const run = after(name), { firstKey, secondKey } = run.observation.keys;
    assert(firstKey && secondKey); assert.notStrictEqual(firstKey, secondKey);
    assert.strictEqual(dataAt(stepAt(run, 'native-open')), after('controls').native.body);
    assert.strictEqual(dataAt(stepAt(run, 'matrix-open')), after('controls').matrix.body);
    const lastDelete = stepAt(run, name === 'repeated-clock' ? 'matrix-delete' : 'native-delete');
    if (name === 'repeated-clock') {
      const retained = storeAt(stepAt(run, 'native-delete'));
      assert(!retained.has(firstKey)); assert.strictEqual(retained.get(secondKey), after('controls').matrix.body);
      assert.deepStrictEqual(JSON.parse(storeAt(lastDelete).get(CATALOG)), []);
      assert.strictEqual(storeAt(lastDelete).size, 1);
      assert.strictEqual(dataAt(stepAt(run, 'survivor-open')), after('controls').matrix.body);
    } else {
      const initial = storeAt(stepAt(run, 'startup-1'));
      assert(!initial.has(firstKey) && !initial.has(secondKey));
      const keys = new Set(JSON.parse(initial.get(CATALOG)).map(row => row.key));
      assert(!keys.has(firstKey) && !keys.has(secondKey));
      for (const [key, value] of initial) if (key !== CATALOG) {
        assert.strictEqual(storeAt(stepAt(run, 'matrix-import')).get(key), value);
        assert.strictEqual(storeAt(stepAt(run, 'native-import-after-reload')).get(key), value);
      }
      assert(!storeAt(stepAt(run, 'matrix-delete')).has(firstKey));
      assert.strictEqual(dataAt(stepAt(run, 'survivor-open')), after('controls').native.body);
      assert.deepStrictEqual([...storeAt(lastDelete)].sort(), [...initial].sort());
    }
  });
  check('lookup failure consumes the injected fault without any write', () => {
    const run = after('lookup-failure'), imported = stepAt(run, 'matrix-import');
    assert.strictEqual(imported.storageSha, stepAt(run, 'startup-1').storageSha);
    assert.deepStrictEqual(mutations(imported), []); assert.strictEqual(imported.pendingFaults.length, 0);
    assert(imported.status.includes('synthetic identity lookup failure'));
    assert.strictEqual(imported.statusDisplay, 'block'); assert.strictEqual(imported.dashboardDisplay, 'block');
    assert.strictEqual(dataAt(imported), after('controls').matrix.body);
  });
  check('normal unused key and selected deletion retain prior state', () => {
    for (const version of ['before', 'after']) {
      const run = results[version + '/unused-clock'];
      assert.strictEqual(run.observation.key, 'run:' + (CLOCK + 1000));
      assert.strictEqual(dataAt(stepAt(run, 'reopen')), results[version + '/controls'].matrix.body);
      assert.strictEqual(stepAt(run, 'startup-1').storageSha, stepAt(run, 'delete').storageSha);
    }
  });
  check('candidate callbacks are all reachable and do not escape', () => {
    for (const obs of evidence.observations.filter(item => item.version === 'after')) {
      for (const item of obs.boots) assert.strictEqual(item.initializationError, null);
      for (const step of obs.steps) if (step.kind) {
        assert(step.invoked, obs.name + '/' + step.name); assert.strictEqual(step.callbackError, null);
      }
    }
    assert(!evidence.unhandledRejections.some(error => error.case.startsWith('after/')));
  });
}
(async () => {
  try { await main(); }
  catch (error) { evidence.failure = serializeError(error); }
  const failedChecks = evidence.checks.filter(check => !check.ok);
  evidence.actualChildExit = evidence.failure || failedChecks.length ? 1 : 0;
  process.stdout.write('SAVED_IDENTITY_BEGIN\n' + JSON.stringify(evidence, null, 2) + '\nSAVED_IDENTITY_END\n');
  process.exitCode = evidence.actualChildExit;
})();
