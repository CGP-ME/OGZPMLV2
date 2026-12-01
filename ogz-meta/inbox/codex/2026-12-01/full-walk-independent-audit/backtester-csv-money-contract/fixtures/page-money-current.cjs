'use strict';

// Diagnostic only: execute the entire unchanged page script with synthetic browser I/O.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');
const assert = require('assert');
require(path.resolve('test/helpers/require-isolation.cjs'))();

const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const page = fs.readFileSync('public/command-center.html', 'utf8');
const expectedPage = 'f04a5c2a895fc07b4861bc0d179782443c7dfcea477958eecf8d90bc8a8f5021';
assert.strictEqual(sha(page), expectedPage, 'current page differs from frozen source');
const inline = [...page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
  .map(match => match[1]).filter(script => script.trim());
assert.strictEqual(inline.length, 1, 'expected one complete inline page script');
const native = JSON.parse(fs.readFileSync(path.join(__dirname, 'native-control.json'), 'utf8'));
assert.strictEqual(sha(native.csvText), native.csvSha256);

function element(id) {
  const classes = new Set();
  return {
    id, style: {}, dataset: {}, innerHTML: '', textContent: '', handlers: {},
    classList: {
      add: name => classes.add(name), remove: name => classes.delete(name),
      contains: name => classes.has(name),
      toggle: (name, force) => {
        const next = force === undefined ? !classes.has(name) : !!force;
        if (next) classes.add(name); else classes.delete(name);
        return next;
      },
    },
    addEventListener(type, listener) { this.handlers[type] = listener; },
    click() { if (this.handlers.click) this.handlers.click({ target: this }); },
  };
}

function boot(stored = []) {
  const nodes = new Map();
  const get = id => {
    if (!nodes.has(id)) nodes.set(id, element(id));
    return nodes.get(id);
  };
  const tabs = ['overview', 'trades', 'analysis'].map(name => {
    const tab = get(`tab-button-${name}`); tab.dataset.tab = name; tab.classList.add('tab'); return tab;
  });
  const events = {}, operations = [], values = new Map(stored);
  const document = {
    getElementById: get,
    addEventListener(type, listener) { events[type] = listener; },
    querySelector(selector) {
      if (selector === '.tabs') return get('tabs-container');
      const name = selector.match(/^\.tab\[data-tab="(.+)"\]$/)?.[1];
      if (name) return tabs.find(tab => tab.dataset.tab === name);
      throw new Error(`Unsupported diagnostic DOM selector ${selector}`);
    },
    querySelectorAll(selector) {
      assert.strictEqual(selector, '.tab'); return tabs;
    },
    createElement(tag) { return element(`created-${tag}`); },
  };
  const localStorage = {
    getItem(key) { operations.push({ method: 'getItem', key }); return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { operations.push({ method: 'setItem', key, value }); values.set(key, String(value)); },
    removeItem(key) { operations.push({ method: 'removeItem', key }); values.delete(key); },
  };
  const reads = [];
  class FileReader {
    readAsText(file) {
      reads.push({ name: file.name, bytes: Buffer.byteLength(file.csv), sha256: sha(file.csv) });
      this.onload({ target: { result: file.csv } });
    }
  }
  const context = vm.createContext({ document, localStorage, FileReader, console });
  new vm.Script(inline[0], { filename: 'public/command-center.html:inline' }).runInContext(context);
  assert.strictEqual(typeof events.DOMContentLoaded, 'function');
  events.DOMContentLoaded();
  return { context, nodes, tabs, get, values, operations, reads };
}

function inspect(browser) {
  const data = new vm.Script('state.data').runInContext(browser.context);
  const metricsHtml = browser.get('metrics').innerHTML;
  const overviewHtml = browser.get('tab-overview').innerHTML;
  const clickTab = name => browser.get('tabs-container').handlers.click({ target: browser.tabs.find(t => t.dataset.tab === name) });
  if (data) { clickTab('trades'); clickTab('analysis'); }
  return {
    data, metricsHtml, overviewHtml,
    tradesHtml: browser.get('tab-trades').innerHTML,
    analysisHtml: browser.get('tab-analysis').innerHTML,
    formatInfoHtml: browser.get('format-info').innerHTML,
    formatInfoText: browser.get('format-info').textContent,
  };
}

function reopen(stored, key) {
  const browser = boot(stored);
  const savedListHtml = browser.get('runs-list').innerHTML;
  browser.get('runs-list').handlers.click({
    target: { closest: selector => selector === '.run-item' ? { dataset: { key } } : null },
  });
  return { ...inspect(browser), savedListHtml, storageOperations: browser.operations };
}

const observations = [], checks = [];
const check = (name, fn) => { fn(); checks.push({ name, predictionsMatched: true }); };
const close = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 1e-9, `${message}: ${actual} versus ${expected}`);

function importCase(name, csv) {
  const browser = boot();
  browser.context.handleFile({ name: `${name}.csv`, csv });
  const imported = inspect(browser);
  const stored = [...browser.values.entries()];
  const list = JSON.parse(browser.values.get('ogz-run-list'));
  assert.strictEqual(list.length, 1);
  const result = {
    name, input: { csv, sha256: sha(csv) }, imported, stored,
    readerCalls: browser.reads, storageOperations: browser.operations,
    reopened: reopen(stored, list[0].key),
  };
  observations.push(result);
  return result;
}

function diagnostic() {
  const plain = importCase('plain-money', 'profit,entry_price,exit_price\n25,100,110\n-5,110,105\n');
  check('plain finite P&L and invented capital survive round trip', () => {
    assert.strictEqual(plain.imported.data.summary.netPnL, 20);
    assert.strictEqual(plain.imported.data.summary.profitFactor, 5);
    assert.strictEqual(plain.imported.data.summary.startBalance, 10000);
    assert.strictEqual(plain.imported.data.summary.totalFees, 0);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(plain.imported.data)), JSON.parse(JSON.stringify(plain.reopened.data)));
  });
  const percent = importCase('percent-labelled', 'return_pct,net_profit_usd\n2,50\n');
  check('percent column is selected and dollar-labelled', () => {
    assert.strictEqual(percent.imported.data.summary.netPnL, 2);
    assert.ok(percent.imported.metricsHtml.includes('+$2.00'));
    assert.ok(percent.reopened.metricsHtml.includes('+$2.00'));
  });
  const malformed = importCase('malformed-currency', 'profit\n$25\n');
  check('malformed currency becomes a saved zero loss', () => {
    assert.strictEqual(malformed.imported.data.summary.netPnL, 0);
    assert.strictEqual(malformed.reopened.data.summary.losers, 1);
  });
  const quoted = importCase('quoted-amount', 'profit,entry_price,exit_price\n"1,234.50",100,110\n');
  check('quoted amount shifts values', () => {
    const t = quoted.imported.data.trades[0];
    assert.strictEqual(t.pnl, 1); assert.strictEqual(t.entry, 234.5); assert.strictEqual(t.exit, 100);
  });
  const events = importCase('entry-exit-events', 'trade_id,event,side,profit\nT1,entry,buy,0\nT1,exit,sell,25\n');
  check('event rows counted as two outcomes with false short exit interpretation', () => {
    assert.strictEqual(events.imported.data.summary.totalTrades, 2);
    assert.strictEqual(events.imported.data.summary.winRate, 50);
    assert.strictEqual(events.imported.data.trades[1].direction, 'short');
  });
  const gross = importCase('gross-fee-balance', 'gross_profit_usd,fees_usd,balance_after\n100,3,5097\n');
  const net = importCase('net-fee-balance', 'net_profit_usd,fees_usd,balance_after\n97,3,5097\n');
  check('fee and balance columns are ignored with both supplied bases', () => {
    assert.strictEqual(gross.imported.data.summary.netPnL, 100);
    assert.strictEqual(net.imported.data.summary.netPnL, 97);
    assert.strictEqual(gross.reopened.data.summary.totalFees, 0);
    assert.strictEqual(net.reopened.data.summary.totalFees, 0);
    assert.strictEqual(gross.reopened.data.summary.finalBalance, 10100);
    assert.strictEqual(net.reopened.data.summary.finalBalance, 10097);
  });
  const nonfinite = importCase('non-finite', 'profit\nInfinity\n');
  check('Infinity becomes null and dollar zero on actual save/reopen', () => {
    assert.strictEqual(nonfinite.imported.data.summary.netPnL, Infinity);
    assert.ok(nonfinite.imported.metricsHtml.includes('+$Infinity'));
    assert.strictEqual(nonfinite.reopened.data.summary.netPnL, null);
    assert.ok(nonfinite.reopened.metricsHtml.includes('+$0.00'));
    assert.ok(nonfinite.reopened.savedListHtml.includes('+$0.00'));
  });
  const nativeControl = importCase('genuine-native-control', native.csvText);
  check('genuine native net amount fees balances and outcome fields survive', () => {
    const before = nativeControl.imported.data, after = nativeControl.reopened.data;
    assert.ok(nativeControl.imported.formatInfoHtml.includes('ogzprime'));
    assert.strictEqual(before.summary.totalTrades, 4);
    close(before.summary.netPnL, 3.7121000000005893, 'native net');
    assert.strictEqual(before.summary.totalFees, 4.5);
    close(before.summary.finalBalance, 10003.712100000002, 'native final balance');
    assert.strictEqual(before.trades.filter(t => t.isPartialClose).length, 2);
    assert.strictEqual(new Set(before.trades.map(t => t.tradeId)).size, 2);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(before)), JSON.parse(JSON.stringify(after)));
  });
  const legacyData = JSON.parse(JSON.stringify(plain.imported.data));
  legacyData.summary.netPnL = null;
  legacyData.summary.profitFactor = null;
  const legacyKey = 'run:synthetic-legacy-null';
  const legacyStored = [
    ['ogz-run-list', JSON.stringify([{ key: legacyKey, name: legacyData.source, date: '2026-01-01T00:00:00.000Z', trades: 2, pf: null, pnl: null }])],
    [legacyKey, JSON.stringify(legacyData)],
  ];
  const legacy = { name: 'synthetic-legacy-null', provenance: 'Synthetic old shape derived from the actual finite imported record, with summary/list P&L and PF set to null; not real browser data.', stored: legacyStored, reopened: reopen(legacyStored, legacyKey) };
  observations.push(legacy);
  check('old null money displays zero while old null PF displays unavailable', () => {
    assert.ok(legacy.reopened.metricsHtml.includes('+$0.00'));
    assert.ok(legacy.reopened.savedListHtml.includes('+$0.00'));
    assert.ok(legacy.reopened.savedListHtml.includes('PF N/A'));
    assert.strictEqual(legacy.reopened.data.summary.netPnL, null);
  });
}

let failure = null;
try { diagnostic(); } catch (error) { failure = { name: error.name, message: error.message, stack: error.stack }; process.exitCode = 1; }
const receipt = {
  kind: 'ACTUAL_PAGE_SCRIPT_DIAGNOSTIC_WITH_SYNTHETIC_BROWSER_IO',
  pageSha256: sha(page), inlineSha256: sha(inline[0]), fixtureSha256: sha(fs.readFileSync(__filename)),
  nativeControl: { source: native.source, csvSha256: native.csvSha256 },
  nodeVersion: process.version, actualChildExit: process.exitCode || 0,
  limits: ['No production edits or imported trading modules.', 'No real browser, localStorage, user CSV, network or external scripts.', 'FileReader and DOM are synchronous fixture interfaces; page parser/calculations/render/save/reopen bodies are unchanged.', 'Predictions matched describes current observed behavior, not a valid monetary contract or preferred replacement schema.'],
  observations, checks, failure,
};
console.log('CSV_MONEY_DIAGNOSTIC_BEGIN');
console.log(JSON.stringify(receipt, (key, value) => typeof value === 'number' && !Number.isFinite(value) ? { nonFiniteNumber: String(value) } : value, 2));
console.log('CSV_MONEY_DIAGNOSTIC_END');
