'use strict';
// Independent versioned observations. No implementation methods are stubbed.
const crypto = require('crypto');
const PineRuntime = require(process.cwd() + '/pine-transpiler/core/PineRuntime');
const context = { symbol: 'SYNTH', tickerid: 'TEST:SYNTH', timeframe: '1m', mintick: 0.01 };
const candle = (i, price = i + 1) => ({
  timestamp: Date.UTC(2026, 0, 5, 15, 0) + i * 60000,
  open: price, high: price, low: price, close: price, volume: 10,
});
const replacer = (_key, value) => value === undefined ? '__undefined__' :
  (typeof value === 'number' && !Number.isFinite(value) ? String(value) : value);
function observe(id, body, bars, contexts, select) {
  const source = '//@version=5\nstrategy("Independent supplemental probe")\n' + body;
  const result = { id, version: 5, source, sha256: crypto.createHash('sha256').update(source).digest('hex'), observations: [] };
  try {
    const runtime = new PineRuntime(source);
    for (let i = 0; i < bars.length; i++) {
      let signal, error;
      try { signal = runtime.evaluate({...bars[i], ...(contexts ? contexts[i] : context)}); }
      catch (e) { error = { name: e.name, code: e.code, message: e.message }; }
      if (!select || select(i, bars.length)) result.observations.push(JSON.parse(JSON.stringify({
        i, signal, error, state: runtime.state, ordinal: runtime._barOrdinal,
        historyLength: runtime.history.length, stateHistoryLength: runtime.stateHistory.length,
        bridge: { size: runtime.bridge.positionSize, avg: runtime.bridge.positionAvgPrice,
          pendingEntry: runtime.bridge.pendingEntry, pendingExit: runtime.bridge.pendingExit },
      }, replacer)));
    }
  } catch (e) { result.loadError = { name: e.name, code: e.code, message: e.message }; }
  process.stdout.write(JSON.stringify(result, replacer) + '\n');
}
observe('v5-history-503', 'a = close\ni = bar_index\np = a[1]\nz = a[0]',
  Array.from({length:503}, (_,i) => candle(i)), null, (i,n) => i < 2 || i >= n - 4);
observe('v5-unavailable-delayed-entry', 'if bar_index == 0\n    strategy.entry("L", strategy.long)\nif bar_index == 0\n    t = syminfo.mintick',
  [candle(0), candle(1)], [{symbol:'SYNTH',timeframe:'1m'}, context]);
observe('v5-ta-double-call', 'var a = array.new_float(0)\nf() =>\n    array.push(a, close)\n    close\nx = ta.sma(f(), 2)\nn = array.size(a)',
  [candle(0), candle(1)]);
observe('v5-session-filter', 'x = time("1", "0930-1600", "America/New_York")',
  [{...candle(0),timestamp:Date.UTC(2026,0,5,2,0)}]);
observe('v5-monthly-context', 'x = timeframe.multiplier\ny = timeframe.isminutes\np = timeframe.period',
  [candle(0)], [{...context,timeframe:'1M'}]);
observe('v5-forming-input', 'a = barstate.isconfirmed\nb = barstate.ishistory\nc = barstate.isrealtime',
  [{...candle(0),isClosed:false,closed:false,complete:false}]);
observe('v5-cross-symbol', 'x = ta.sma(close, 2)\nstrategy.entry("L", strategy.long)',
  [candle(0,100),candle(1,200)], [{...context,symbol:'AAA',tickerid:'TEST:AAA'},{...context,symbol:'BBB',tickerid:'TEST:BBB'}]);
observe('v5-duplicate-order', 'var n = 0\nn += 1\ni = bar_index',
  [candle(1),candle(1),candle(0)]);
