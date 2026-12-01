'use strict';
// Synthetic bounded observations of real implementation methods. No stubs,
// no broker, no replacement evaluator. Runtime.state/bridge are read for evidence.
const path = require('path');
const crypto = require('crypto');
const root = process.cwd();
const Runtime = require(path.join(root, 'pine-transpiler/core/PineRuntime'));
const Scanner = require(path.join(root, 'pine-transpiler/core/PineFeatureScanner'));
const TALib = require(path.join(root, 'pine-transpiler/core/PineTALib'));
const Bridge = require(path.join(root, 'pine-transpiler/core/PineStrategyBridge'));
const Parity = require(path.join(root, 'pine-transpiler/core/PineParityHarness'));
const ArrayLib = require(path.join(root, 'pine-transpiler/core/PineArray'));
const Session = require(path.join(root, 'pine-transpiler/helpers/SessionTracker'));
const replacer = (key, value) => value === undefined ? '__undefined__' :
  (typeof value === 'number' && !Number.isFinite(value) ? String(value) : value);
const clone = value => JSON.parse(JSON.stringify(value, replacer));
const candle = (close, i=0, extra={}) => ({open:close,high:close+1,low:close-1,close,volume:100,
  timestamp:Date.UTC(2026,0,5,15,0)+i*60000,symbol:'SYN',timeframe:'1m',...extra});
function observation(id, fn) {
  try { console.log(JSON.stringify({id,result:fn()},replacer)); }
  catch (error) { console.log(JSON.stringify({id,error:{code:error.code,name:error.name,message:error.message}},replacer)); }
}
function run(source, candles=[candle(100)], options={}) {
  const runtime = new Runtime(source,options);
  const bars = [];
  for (const item of candles) {
    let signal, error;
    try { signal = runtime.evaluate(item); }
    catch (err) { error={code:err.code,name:err.name,message:err.message}; }
    bars.push(clone({signal,error,state:runtime.state,bridge:{size:runtime.bridge.position_size,
      avg:runtime.bridge.position_avg_price,equity:runtime.bridge.equity,closed:runtime.bridge.closedtrades,
      pendingEntry:runtime.bridge.pendingEntry,pendingExit:runtime.bridge.pendingExit},
      historyLength:runtime.history.length,ordinal:runtime._barOrdinal}));
  }
  return {source,sha256:crypto.createHash('sha256').update(source).digest('hex'),bars};
}
observation('basic_arithmetic_na',()=>run('a = 2 + 3 * 4\nb = na + 1\nc = nz(b, 9)'));
observation('history_first_and_current',()=>run('a = close\nprev = close[1]\nself = a[0]\nprior = a[1]',[candle(10),candle(20,1)]));
observation('history_after_cap',()=>{
  const r=new Runtime('a = close\ni = bar_index\np = a[1]\nz = a[0]'); let signal;
  for(let i=0;i<503;i++)signal=r.evaluate(candle(i+1,i));
  return {state:r.state,ordinal:r._barOrdinal,historyLength:r.history.length,stateHistoryLength:r.stateHistory.length,signal};
});
observation('descending_for',()=>run('n = 0\nfor i = 3 to 1\n    n += 1'));
observation('while_partial_completion',()=>run('n = 0\nwhile n < 1002\n    n += 1\nfinished = n == 1002'));
observation('block_scope',()=>run('x = 1\nif true\n    x = 2\ny = x'));
observation('function_persistent_var',()=>run('f() =>\n    var n = 0\n    n += 1\n    n\nx = f()', [candle(1),candle(2,1),candle(3,2)]));
observation('comma_final_declaration',()=>run('a = 1, b = 2'));
observation('unknown_char_admission',()=>run('x = 1 @ + 2'));
observation('unsupported_version_admission',()=>run('//@version=999\nx = 3'));
observation('known_unknown_function',()=>run('x = made_up(close)'));
observation('named_ta_args',()=>run('x = ta.sma(source=close, length=2)',[candle(1),candle(2,1)]));
observation('highest_one_arg',()=>run('x = ta.highest(2)',[candle(1),candle(2,1)]));
observation('round_precision',()=>run('x = math.round(1.2345, 2)'));
observation('tick_rounding_indicator',()=>run('x = ta.sma(close, 2)',[candle(1),candle(2,1)],{hostContext:{mintick:1}}));
observation('ta_ema_seed',()=>run('x = ta.ema(close, 3)',[candle(1),candle(4,1),candle(7,2),candle(10,3)]));
observation('ta_na_behavior',()=>({sma:TALib.sma([1,null,3],2),rma:TALib.rma([1,2,null,4],2),
  rsi:TALib.rsi([10,null,10],2),atr:TALib.atr([11,12],[9,null],[10,11],2),
  cross:TALib.crossover([null,1],[0,0])}));
observation('change_boolean',()=>run('b = close > 1\nx = ta.change(b)',[candle(1),candle(2,1)]));
observation('computed_series_cross',()=>run('x = ta.crossover(hl2, 1.5)',[candle(1),candle(2,1)]));
observation('ta_eager_double_call',()=>run('var a = array.new_float(0)\nf() =>\n    array.push(a, close)\n    close\nx = ta.sma(f(), 2)\nn = array.size(a)',[candle(1),candle(2,1)]));
observation('string_condition_noop',()=>run('strategy("string")\nif str.contains("abc", "z")\n    strategy.entry("L", strategy.long)'));
observation('input_override',()=>run('x = input.int(2, "period")',[candle(1)],{inputs:{period:9}}));
observation('entry_when_false',()=>run('strategy("when")\nstrategy.entry("L", strategy.long, when=false)'));
observation('entry_named',()=>run('strategy("named")\nstrategy.entry(id="L", direction=strategy.long, qty=3)'));
observation('entry_positional_qty',()=>run('strategy("posqty")\nstrategy.entry("L", strategy.long, 3)'));
observation('entry_zero_qty',()=>run('strategy("zero")\nstrategy.entry("L", strategy.long, qty=0)'));
observation('stop_entry_and_fill_state',()=>run('strategy("stop", default_qty_type=strategy.cash, default_qty_value=500, initial_capital=25000, pyramiding=2)\nstrategy.entry("L", strategy.long, qty=3, stop=999)\nseen = strategy.position_size',[candle(100),candle(101,1)]));
observation('close_wrong_id_and_no_signal',()=>run('strategy("close")\nif bar_index == 0\n    strategy.entry("L", strategy.long, qty=3)\nif bar_index == 1\n    strategy.close("OTHER")',[candle(100),candle(101,1)]));
observation('exit_identity_partial_lost',()=>run('strategy("exit")\nstrategy.exit("X", from_entry="OTHER", stop=90, limit=120, qty_percent=25)'));
observation('multiple_entries_and_cancel',()=>run('strategy("multi")\nstrategy.entry("A", strategy.long, qty=2)\nstrategy.entry("B", strategy.short, qty=3)\nstrategy.cancel("B")'));
observation('unavailable_leaves_pending_entry',()=>run('strategy("stale")\nif bar_index == 0\n    strategy.entry("L", strategy.long)\nif bar_index == 0\n    t = syminfo.mintick',[candle(100),candle(101,1)]));
observation('exception_leaves_pending_entry',()=>run('strategy("exception")\nif bar_index == 0\n    strategy.entry("L", strategy.long)\nif bar_index == 0\n    bad = float("no")',[candle(100),candle(101,1)]));
observation('cross_symbol_state',()=>run('strategy("scope")\nx = ta.sma(close, 2)\nstrategy.entry("L", strategy.long)',[candle(100,0,{symbol:'AAA'}),candle(200,1,{symbol:'BBB',timeframe:'5m'})]));
observation('duplicate_out_of_order',()=>run('var n = 0\nn += 1\nx = close[1]',[candle(100),candle(100),candle(90,-1)]));
observation('compact_candle',()=>run('x = close\ny = ta.sma(close, 1)',[{o:99,h:101,l:98,c:100,v:100,t:Date.UTC(2026,0,5,15)}]));
observation('time_session_ignored',()=>run('x = time("1", "0930-1600", "America/New_York")',[candle(100,0,{timestamp:Date.UTC(2026,0,5,2)})]));
observation('monthly_timeframe',()=>run('x = timeframe.multiplier\ny = timeframe.isminutes\np = timeframe.period',[candle(100,0,{timeframe:'1M'})]));
observation('barstate_forming',()=>run('x = barstate.isconfirmed\ny = barstate.ishistory\nz = barstate.isrealtime',[candle(100,0,{closed:false,isClosed:false,isRealtime:true})]));
observation('vwap_across_days',()=>run('x = ta.vwap(close)',[candle(100),candle(200,1,{timestamp:Date.UTC(2026,0,6,15)})]));
observation('array_defaults_and_bounds',()=>{const a=ArrayLib.new_float(2); const before=clone(a);ArrayLib.set(a,4,7);return {before,after:a,length:a.size(),outside:ArrayLib.get(a,99)};});
observation('array_history_alias',()=>run('var a = array.new_float(1, 0)\narray.set(a, 0, close)\np = 0.0\nif bar_index > 0\n    old = a[1]\n    p := array.get(old, 0)',[candle(1),candle(2,1)]));
observation('scanner_runtime_difference',()=>{
 const s='strategy("tick", calc_on_every_tick=true)\nstrategy.entry("L", strategy.long)';
 let scan;try{scan=new Scanner().assertImportable(s)}catch(e){scan={code:e.code,message:e.message}};
 return {scan,runtime:run(s)};
});
observation('scanner_unknown_accepts_runtime_refuses',()=>{
 const s='x = request.security("SYN", "D", close)';
 const scan=new Scanner().assertImportable(s);let runtime;
 try{new Runtime(s);runtime='loaded'}catch(e){runtime={code:e.code,message:e.message}};return {scan,runtime};
});
observation('parity_duplicate_timestamp_semantics',()=>Parity.compareSignalLists(
 [{barIndex:1,timestamp:100,direction:'buy',qty:2},{barIndex:1,timestamp:100,direction:'buy',qty:2}],
 [{barIndex:1,timestamp:999,direction:'buy',qty:99}]));
observation('parity_unavailable_becomes_empty',()=>Parity.runPineParity({pineSource:'x = syminfo.mintick',candles:[candle(100)]}));
observation('session_tracker_reset_and_first_bar',()=>{const t=new Session();return [
 t.update(candle(100,0,{timestamp:Date.UTC(2026,0,5,14,30)})),
 t.update(candle(200,0,{timestamp:Date.UTC(2026,0,12,14,30)}))];});
