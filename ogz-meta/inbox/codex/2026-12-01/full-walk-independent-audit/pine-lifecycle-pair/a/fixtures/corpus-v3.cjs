'use strict';
// Independent source-corpus diagnostic. Real runtime; generated synthetic candles.
// This is an evaluation coverage probe, not a profitability or TV parity test.
const path = require('path');
const root = process.cwd();
const PineRuntime = require(path.join(root, 'pine-transpiler/core/PineRuntime'));
const Scanner = require(path.join(root, 'pine-transpiler/core/PineFeatureScanner'));
const sources = require('./corpus-sources-v1.json');
const candles = Array.from({length: 520}, (_, i) => {
  const close = 100 + i * .015 + 4 * Math.sin(i / 5) + 2 * Math.cos(i / 13);
  return {timestamp: Date.UTC(2026, 0, 5, 14, 30) + i * 900000,
    open: close - Math.sin(i) * .3, high: close + .8, low: close - .9,
    close, volume: 1000 + (i * 73 % 900)};
});
const error = e => ({name: e.name, code: e.code ?? null, message: e.message});
for (const item of sources) {
  const row = {path: item.path, sha256: item.sha256, requestedBars: candles.length,
    scanner: null, load: null, completedBars: 0, directions: [], unavailableBars: [], returnStatusCounts: {},
    firstEvaluationError: null, finalState: null};
  try { row.scanner = {accepted: true, report: new Scanner().assertImportable(item.source)}; }
  catch (e) { row.scanner = {accepted: false, error: error(e)}; }
  let runtime;
  try { runtime = new PineRuntime(item.source, {hostContext:{symbol:'SYNTH',
    ticker:'SYNTH',tickerid:'SYNTH:SYNTH',mintick:0.01,timeframe:'15',multiplier:15,isminutes:true}});
    row.load = {accepted: true}; }
  catch (e) { row.load = {accepted: false, error: error(e)}; }
  if (runtime) {
    for (let i = 0; i < candles.length; i++) {
      try {
        const result = runtime.evaluate(candles[i]);
        row.completedBars++;
        if (result?.direction) row.directions.push({bar:i,direction:result.direction,
          sizingMultiplier:result.sizingMultiplier,exitContractOverrides:result.exitContractOverrides});
        const status = result?.status || (result?.direction ? 'direction' : 'neutral');
        row.returnStatusCounts[status] = (row.returnStatusCounts[status] || 0) + 1;
        if (result?.status === 'unavailable' || result?.code === 'strategy_unavailable') row.unavailableBars.push(i);
      } catch (e) { row.firstEvaluationError = {bar:i,...error(e)}; break; }
    }
    row.finalState = Object.fromEntries(Object.entries(runtime.state)
      .filter(([key,value]) => typeof value !== 'function' && !Array.isArray(value))
      .map(([key,value]) => [key, value === undefined ? {type:'undefined'} :
        typeof value === 'number' && !Number.isFinite(value) ? {type:String(value)} : value]));
    row.unavailableRecordCount = runtime.unavailableRecords.length;
    row.runtimePosition = {size:runtime.bridge.positionSize,average:runtime.bridge.positionAvgPrice,
      closedTrades:runtime.bridge.closedTrades.length,equity:runtime.bridge.equity};
  }
  console.log('CORPUS_RESULT ' + JSON.stringify(row));
}
