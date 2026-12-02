'use strict';
// Mandatory isolated launcher only. Complete page functions and results remain unchanged.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const crypto = require('crypto');
const { boot, inspect, reopen } = require('./browser-harness.cjs');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const clone = value => JSON.parse(JSON.stringify(value));
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const fields = ['coverageMode', 'datasetSha256', 'configurationNameMeaning', 'lockedStopLossMeaning', 'stopLossMeaning'];
const evidence = { observations: [], checks: [], oldSavedRecord: null, failure: null, actualChildExit: null };
const check = (name, fn) => { fn(); evidence.checks.push(name); };
const scripts = {};

function pageScript(html) {
  const inline = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]
    .filter(match => !/\bsrc\s*=/.test(match[1]));
  assert.strictEqual(inline.length, 1);
  return inline[0][2];
}

function renderReceipt(view, parameters) {
  return {
    hashes: Object.fromEntries(['metricsHtml', 'overviewHtml', 'tradesHtml', 'analysisHtml'].map(key =>
      [key, { sha256: sha(view[key]), bytes: Buffer.byteLength(view[key]) }])),
    panelTitles: Array.from(view.overviewHtml.matchAll(/<div class="panel-title">([^<]*)<\/div>/g), match => match[1]),
    parameters: parameters.map(parameter => ({ ...parameter,
      overviewOccurrences: view.overviewHtml.split(parameter.html).length - 1,
      leaderboardOccurrences: view.tradesHtml.split(parameter.html).length - 1,
    })),
  };
}

function importCase(version, input) {
  const browser = boot(scripts[version]);
  browser.context.fixtureCsv = input.csv;
  const parsed = new vm.Script('parseCSV(fixtureCsv)').runInContext(browser.context);
  let callbackError = null;
  try {
    browser.get('dropzone').handlers.drop({ preventDefault() {},
      dataTransfer: { files: [{ name: `${input.name}.csv`, csv: input.csv }] } });
  } catch (error) { callbackError = { name: error.name, message: error.message, stack: error.stack }; }
  const view = inspect(browser), stored = [...browser.values];
  const runs = JSON.parse(browser.values.get('ogz-run-list') || '[]'), latest = runs.at(-1);
  const savedJson = latest ? browser.values.get(latest.key) : null;
  const parameters = view.data ? clone(new vm.Script('state.data.configs.map(config => ({ text: matrixParameterText(config), html: matrixParameterHtml(config) }))').runInContext(browser.context)) : [];
  const reopened = latest ? reopen(scripts[version], stored, latest.key) : null;
  const observation = {
    version, name: input.name, basis: input.basis, inputSha256: sha(input.csv), inputBytes: Buffer.byteLength(input.csv),
    parsed: clone(parsed), nullPrototypeRows: parsed.rows?.every(row => Object.getPrototypeOf(row) === null),
    callbackError, fileReaderReads: browser.reads, visibleError: view.formatInfoText,
    data: clone(view.data), savedJson, savedRunList: runs,
    writes: browser.operations.filter(op => op.method === 'setItem').length,
    render: renderReceipt(view, parameters),
    reopenMatchesSaved: reopened ? JSON.stringify(reopened.data) === savedJson : null,
    reopenDataSha256: reopened ? sha(JSON.stringify(reopened.data)) : null,
    reopenStorageWrites: reopened ? reopened.storageOperations.filter(op => op.method !== 'getItem').length : null,
    reopenRender: reopened ? renderReceipt(reopened, parameters) : null,
  };
  evidence.observations.push(observation);
  return { observation, view, stored, latest };
}

function priorData(data) {
  const result = clone(data);
  for (const config of result.configs) for (const field of fields) delete config[field];
  delete result.summary.bestParams;
  return result;
}

try {
  const identities = JSON.parse(read('identities.json'));
  const inputs = JSON.parse(read('csv-inputs.json')).cases;
  const baseline = read('baseline.html'), candidate = read('candidate.html');
  check('exact complete-page, JSON carrier, harness and supplied CSV identities', () => {
    assert.strictEqual(sha(baseline), identities.baselinePageSha256);
    assert.strictEqual(sha(candidate), identities.candidatePageSha256);
    assert.strictEqual(sha(fs.readFileSync('public/command-center.html')), identities.candidatePageSha256);
    assert.strictEqual(sha(read('csv-inputs.json')), identities.csvCarrier.sha256);
    assert.strictEqual(sha(read('browser-harness.cjs')), identities.harnessOriginal.sha256);
    for (const input of inputs) assert.strictEqual(sha(input.csv), identities.cases.find(item => item.name === input.name).sha256);
    assert.strictEqual(sha(inputs.find(input => input.name === 'genuine').csv), identities.genuineMatrixOriginal.sha256);
  });
  scripts.before = pageScript(baseline); scripts.after = pageScript(candidate);
  evidence.identities = identities;
  evidence.completeInlineScriptSha256 = Object.fromEntries(Object.entries(scripts).map(([key, value]) => [key, sha(value)]));
  const results = {};
  for (const input of inputs) {
    const before = importCase('before', input), after = importCase('after', input);
    results[input.name] = { before, after };
    check(`${input.name}: exact per-row provenance, previous metrics/order, real callback/save/reopen`, () => {
      const old = before.observation, actual = after.observation;
      assert.strictEqual(old.callbackError, null); assert.strictEqual(actual.callbackError, null);
      assert.strictEqual(actual.parsed.format, 'matrix'); assert.strictEqual(actual.nullPrototypeRows, true);
      assert.deepStrictEqual(actual.parsed, old.parsed);
      assert.deepStrictEqual(priorData(actual.data), priorData(old.data));
      assert.strictEqual(after.view.metricsHtml, before.view.metricsHtml);
      for (const result of [old, actual]) {
        assert.strictEqual(result.writes, 2); assert.strictEqual(result.reopenMatchesSaved, true);
        assert.strictEqual(result.reopenStorageWrites, 0);
        assert.strictEqual(result.savedJson, JSON.stringify(result.data));
        assert.strictEqual(result.data.summary.bestParams, result.render.parameters[0].text);
        assert.deepStrictEqual(result.reopenRender, result.render);
        for (const parameter of result.render.parameters) {
          assert(parameter.overviewOccurrences >= 1); assert.strictEqual(parameter.leaderboardOccurrences, 1);
        }
      }
      for (const config of old.data.configs) for (const field of fields) assert.strictEqual(own(config, field), false);
      for (const config of actual.data.configs) {
        const row = actual.parsed.rows.find(item => item.configurationname === config.configurationName);
        assert(row);
        for (const field of fields) {
          assert.strictEqual(own(config, field), own(row, field.toLowerCase()));
          if (own(row, field.toLowerCase())) assert.strictEqual(config[field], row[field.toLowerCase()]);
        }
      }
    });
  }
  const genuine = results.genuine.after.observation;
  check('known supplied meanings, configured magnitude, baseline and receipt-reference labels', () => {
    const config = genuine.data.configs[0], text = genuine.render.parameters[0].text;
    assert.strictEqual(config.timeframe, null); assert.strictEqual(config.stopLossPercent, 10);
    assert.strictEqual(config.lockedStopLoss, 0.8); assert.strictEqual(config.fees, 4.5);
    assert.strictEqual(genuine.data.summary.totalFees, 0);
    assert(text.startsWith('Generated trial RSI_lockedsl0.8_def_c10 · TF N/A'));
    assert(text.includes('Configured stop magnitude (before final trade contract) 10%'));
    assert(text.includes('Canonical stop baseline magnitude 0.8%'));
    assert(text.includes('Coverage mode (supplied): configured_native_streams'));
    assert(text.includes(`Dataset receipt SHA-256 (supplied reference): ${config.datasetSha256}`));
    assert(genuine.render.panelTitles.includes('Best measured generated trial'));
    assert.deepStrictEqual(results['mixed-headers'].after.observation.data, genuine.data);
  });
  check('absent, explicitly empty and legacy metadata do not acquire known meaning', () => {
    for (const name of ['missing-provenance', 'empty-provenance', 'legacy-matrix']) {
      const { before, after } = results[name], actual = after.observation;
      assert.strictEqual(actual.data.summary.bestParams, before.observation.data.summary.bestParams);
      assert(actual.render.panelTitles.includes('Best Config'));
      for (const config of actual.data.configs) for (const field of fields) {
        if (name === 'empty-provenance') { assert(own(config, field)); assert.strictEqual(config[field], ''); }
        else assert.strictEqual(own(config, field), false);
      }
    }
  });
  check('unknown/near-match tokens remain exact and explicit without known-token label inference', () => {
    const actual = results['unknown-provenance'].after.observation, config = actual.data.configs[0];
    const text = actual.render.parameters[0].text;
    for (const [label, field] of [['Name', 'configurationNameMeaning'], ['Baseline', 'lockedStopLossMeaning'], ['Stop', 'stopLossMeaning']]) {
      assert(text.includes(`${label} meaning (supplied): ${config[field]}`));
    }
    assert(text.startsWith('Config RSI_lockedsl0.8_def_c10'));
    assert(text.includes('Stop setting 10%')); assert(text.includes('Locked SL 0.8%'));
    assert(actual.render.panelTitles.includes('Best Config'));
  });
  check('raw saved text and exact single HTML escaping at overview and leaderboard output', () => {
    for (const name of ['unknown-provenance', 'known-quoted-name']) {
      const actual = results[name].after.observation, parameter = actual.render.parameters[0];
      const escaped = parameter.text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
      assert(parameter.text.includes('&')); assert(parameter.text.includes('<')); assert(parameter.text.includes('\n'));
      assert(!parameter.text.includes('&amp;')); assert(!parameter.text.includes('&lt;'));
      assert.strictEqual(actual.data.summary.bestParams, parameter.text);
      assert.strictEqual(JSON.parse(actual.savedJson).summary.bestParams, parameter.text);
      assert.strictEqual(parameter.html, escaped); assert(!parameter.html.includes('&amp;amp;'));
      assert.strictEqual(parameter.overviewOccurrences, 2); assert.strictEqual(parameter.leaderboardOccurrences, 1);
    }
  });
  check('sort order retains each supplied row identity without first-row substitution', () => {
    const configs = results['two-row-identities'].after.observation.data.configs;
    assert.deepStrictEqual(configs.map(config => [config.rank, config.configurationName, config.datasetSha256, config.coverageMode]), [
      [1, 'synthetic-high', 'synthetic-ref-high', 'configured_native_streams'],
      [2, 'synthetic-low', 'synthetic-ref-low', 'single_stream'],
    ]);
  });
  const old = results.genuine.before;
  const reopenedOld = reopen(scripts.after, old.stored, old.latest.key);
  evidence.oldSavedRecord = {
    baselineObservation: 'before/genuine', savedJson: old.observation.savedJson,
    reopenedDataSha256: sha(JSON.stringify(reopenedOld.data)),
    matchesSaved: JSON.stringify(reopenedOld.data) === old.observation.savedJson,
    storageOperations: reopenedOld.storageOperations,
    render: renderReceipt(reopenedOld, old.observation.render.parameters.map(({ text, html }) => ({ text, html }))),
  };
  check('old processed saved data reopens without migration, inferred provenance or changed legacy display', () => {
    assert.strictEqual(evidence.oldSavedRecord.matchesSaved, true);
    assert(reopenedOld.storageOperations.every(operation => operation.method === 'getItem'));
    assert.deepStrictEqual(evidence.oldSavedRecord.render, old.observation.render);
  });
} catch (error) {
  evidence.failure = { name: error.name, message: error.message, stack: error.stack };
}
evidence.actualChildExit = evidence.failure ? 1 : 0;
process.stdout.write(`MATRIX_PROVENANCE_BEGIN\n${JSON.stringify(evidence, null, 2)}\nMATRIX_PROVENANCE_END\n`);
process.exitCode = evidence.actualChildExit;
