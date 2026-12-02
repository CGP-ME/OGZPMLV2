'use strict';
// Diagnostic only. Execute solely through scripts/test-isolated.py after approval.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const crypto = require('crypto');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const clone = value => JSON.parse(JSON.stringify(value));
const NativeDate = Date;
const evidence = { scope: 'Synthetic consumer observation only; no strategy-generated trigger or trading acceptance.', cases: [], checks: [], failure: null, plannedChildExit: null };

function element(id) {
  const classes = new Set();
  return {
    id, style: {}, dataset: {}, innerHTML: '', textContent: '', handlers: {},
    classList: {
      add: name => classes.add(name), remove: name => classes.delete(name),
      contains: name => classes.has(name),
      toggle(name, force) {
        const enabled = force === undefined ? !classes.has(name) : !!force;
        if (enabled) classes.add(name); else classes.delete(name);
        return enabled;
      },
    },
    addEventListener(type, listener) { this.handlers[type] = listener; },
    click() { if (this.handlers.click) this.handlers.click({ target: this }); },
  };
}

function boot(script, stored, clockIso) {
  let clockMs = NativeDate.parse(clockIso);
  assert(Number.isFinite(clockMs));
  class ControlledDate extends NativeDate {
    constructor(...args) { super(...(args.length ? args : [clockMs])); }
    static now() { return clockMs; }
  }
  const nodes = new Map(), events = {}, operations = [], readerCalls = [];
  const values = new Map(stored);
  const get = id => {
    if (!nodes.has(id)) nodes.set(id, element(id));
    return nodes.get(id);
  };
  const tabs = ['overview', 'trades', 'analysis'].map(name => {
    const tab = get(`button-${name}`); tab.dataset.tab = name; tab.classList.add('tab'); return tab;
  });
  const document = {
    getElementById: get,
    addEventListener(type, listener) { events[type] = listener; },
    querySelector(selector) {
      if (selector === '.tabs') return get('tabs-container');
      const name = selector.match(/^\.tab\[data-tab="(.+)"\]$/)?.[1];
      assert(name, `Unimplemented diagnostic selector: ${selector}`);
      return tabs.find(tab => tab.dataset.tab === name);
    },
    querySelectorAll(selector) { assert.strictEqual(selector, '.tab'); return tabs; },
    createElement(tag) { return element(`created-${tag}`); },
  };
  const localStorage = {
    getItem(key) { operations.push({ method: 'getItem', key }); return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { operations.push({ method: 'setItem', key, value }); values.set(key, String(value)); },
    removeItem(key) { operations.push({ method: 'removeItem', key }); values.delete(key); },
  };
  class FileReader {
    readAsText(file) {
      readerCalls.push({ name: file.name, sha256: sha(file.csv), bytes: Buffer.byteLength(file.csv) });
      this.onload({ target: { result: file.csv } });
    }
  }
  const context = vm.createContext({ document, localStorage, FileReader, Date: ControlledDate, console });
  new vm.Script(script, { filename: 'pinned-command-center.html:inline' }).runInContext(context);
  assert.strictEqual(typeof events.DOMContentLoaded, 'function');
  events.DOMContentLoaded();
  return {
    context, get, values, operations, readerCalls,
    advance(iso) {
      const next = NativeDate.parse(iso); assert(Number.isFinite(next) && next > clockMs); clockMs = next;
    },
    clickTab(name) { get('tabs-container').handlers.click({ target: tabs.find(tab => tab.dataset.tab === name) }); },
  };
}

function view(browser) {
  const data = clone(new vm.Script('state.data').runInContext(browser.context));
  const tableHtml = browser.get('tab-trades').innerHTML;
  const body = tableHtml.match(/<tbody>([\s\S]*?)<\/tbody>/)?.[1] || '';
  const tableRows = [...body.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(match => ({
    html: match[0], cells: [...match[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(cell => cell[1]),
  }));
  const savedListHtml = browser.get('runs-list').innerHTML;
  return {
    data, headerText: browser.get('date-range').textContent,
    footerText: browser.get('timestamp').textContent,
    tableHtml, tableRows, savedListHtml,
    savedListDates: [...savedListHtml.matchAll(/<span class="run-date">([^<]*)<\/span>/g)].map(match => match[1]),
    metricsHtml: browser.get('metrics').innerHTML,
    overviewHtml: browser.get('tab-overview').innerHTML,
    formatInfoText: browser.get('format-info').textContent,
    formatInfoHtml: browser.get('format-info').innerHTML,
  };
}

function observe(script, input, clock) {
  const browser = boot(script, [], clock.importIso);
  browser.context.suppliedCsv = input.csv;
  const parsed = clone(new vm.Script('parseCSV(suppliedCsv)').runInContext(browser.context));
  browser.get('dropzone').handlers.drop({ preventDefault() {}, dataTransfer: { files: [{ name: `${input.name}.csv`, csv: input.csv }] } });
  browser.clickTab('trades');
  const imported = view(browser), stored = [...browser.values];
  const runList = JSON.parse(browser.values.get('ogz-run-list') || '[]');
  const savedJson = runList.length ? browser.values.get(runList[0].key) : null;
  browser.advance(clock.reopenIso);
  browser.clickTab('overview');
  const laterRender = view(browser);
  const reopened = boot(script, stored, clock.reopenIso);
  const listBeforeReopen = view(reopened);
  if (runList.length) reopened.get('runs-list').handlers.click({
    target: { closest: selector => selector === '.run-item' ? { dataset: { key: runList[0].key } } : null },
  });
  reopened.clickTab('trades');
  return {
    name: input.name, format: input.format, inputSha256: sha(input.csv), inputBytes: Buffer.byteLength(input.csv),
    parsed, imported, laterRender, listBeforeReopen, reopened: view(reopened),
    savedJson, savedRunList: runList, storedEntries: stored,
    importOperations: browser.operations, reopenOperations: reopened.operations, readerCalls: browser.readerCalls,
  };
}

function check(name, action) { action(); evidence.checks.push(name); }

try {
  const identities = JSON.parse(read('identities.json'));
  const guardPath = path.resolve('test/helpers/require-isolation.cjs');
  assert.strictEqual(sha(fs.readFileSync(guardPath)), identities.isolationGuardSha256);
  require(guardPath)();
  const page = read('pinned-page.html'), carrier = read('inputs.json');
  assert.strictEqual(sha(page), identities.pageSha256);
  assert.strictEqual(sha(carrier), identities.inputCarrierSha256);
  const inputs = JSON.parse(carrier);
  const inline = [...page.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter(match => !/\bsrc\s*=/.test(match[1]));
  assert.strictEqual(inline.length, 1);
  const script = inline[0][2];
  evidence.identities = identities;
  evidence.loaded = { pageSha256: sha(page), inlineSha256: sha(script), node: process.version, locale: new Intl.DateTimeFormat().resolvedOptions() };
  evidence.clock = inputs.clock;
  for (const input of inputs.cases) {
    assert.strictEqual(sha(input.csv), identities.cases.find(item => item.name === input.name).sha256);
    evidence.cases.push(observe(script, input, inputs.clock));
  }
  check('two synthetic inputs used the actual callback and identical data survived persistence/reopen', () => {
    assert.strictEqual(evidence.cases.length, 2);
    for (const item of evidence.cases) {
      assert.strictEqual(item.parsed.format, item.format);
      assert.strictEqual(item.imported.formatInfoText, '');
      assert.strictEqual(item.readerCalls.length, 1);
      assert.strictEqual(item.readerCalls[0].sha256, item.inputSha256);
      assert.strictEqual(item.savedJson, JSON.stringify(item.imported.data));
      assert.deepStrictEqual(item.reopened.data, item.imported.data);
      assert.deepStrictEqual(item.laterRender.data, item.imported.data);
      assert.strictEqual(item.savedRunList.length, 1);
      assert.strictEqual(item.savedRunList[0].date, inputs.clock.importIso);
      assert.strictEqual(item.importOperations.filter(op => op.method === 'setItem').length, 2);
      assert(item.reopenOperations.every(op => op.method === 'getItem'));
      assert.strictEqual(item.reopened.metricsHtml, item.imported.metricsHtml);
      assert.strictEqual(item.reopened.tableHtml, item.imported.tableHtml);
    }
  });
  check('footer follows advancing render clock while saved-list date remains save time', () => {
    const dateText = iso => iso.slice(0, 16).replace('T', ' ');
    for (const item of evidence.cases) {
      assert.strictEqual(item.imported.footerText, dateText(inputs.clock.importIso));
      assert.strictEqual(item.laterRender.footerText, dateText(inputs.clock.reopenIso));
      assert.strictEqual(item.reopened.footerText, dateText(inputs.clock.reopenIso));
      assert.deepStrictEqual(item.reopened.savedListDates, [new NativeDate(inputs.clock.importIso).toLocaleDateString()]);
      assert.strictEqual(item.reopened.savedListHtml, item.listBeforeReopen.savedListHtml);
    }
  });
  check('native close order is retained; entry-day header reverses while exact exit instants and money survive', () => {
    const item = evidence.cases.find(row => row.format === 'ogzprime');
    const trades = item.imported.data.trades;
    assert.deepStrictEqual(trades.map(row => row.tradeId), ['synthetic-B', 'synthetic-A']);
    assert.deepStrictEqual(trades.map(row => [row.entryTime, row.exitTime]), [
      ['2026-01-06T00:00:00.000Z', '2026-01-06T00:01:00.000Z'],
      ['2026-01-05T23:58:00.000Z', '2026-01-06T00:02:00.000Z'],
    ]);
    assert.deepStrictEqual(trades.map(row => [row.pnl, row.fees, row.balance]), [[1.875, 0.125, 10001.875], [-1.125, 0.125, 10000.75]]);
    assert.strictEqual(item.imported.headerText, '2026-01-06 → 2026-01-05');
    assert.strictEqual(item.reopened.headerText, item.imported.headerText);
    assert.deepStrictEqual(item.imported.tableRows.map(row => row.cells[1]), ['2026-01-06', '2026-01-05']);
  });
  check('Matrix retains timeframe and elapsed duration without inventing historical dates', () => {
    const item = evidence.cases.find(row => row.format === 'matrix');
    const data = item.imported.data, config = data.configs[0];
    assert.strictEqual(item.imported.headerText, '1 configs');
    assert.strictEqual(item.reopened.headerText, item.imported.headerText);
    assert.strictEqual(data.summary.startDate, '—'); assert.strictEqual(data.summary.endDate, '—');
    assert.strictEqual(config.configurationName, 'synthetic-time-only');
    assert.strictEqual(config.timeframe, '1m'); assert.strictEqual(config.elapsed, 7.5);
    assert.strictEqual(config.netPnl, 0.75); assert.strictEqual(config.fees, 0.25); assert.strictEqual(config.trades, 2);
    assert.deepStrictEqual(data.trades, []);
  });
} catch (error) {
  evidence.failure = { name: error.name, message: error.message, stack: error.stack };
}
evidence.plannedChildExit = evidence.failure ? 1 : 0;
process.stdout.write(`NATIVE_TIME_DISPLAY_BEGIN\n${JSON.stringify(evidence, null, 2)}\nNATIVE_TIME_DISPLAY_END\n`);
process.exitCode = evidence.plannedChildExit;
