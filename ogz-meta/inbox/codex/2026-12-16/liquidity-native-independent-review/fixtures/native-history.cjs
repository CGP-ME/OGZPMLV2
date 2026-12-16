'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const acorn = require('acorn');
require(path.join(process.cwd(), 'test/helpers/require-isolation.cjs'))();
const pinned = require('./pinned-source.json');
for (const [file, source] of Object.entries(pinned.sources)) {
  assert.equal(crypto.createHash('sha256').update(source).digest('hex'), pinned.sha256[file], file);
}
const settings = JSON.parse(pinned.sources['config/settings.json']);
const internals = JSON.parse(pinned.sources['config/internals.json']);
const at = (object, key) => key.split('.').reduce((value, part) => value[part], object);
// Profile composition matches ConfigLoader 1141-1145; no host configuration is read.
settings.orchestrator.mtfConfluenceService = settings.launchProfiles.paper.confluence.mtfService;
const ConfigLoader = {
  get: key => key.startsWith('internals.') ? at(internals, key.slice(10)) : at(settings, key),
  getInternalsFileValue: key => at(internals, key),
};
function moduleText(file, dependencies = {}) {
  const module = { exports: {} };
  new Function('module', 'exports', 'require', pinned.sources[file])(module, module.exports, name => {
    assert.ok(Object.hasOwn(dependencies, name), `unprovided dependency ${file}:${name}`);
    return dependencies[name];
  });
  return module.exports;
}
function exactMethods(file, names, bindings = {}) {
  const source = pinned.sources[file];
  const ast = acorn.parse(source, { ecmaVersion: 'latest', sourceType: 'script' });
  const classNode = ast.body.find(node => node.type === 'ClassDeclaration');
  const methods = names.map(name => {
    const method = classNode.body.body.find(node => node.type === 'MethodDefinition' && node.key.name === name);
    assert.ok(method, `${file}:${name}`);
    return source.slice(method.start, method.end);
  });
  return new Function(...Object.keys(bindings), `return {${methods.join(',\n')}};`)(...Object.values(bindings));
}
const helpers = moduleText('core/CandleHelper.js');
const indicators = moduleText('core/IndicatorCalculator.js', {
  '../foundation/ConfigLoader': ConfigLoader, './CandleHelper': helpers,
});
const { TIMEFRAME_MS } = moduleText('core/TimeframeEngine.js', {
  events: require('node:events'), './CandleHelper': helpers,
});
const MultiTimeframeAdapter = moduleText('modules/MultiTimeframeAdapter.js', {
  events: require('node:events'), '../foundation/ConfigLoader': ConfigLoader,
  '../core/CandleHelper': helpers, '../core/IndicatorCalculator': indicators,
});
const LiquiditySweepDetector = moduleText('modules/LiquiditySweepDetector.js', {
  '../foundation/ConfigLoader': ConfigLoader, '../core/CandleHelper': helpers,
});
const config = structuredClone(settings.strategies.LiquiditySweep);
const orchestrator = Object.assign({
  symbolStrategyModules: new Map(), mtfBaseTimeframe: '1m', mtfEvaluationCache: null,
  liquiditySweepConfigProvider: () => config, minStrategyConfidence: settings.confidence.minStrategyConfidence,
  strategyDiagnostics: false,
}, exactMethods('core/StrategyOrchestrator.js', [
  '_getSymbolStrategyModule', '_buildMtfAdapterConfig', '_getMtfConfluenceAdapter',
  'ingestMarketCandle', 'captureDecisionMtf',
], { ConfigLoader, MultiTimeframeAdapter }));
orchestrator.mtfAdapter = new MultiTimeframeAdapter(orchestrator._buildMtfAdapterConfig());
orchestrator.liquiditySweepModule = new LiquiditySweepDetector(config, () => config, TIMEFRAME_MS['1m']);

// Extract the exact registered LiquiditySweep arrow, including updateDailyHistory
// and consumeSignal. Other strategy modules and ranking are outside this probe.
const source = pinned.sources['core/StrategyOrchestrator.js'];
const ast = acorn.parse(source, { ecmaVersion: 'latest', sourceType: 'script' });
let strategyNode;
function walk(node) {
  if (!node || typeof node !== 'object') return;
  if (node.type === 'ObjectExpression' && node.properties.some(prop => prop.key?.name === 'name' && prop.value?.value === 'LiquiditySweep')) {
    strategyNode = node.properties.find(prop => prop.key?.name === 'evaluate').value;
  }
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') walk(value);
  }
}
walk(ast);
assert.ok(strategyNode);
const evaluate = new Function('ConfigLoader', 'LiquiditySweepDetector', 'TIMEFRAME_MS', 'liquiditySweepModule',
  `return (${source.slice(strategyNode.start, strategyNode.end)});`).call(orchestrator,
  ConfigLoader, LiquiditySweepDetector, TIMEFRAME_MS, orchestrator.liquiditySweepModule);
const snapshot = exactMethods('core/PipelineSnapshot.js', ['_getSignals', '_getModuleHealth']);
const bot = { strategyOrchestrator: orchestrator };
const scope = { brokerId: 'alpaca', accountId: 'fixture-paper', accountIdSource: 'fixture', assetClass: 'equity', executionMode: 'paper' };
const dayMs = TIMEFRAME_MS['1d'];
const start = Date.parse('2026-12-16T00:00:00Z');
function daily(symbol, dayOffset, high = 100, low = 98, extra = {}) {
  return { ...scope, symbol, timeframe: '1d', t: start + dayOffset * dayMs,
    etime: start + (dayOffset + 1) * dayMs, o: (high + low) / 2, h: high, l: low,
    c: (high + low) / 2, v: 1000, historyComplete: true, ...extra };
}
function candle(symbol, minute, open, high, low, close) {
  return { ...scope, symbol, timeframe: '15m', t: start + minute * 60000,
    etime: start + (minute + 15) * 60000, o: open, h: high, l: low, c: close, v: 100,
    historyComplete: true };
}
for (let day = -15; day < 0; day++) {
  orchestrator.ingestMarketCandle('TSLA', daily('TSLA', day));
  orchestrator.ingestMarketCandle('QQQ', daily('QQQ', day, 120, 100));
}
orchestrator.ingestMarketCandle('TSLA', daily('TSLA', -16, 500, 1, { accountId: 'other-account' }));
orchestrator.ingestMarketCandle('TSLA', daily('TSLA', -17, 400, 1, { historyComplete: false }));
orchestrator.ingestMarketCandle('TSLA', daily('TSLA', 0, 800, 1));

function context(symbol, bar, entriesEnabled = true) {
  const history = Array.from({ length: settings.orchestrator.minCandlesSweep - 1 }, (_, index) =>
    ({ ...bar, t: bar.t - (settings.orchestrator.minCandlesSweep - 1 - index) * TIMEFRAME_MS['15m'],
      etime: bar.etime - (settings.orchestrator.minCandlesSweep - 1 - index) * TIMEFRAME_MS['15m'] }));
  history.push(bar);
  return { priceHistory: history, entriesEnabled, extras: { symbol, timeframe: '15m', mtf: orchestrator.captureDecisionMtf(symbol, bar) } };
}
const preopen = candle('TSLA', 855, 99.5, 99.7, 99.3, 99.5);
const initial = context('TSLA', preopen);
assert.equal(initial.extras.mtf.candles['1d'].length, 15);
assert.ok(initial.extras.mtf.candles['1d'].every(row => row.accountId === scope.accountId && row.historyComplete && row.etime <= preopen.etime));
assert.equal(evaluate(initial), null);
const owner = orchestrator.symbolStrategyModules.get('LiquiditySweep').get('TSLA').get('15m');
assert.equal(owner.state.dailyATR, 2);
assert.deepEqual(owner.state.priorHighs, Array(15).fill(100));
assert.equal(owner._nativeDailyHistory.length, 15);
const oldDailyHistory = structuredClone(owner.state.dailyCandles);
evaluate(context('TSLA', preopen));
assert.deepEqual(owner.state.dailyCandles, oldDailyHistory);

const qqqPreopen = candle('QQQ', 855, 110, 111, 109, 110);
evaluate(context('QQQ', qqqPreopen));
const qqq = orchestrator.symbolStrategyModules.get('LiquiditySweep').get('QQQ').get('15m');
assert.equal(qqq.state.dailyATR, 20);
assert.equal(owner.state.dailyATR, 2);

const phases = [];
const opening = candle('TSLA', 870, 99.9, 100.3, 99.5, 99.8);
assert.equal(evaluate(context('TSLA', opening)), null);
phases.push(snapshot._getSignals(bot, { symbol: 'TSLA', timeframe: '15m' }).liquiditySweep);
assert.equal(phases.at(-1).phase, 'watching_for_exit');
const breakout = candle('TSLA', 885, 100.1, 100.6, 100, 100.5);
assert.equal(evaluate(context('TSLA', breakout)), null);
phases.push(snapshot._getSignals(bot, { symbol: 'TSLA', timeframe: '15m' }).liquiditySweep);
assert.equal(phases.at(-1).phase, 'watching_for_pattern');
const reversal = candle('TSLA', 900, 100.6, 101.2, 100.52, 100.55);
const decision = evaluate(context('TSLA', reversal));
assert.equal(decision.direction, 'sell');
assert.equal(decision.confidence, 0.75);
assert.equal(decision.signalData.hasSignal, true);
const observedAfterDecision = snapshot._getSignals(bot, { symbol: 'TSLA', timeframe: '15m' }).liquiditySweep;
assert.deepEqual(observedAfterDecision, { direction: 'neutral', confidence: 0, phase: 'done', hasSignal: false });
assert.equal(owner.stats.signalsGenerated, 1);
assert.equal(snapshot._getSignals(bot, { symbol: 'TSLA', timeframe: '5m' }).liquiditySweep, null);
assert.equal(snapshot._getModuleHealth(bot).liquiditySweep, 'loaded');

// No native history: intraday bars alone cannot invent daily ATR.
const noNativePreopen = candle('IWM', 855, 99.5, 99.7, 99.3, 99.5);
assert.equal(evaluate(context('IWM', noNativePreopen)), null);
assert.equal(evaluate(context('IWM', { ...opening, symbol: 'IWM' })), null);
const noNative = orchestrator.symbolStrategyModules.get('LiquiditySweep').get('IWM').get('15m');
assert.equal(noNative.state.dailyATR, null);
assert.equal(noNative._nativeDailyHistory.length, 0);
assert.equal(noNative.state.phase, 'done');

console.log(JSON.stringify({
  candidateTree: pinned.candidateTree,
  nativeInput: { retained: initial.extras.mtf.candles['1d'].length, dailyATR: owner.state.dailyATR,
    otherSymbolDailyATR: qqq.state.dailyATR, cutoff: preopen.etime, rejectedFutureUnfinishedOtherAccount: true },
  phases, decision, observedAfterDecision, signalsGenerated: owner.stats.signalsGenerated,
  noNativeInput: { dailyATR: noNative.state.dailyATR, phase: noNative.state.phase, historyCount: noNative._nativeDailyHistory.length },
  scopeBoundaries: 'Exact detector and MTF classes; exact strategy callback and snapshot methods. Config values read from pinned JSON. Synthetic bars; no runner boot, ranking, executor, venue, state journal, timer or JSONL writer.'
}, null, 2));
