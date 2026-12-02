'use strict';
// Synthetic browser I/O reused from this agent's frozen diagnostic; page functions stay unchanged.
const vm = require('vm');
const assert = require('assert');
const crypto = require('crypto');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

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

function boot(script, stored = [], initialFaults = [], clock = { instant: Date.now() }) {
  const nodes = new Map();
  const get = id => {
    if (!nodes.has(id)) nodes.set(id, element(id));
    return nodes.get(id);
  };
  const tabs = ['overview', 'trades', 'analysis'].map(name => {
    const tab = get(`tab-button-${name}`); tab.dataset.tab = name; tab.classList.add('tab'); return tab;
  });
  const events = {}, operations = [], values = new Map(stored);
  const faults = [];
  const armFault = rule => faults.push({ ...rule, remaining: rule.occurrence });
  initialFaults.forEach(armFault);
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
  const operate = (method, key, value, action) => {
    const entry = { method, key };
    if (method === 'setItem') entry.value = value;
    operations.push(entry);
    const fault = faults.find(rule => rule.method === method
      && (rule.key === key || (rule.keyPrefix && key.startsWith(rule.keyPrefix))));
    if (fault && --fault.remaining === 0) {
      faults.splice(faults.indexOf(fault), 1);
      const error = new Error(fault.message); error.name = 'SyntheticStorageError';
      entry.ok = false; entry.error = { name: error.name, message: error.message };
      throw error;
    }
    const result = action(); entry.ok = true;
    if (method === 'getItem') entry.value = result;
    return result;
  };
  const localStorage = {
    getItem(key) { return operate('getItem', key, undefined, () => values.has(key) ? values.get(key) : null); },
    setItem(key, value) { return operate('setItem', key, value, () => { values.set(key, String(value)); }); },
    removeItem(key) { return operate('removeItem', key, undefined, () => { values.delete(key); }); },
  };
  const reads = [];
  class FileReader {
    readAsText(file) {
      reads.push({ name: file.name, bytes: Buffer.byteLength(file.csv), sha256: sha(file.csv) });
      this.onload({ target: { result: file.csv } });
    }
  }
  // Only the external browser clock is controlled; supplied Date arguments retain native behavior.
  class FixtureDate extends Date {
    constructor(...args) { super(...(args.length ? args : [clock.instant])); }
    static now() { return clock.instant; }
  }
  const context = vm.createContext({ document, localStorage, FileReader, console, Date: FixtureDate });
  new vm.Script(script, { filename: 'public/command-center.html:inline' }).runInContext(context);
  assert.strictEqual(typeof events.DOMContentLoaded, 'function');
  let initializationError = null;
  try { events.DOMContentLoaded(); }
  catch (error) { initializationError = { name: error.name, message: error.message, stack: error.stack }; }
  return { context, nodes, tabs, get, values, operations, reads, initializationError, armFault, faults, clock };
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

function reopen(script, stored, key) {
  const browser = boot(script, stored);
  const savedListHtml = browser.get('runs-list').innerHTML;
  browser.get('runs-list').handlers.click({
    target: { closest: selector => selector === '.run-item' ? { dataset: { key } } : null },
  });
  return { ...inspect(browser), savedListHtml, storageOperations: browser.operations };
}


module.exports = { boot, inspect, reopen };
