'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const Module = require('module');
const assert = require('assert/strict');
const crypto = require('crypto');
const { makePage } = require('./browser.cjs');
const variant = process.argv[2];
const bundle = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-bundle.json'), 'utf8'));
const sources = bundle[variant];
const sha = text => crypto.createHash('sha256').update(text).digest('hex');
const imports = {};
const load = Module._load;
Module._load = function(request, parent, main) {
  const resolved = Module._resolveFilename(request, parent, main);
  if (typeof resolved === 'string' && resolved.startsWith(process.cwd() + '/') && !resolved.includes('/node_modules/')) {
    const relative = path.relative(process.cwd(), resolved);
    assert(Object.hasOwn(sources, relative), 'Unpinned import: ' + relative);
    assert.equal(sha(fs.readFileSync(resolved)), sha(sources[relative]));
    imports[relative] = sha(sources[relative]);
  }
  return load.call(this, request, parent, main);
};
function moduleContext(relative) {
  const filename = path.resolve(relative);
  const context = vm.createContext({ require: Module.createRequire(filename), module: { exports: {} }, exports: {}, __dirname: path.dirname(filename), __filename: filename, process, console, Buffer, setTimeout, clearTimeout });
  vm.runInContext(sources[relative], context, { filename });
  return context;
}
function pageFlow(csv) {
  const page = makePage(sources['public/command-center.html']);
  page.drop(csv); page.showConfigs();
  const list = JSON.parse(page.storageMap.get('ogz-run-list'));
  const saved = JSON.parse(page.storageMap.get(list[0].key));
  const reload = makePage(sources['public/command-center.html'], [...page.storageMap]);
  reload.load(list[0].key); reload.showConfigs();
  const restored = JSON.parse(JSON.stringify(vm.runInContext('state.data', reload.context)));
  assert.deepEqual(restored, saved);
  return { data: restored, overview: reload.elements.get('tab-overview').innerHTML, table: reload.elements.get('tab-trades').innerHTML };
}
async function main() {
  const matrix = moduleContext('tools/matrix-sweep.js');
  const configs = vm.runInContext("generateMatrix(['RSI'], GRID.quick, 'quick', '15m').filter(c => c.tiers.label === 'default' && c.conf === GRID.quick.confidence[1]).slice(0, 2).concat(generateMatrix(['NoWickImbalance'], GRID.conf, 'conf', '15m').filter(c => c.conf === 0.55 && ((c.strategyParams['strategies.NoWickImbalance.entryMode'] === 'tap' && c.strategyParams['exitContracts.NoWickImbalance.targetRR'] === 1 && c.globalParams['orchestrator.mtfConfluenceService.minReadyTimeframes'] === 2) || (c.strategyParams['strategies.NoWickImbalance.entryMode'] === 'rejection' && c.strategyParams['exitContracts.NoWickImbalance.targetRR'] === 2 && c.globalParams['orchestrator.mtfConfluenceService.minReadyTimeframes'] === 3))))", matrix);
  assert.equal(configs.length, 4); assert.notEqual(configs[0].sl, configs[1].sl);
  matrix.__configs = configs;
  vm.runInContext(`runWorker = async function(config) {
    return Object.assign(buildWorkerResult(config), { netPnl: 10 * (__configs.indexOf(config) + 1),
      trades: 2, winRate: 50, profitFactor: 2, maxDrawdown: .1, expectancy: 5,
      avgWin: 20, avgLoss: -10, fees: 2, elapsed: '0.1', exitCode: 0, config,
      workerEnv: { report: { tag: 'synthetic-' + config.name } } });
  };`, matrix);
  const out = '/tmp/matrix-trial-identity/' + variant;
  const consoleLines = [];
  matrix.console = { ...console, log: (...args) => { consoleLines.push(args.join(' ')); console.log(...args); } };
  matrix.__out = out;
  const report = await vm.runInContext("runMatrix(__configs, DEFAULT_DATA, true, 'RSI', 'quick', DEFAULT_TUNING_PROFILE, 'ttp_real', __out, { enabled: false })", matrix);
  const csvPath = fs.readdirSync(out).find(x => x.endsWith('.csv'));
  const csv = fs.readFileSync(path.join(out, csvPath), 'utf8');
  const page = pageFlow(csv);
  assert.deepEqual(page.data.configs.map(c => c.netPnl), [40, 30, 20, 10]);
  const lab = moduleContext('tools/strategy-lab.js');
  lab.__results = report.results;
  const normalized = JSON.parse(JSON.stringify(vm.runInContext('__results.map(normalizeMatrixResult)', lab)));
  if (variant === 'candidate') {
    for (const [i, result] of report.results.entries()) {
      assert.equal(result.stopLossPercent, result.config.sl);
      if (result.strategy === 'RSI') assert.equal(result.stopLossPercent, Math.abs(result.config.overrides['exitContracts.RSI.stopLossPercent']));
      assert.equal(normalized[i].stopLossPercent, result.stopLossPercent);
      assert.equal(page.data.configs[i].stopLossPercent, result.stopLossPercent);
      assert.equal(page.data.configs[i].configurationName, result.name);
      assert(page.table.includes('Stop setting ' + result.stopLossPercent + '%'));
      assert(page.table.includes(result.name));
    }
  } else {
    assert(report.results.every(r => !Object.hasOwn(r, 'stopLossPercent')));
    assert(page.data.configs.every(c => !Object.hasOwn(c, 'stopLossPercent')));
    assert.equal(new Set(page.data.configs.filter(c => c.strategy === 'RSI').map(c => c.lockedStopLoss)).size, 1);
  }
  const noWick = report.results.filter(r => r.strategy === 'NoWickImbalance');
  const labels = page.data.configs.filter(c => c.strategy === 'NoWickImbalance').map(c => vm.runInContext('matrixParameterText', makePage(sources['public/command-center.html']).context)(c));
  if (variant === 'candidate') {
    assert.equal(new Set(labels).size, 2);
    for (const result of report.results) {
      assert(consoleLines.some(line => line.includes('#') && line.includes('Config=' + result.name)), 'Top-five trial identity missing');
    }
    for (const strategy of ['RSI', 'NoWickImbalance']) {
      const best = report.bestPerStrategy[strategy];
      assert(consoleLines.some(line => line.includes('BEST:') && line.includes('Config=' + best.name)), 'BEST identity missing');
      assert(consoleLines.some(line => line.includes(strategy + ': Config=' + best.name)), 'Cross-strategy identity missing');
    }
    assert(consoleLines.some(line => line.includes('OVERALL BEST:') && line.includes('Config=' + report.results[0].name)), 'Overall identity missing');
  } else {
    assert.equal(new Set(labels).size, 1);
    assert(!consoleLines.some(line => line.includes('Config=')), 'Baseline unexpectedly identifies trial names');
  }
  const legacy = pageFlow('strategy,stopLoss,takeProfit,confidence,netPnl,trades,winRate,maxDrawdown,profitFactor\nOldLow,0.8,1.5,0.4,5,2,50,0.1,2\nOldHigh,1.2,2.5,0.6,30,2,50,0.1,2');
  assert(legacy.table.includes('SL 1.2 · TP 2.5 · conf 60%'));
  let oldNative = null;
  if (variant === 'candidate') {
    const baseOut = '/tmp/matrix-trial-identity/base';
    const oldCsv = fs.readFileSync(path.join(baseOut, fs.readdirSync(baseOut).find(x => x.endsWith('.csv'))), 'utf8');
    oldNative = pageFlow(oldCsv);
    assert(oldNative.data.configs.every(c => c.stopLossPercent === null && c.configurationName === null));
    assert(oldNative.table.includes('Stop setting N/A'));
  }
  console.log('RESULT_BEGIN');
  console.log(JSON.stringify({ variant, sourceRef: bundle.refs[variant], imports, configs, report, csv, normalized, page, legacy, oldNative, consoleLines, noWickLabels: labels,
    boundary: 'Actual native matrix generator/result builder/JSON+CSV writer, Strategy Lab normalizer and complete page import/save/reload callbacks. Worker outcomes are explicit synthetic values. Browser DOM, FileReader and localStorage are shims. No engine replay, profitability or graphical browser proof.' }));
  console.log('RESULT_END');
}
main().catch(e => { console.error(e.stack); process.exitCode = 1; });
