'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const child = require('child_process');
const root = process.cwd();
const Runtime = require(path.join(root, 'pine-transpiler/core/PineRuntime'));
const Scanner = require(path.join(root, 'pine-transpiler/core/PineFeatureScanner'));
const TA = require(path.join(root, 'pine-transpiler/core/PineTALib'));
const Bridge = require(path.join(root, 'pine-transpiler/core/PineStrategyBridge'));
const Parity = require(path.join(root, 'pine-transpiler/core/PineParityHarness'));
const Session = require(path.join(root, 'pine-transpiler/helpers/SessionTracker'));
const context = {symbol:'SYNTH', ticker:'SYNTH', tickerid:'SYNTH:SYNTH', timeframe:'15', mintick:0.01};
const baseTime = Date.UTC(2026,0,5,14,30);
const candle = (i, overrides={}) => ({open:10+i,high:12+i,low:9+i,close:11+i,volume:100,timestamp:baseTime+i*900000,...overrides});
function emit(name, details) { console.log(JSON.stringify({case:name,...details})); }
function err(e) { return {name:e.name,code:e.code||null,message:e.message||String(e)}; }
function run(name, source, bars=[candle(0)], options={hostContext:context}) {
  let runtime;
  try {
    runtime = new Runtime(source,options);
    const signals = bars.map(c=>runtime.evaluate(c));
    emit(name,{source,signals,state:runtime.state,position:runtime.bridge.positionSize,historyLength:runtime.history.length,barOrdinal:runtime._barOrdinal});
  } catch(e) { emit(name,{source,error:err(e),state:runtime?.state,pendingEntry:runtime?.bridge.pendingEntry}); }
}
emit('source_identity',{node:process.version,files:['PineRuntime','PineParser','PineLexer','PineStrategyBridge','PineTALib','PineParityHarness','PineFeatureScanner','PineArray'].map(n=>({path:`pine-transpiler/core/${n}.js`,sha256:crypto.createHash('sha256').update(fs.readFileSync(`pine-transpiler/core/${n}.js`)).digest('hex')})),stubs:[]});
run('history_first_bar','//@version=5\nindicator("history")\nx = close[9]\ny = na(close[9])\nz = close[0]');
run('user_zero_history','indicator("zero")\nx = close\ny = x[0]\nz = x[1]',[candle(0),candle(1)]);
run('history_after_cap','indicator("cap")\nx = close\ny = x[1]\nz = close[1]\ni = bar_index',Array.from({length:503},(_,i)=>candle(i)));
run('persistent_function','indicator("function")\nf() =>\n    var n = 0\n    n += 1\n    n\na = f()\nb = f()',[candle(0),candle(1),candle(2)]);
run('local_shadow','indicator("scope")\nx = 10\nif true\n    x = 20\ny = x');
run('descending_for','indicator("loop")\ns = 0\nfor i = 3 to 1\n    s += i');
run('while_above_cap','indicator("loop")\ns = 0\nwhile s < 1005\n    s += 1');
run('unknown_character','indicator("lex")\nx = 1 @ + 2');
run('scientific_literal','indicator("lex")\nx = 1e-3');
run('unknown_version','//@version=999\nindicator("version")\nx = 1');
run('const_reassignment','//@version=5\nindicator("const")\nconst int x = 1\nx := 2');
run('function_named_arg','indicator("named")\nf(x) => x + 1\ny = f(x=4)');
run('ta_named_args','indicator("named")\nx = ta.sma(source=close, length=2)',[candle(0),candle(1)]);
run('highest_length_overload','indicator("highest")\nx = ta.highest(2)',[candle(0),candle(1)]);
run('sma_rounding','indicator("rounding")\nx = ta.sma(close, 2)\ny = ta.stdev(close,2)',[candle(0,{close:1.01}),candle(1,{close:1.02})]);
run('ema_seed','indicator("ema")\nx = ta.ema(close,3)',[candle(0,{close:10}),candle(1,{close:20}),candle(2,{close:40})],{});
run('session_outside','indicator("session")\nx = time("15", "0930-1600", "America/New_York")\ny = not na(x)',[candle(0,{timestamp:Date.UTC(2026,0,5,2)})]);
run('timestamp_timezone','indicator("time")\nx = timestamp("America/New_York",2026,1,5,9,30)');
run('entry_when_false','//@version=5\nstrategy("when")\nstrategy.entry("L",strategy.long,when=false)');
run('named_entry','strategy("named")\nstrategy.entry(id="L",direction=strategy.long,qty=4)');
run('entry_stop_limit_qty','strategy("stop",default_qty_type=strategy.percent_of_equity,default_qty_value=5,pyramiding=3)\nstrategy.entry("L",strategy.long,qty=4,limit=1,stop=1000)');
run('entry_positional_qty','strategy("qty")\nstrategy.entry("L",strategy.long,7)');
run('entry_zero_qty','strategy("qty")\nstrategy.entry("L",strategy.long,qty=0)');
run('multiple_exit_ids','strategy("exit")\nstrategy.entry("L",strategy.long,qty=4)\nstrategy.exit("one",from_entry="L",qty=1,stop=5,limit=15)\nstrategy.exit("two",from_entry="other",qty=3,stop=6,limit=16)');
run('close_wrong_id','strategy("close")\nif bar_index == 0\n    strategy.entry("L",strategy.long)\nif bar_index == 1\n    strategy.close("other",qty_percent=50)',[candle(0),candle(1)]);
run('phantom_position','strategy("fill")\nstrategy.entry("L",strategy.long)\nx = strategy.position_size\ny = strategy.position_avg_price',[candle(0),candle(1)]);
run('unavailable_pending_order','strategy("unavailable")\nif bar_index == 0\n    strategy.entry("L",strategy.long)\n    x = syminfo.mintick',[candle(0),candle(1)],{});
run('duplicate_out_of_order','indicator("order")\nvar n = 0\nn += 1\nx = time',[candle(0),candle(0),candle(-1)]);
run('cross_context_state','indicator("context")\nvar first = close\nx = close[1]\ny = syminfo.ticker',[candle(0,{symbol:'AAA'}),candle(1,{symbol:'BBB'})]);
run('array_bounds_default','indicator("array")\nvar a = array.new_float(1)\nx = array.get(a,0)\narray.set(a,3,9)\ny = array.size(a)\nz = array.get(a,99)');
run('direct_calc_tick','strategy("tick",calc_on_every_tick=true)\nx = barstate.isrealtime');
emit('direct_scanner_calc_tick',{result:new Scanner().scan('strategy("tick",calc_on_every_tick=true)')});
emit('ta_direct_numeric',{sma:TA.sma([1,2,3],3),ema:TA.ema([10,20,40],3),smaMissing:TA.sma([1,null,3],2),rsiMissing:TA.rsi([1,null,3],2),atrMalformed:TA.atr([2,3],[1,null],[1.5,2.5],2),crossMissing:TA.crossover([null,1],[0,0]),vwap:TA.vwap([10,20],[1,1]),stdev:TA.stdev([1,2,3],3)});
emit('parity_duplicates_timestamps',{result:Parity.compareSignalLists([{barIndex:1,direction:'buy',timestamp:100},{barIndex:1,direction:'buy',timestamp:100}],[{barIndex:1,direction:'buy',timestamp:999}])});
emit('parity_empty_unavailable',{result:Parity.compareSignalLists([],Parity.runPineParity({pineSource:'strategy("missing")\nx = syminfo.mintick',candles:[candle(0)]}))});
const s=new Session();
emit('session_ivb_first_bar',{result:s.update(candle(0)),state:s});
const importRoot=path.join(__dirname,'import-inputs'); fs.mkdirSync(importRoot,{recursive:true});
for(const [name,src] of [['accepted-invalid','indicator("bad")\nx = ta.nonexistent(close)'],['accepted-syntax','strategy("broken"'],['quote\'name','indicator("name")\nx = 1'],['basic-import','strategy("basic")\nstrategy.entry("L",strategy.long)']]) {
 const input=path.join(importRoot,name+'.pine'); fs.writeFileSync(input,src);
 const r=child.spawnSync(process.execPath,['pine-transpiler/tools/pine-import.js',input],{encoding:'utf8'});
 const out=path.join(root,'pine-transpiler/modules',name+'.js');
 let load;
 try {const mod=require(out); load={ok:true,name:mod.name,keys:Object.keys(mod)}; if(name==='basic-import')load.calls=[mod.evaluate({priceHistory:[candle(0)]}),mod.evaluate({priceHistory:[candle(0)]})];}catch(e){load={ok:false,error:err(e)};}
 emit('import_'+name,{source:src,exitStatus:r.status,stdout:r.stdout,stderr:r.stderr,generatedExists:fs.existsSync(out),generatedSha256:fs.existsSync(out)?crypto.createHash('sha256').update(fs.readFileSync(out)).digest('hex'):null,load});
}
