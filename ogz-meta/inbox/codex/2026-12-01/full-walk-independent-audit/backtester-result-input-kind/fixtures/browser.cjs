'use strict';
const vm = require('vm');
const assert = require('assert/strict');
function makePage(html, stored = []) {
  const elements = new Map();
  const listeners = new Map();
  const storageMap = new Map(stored);
  const alerts = [];
  const element = (id, dataset = {}) => ({
    id, dataset, style: {}, innerHTML: '', textContent: '', listeners: new Map(),
    classList: { add() {}, remove() {}, toggle() {}, contains(x) { return x === 'tab'; } },
    addEventListener(name, fn) { this.listeners.set(name, fn); },
    click() {},
  });
  for (const match of html.matchAll(/\bid="([^"]+)"/g)) elements.set(match[1], element(match[1]));
  const tabs = ['overview', 'trades', 'analysis'].map(tab => element('tab-' + tab, { tab }));
  const tabsParent = element('tabs');
  const document = {
    getElementById(id) { assert(elements.has(id), 'missing DOM id ' + id); return elements.get(id); },
    querySelector(selector) {
      if (selector === '.tabs') return tabsParent;
      const m = /^\.tab\[data-tab="([^"]+)"\]$/.exec(selector);
      if (m) return tabs.find(x => x.dataset.tab === m[1]);
      assert.fail('unexpected selector ' + selector);
    },
    querySelectorAll(selector) { assert.equal(selector, '.tab'); return tabs; },
    createElement(tag) { return element(tag); },
    addEventListener(name, fn) { listeners.set(name, fn); },
  };
  const context = vm.createContext({
    document, console,
    localStorage: {
      getItem: key => storageMap.has(String(key)) ? storageMap.get(String(key)) : null,
      setItem: (key, value) => storageMap.set(String(key), String(value)),
      removeItem: key => storageMap.delete(String(key)),
    },
    FileReader: class { readAsText(file) { this.onload({ target: { result: file.text } }); } },
    alert: message => alerts.push(String(message)),
  });
  const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(x => x[1]).filter(x => x.trim());
  assert.equal(scripts.length, 1);
  vm.runInContext(scripts[0], context, { filename: 'pinned-public-command-center-inline.js' });
  listeners.get('DOMContentLoaded')();
  return {
    context, elements, storageMap, alerts,
    drop(text) { elements.get('dropzone').listeners.get('drop')({ preventDefault() {}, dataTransfer: { files: [{ text }] } }); },
    load(key) {
      elements.get('runs-list').listeners.get('click')({
        target: { closest(selector) { return selector === '.run-item' ? { dataset: { key } } : null; } },
        stopPropagation() {},
      });
    },
    showConfigs() { tabsParent.listeners.get('click')({ target: tabs[1] }); },
  };
}

module.exports = { makePage };
