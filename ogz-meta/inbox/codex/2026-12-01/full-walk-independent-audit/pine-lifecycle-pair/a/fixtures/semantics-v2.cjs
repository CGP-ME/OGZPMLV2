'use strict';
const fs = require('fs');
const path = require('path');
const child = require('child_process');
const root = process.cwd();
const Runtime = require(path.join(root, 'pine-transpiler/core/PineRuntime'));
const Scanner = require(path.join(root, 'pine-transpiler/core/PineFeatureScanner'));
const TA = require(path.join(root, 'pine-transpiler/core/PineTALib'));
const ctx = {symbol:'SYNTH',tickerid:'SYNTH:SYNTH',timeframe:'15',mintick:0.01};
const candle = (i, close=10+i) => ({timestamp:Date.UTC(2026,0,5,14,30)+i*900000,open:close-.1,high:close+.2,low:close-.2,close,volume:100});
const error = e => ({name:e.name,code:e.code||null,message:e.message});
const clean = value => JSON.parse(JSON.stringify(value,(_k,v)=>v===undefined?{type:'undefined'}:typeof v==='number'&&!Number.isFinite(v)?{type:String(v)}:v));
function run(name,body,bars=[candle(0)],options={hostContext:ctx}) {
 const row={case:name,source:body,bars,steps:[]};let r;
 try {r=new Runtime(body,options);}catch(e){row.loadError=error(e);}
 if(r)for(const c of bars) {
  try {row.steps.push({result:clean(r.evaluate(c)),state:clean(r.state),pendingEntry:clean(r.bridge.pendingEntry),pendingExit:clean(r.bridge.pendingExit)});}
  catch(e){row.steps.push({error:error(e),state:clean(r.state),pendingEntry:clean(r.bridge.pendingEntry),pendingExit:clean(r.bridge.pendingExit)});}
 }
 console.log(JSON.stringify(row));
}
run('function_local_sma','//@version=5\nindicator("fn sma")\nf(x) => ta.sma(x,2)\na = f(close)\nb = ta.sma(close,2)',[candle(0,10),candle(1,12),candle(2,14)],{});
run('function_return_declaration','//@version=5\nindicator("fn return")\nf(x) =>\n    answer = x + 1\ny = f(4)');
run('user_history_zero_explicit','//@version=5\nindicator("history")\nx = close\ny = x[0]',[candle(0),candle(1)]);
run('array_ta_argument_repeated','//@version=5\nindicator("arg")\nvar a = array.new_float(0)\nf() =>\n    array.push(a,close)\n    close\nx = ta.sma(f(),1)\nn = array.size(a)');
run('v5_strict_logic','//@version=5\nindicator("logic")\nvar a = array.new_float(0)\nf() =>\n    array.push(a,close)\n    true\nx = false and f()\nn = array.size(a)');
run('v6_lazy_logic','//@version=6\nindicator("logic")\nvar a = array.new_float(0)\nf() =>\n    array.push(a,close)\n    true\nx = false and f()\nn = array.size(a)');
run('v5_const_integer_division','//@version=5\nindicator("divide")\nx = 5 / 2');
run('v6_const_integer_division','//@version=6\nindicator("divide")\nx = 5 / 2');
run('v6_removed_when','//@version=6\nstrategy("when")\nstrategy.entry("L",strategy.long,when=false)');
run('error_pending_order','//@version=5\nstrategy("error")\nif bar_index == 0\n    strategy.entry("L",strategy.long)\n    s = "not a number"\n    n = int(s)',[candle(0),candle(1)]);
run('bad_candle_types','//@version=5\nstrategy("bad candle")\nif close > open\n    strategy.entry("L",strategy.long)',[{timestamp:1,open:'2',close:'10',high:'11',low:'1',volume:'1'}]);
run('derived_crossover','//@version=5\nindicator("derived")\na = ta.crossover(hl2,10)\nb = ta.crossover((high + low) / 2,10)',[candle(0,9),candle(1,11)]);
run('timeframe_month','//@version=5\nindicator("tf")\na = timeframe.period\nb = timeframe.multiplier\nc = timeframe.isminutes',[candle(0)],{hostContext:{symbol:'SYNTH',timeframe:'1M'}});
run('vwap_anchor','//@version=5\nindicator("vwap")\nx = ta.vwap(close,bar_index == 1)',[candle(0,10),candle(1,20)],{});
run('stdev_unbiased','//@version=5\nindicator("stdev")\nx = ta.stdev(close,2,false)',[candle(0,1),candle(1,3)],{});
run('input_override','//@version=5\nindicator("input")\nx = input.int(3,"Length")',[candle(0)],{hostContext:ctx,inputs:{Length:7}});
run('barstate_flags','//@version=5\nindicator("barstate")\na = barstate.islast\nb = barstate.isconfirmed\nc = barstate.isrealtime',[{...candle(0),closed:false,isFinal:false,realtime:true}]);
console.log(JSON.stringify({case:'ta_cross_missing_differential',direct:TA.crossover([null,1],[0,0]),note:'An unavailable prior comparator must not be silently coerced to zero.'}));
const dir=path.join(__dirname,'import-lifecycle');fs.mkdirSync(dir,{recursive:true});
for(const name of ['one','two'])fs.mkdirSync(path.join(dir,name),{recursive:true});
function importSource(which,source) {
 const file=path.join(dir,which,'same-name.pine');fs.writeFileSync(file,source);
 const r=child.spawnSync(process.execPath,['pine-transpiler/tools/pine-import.js',file],{encoding:'utf8'});
 return {status:r.status,stdout:r.stdout,stderr:r.stderr};
}
const modulePath=path.join(root,'pine-transpiler/modules/same-name.js');
const firstImport=importSource('one','//@version=5\nstrategy("first")\nif ta.sma(close,2) > 0\n    strategy.entry("L",strategy.long)');
const first=require(modulePath);
const firstResults=[first.evaluate({priceHistory:[candle(0),candle(1),candle(2)]}),first.evaluate({priceHistory:[candle(0),candle(1),candle(2)]})];
const secondImport=importSource('two','//@version=5\nstrategy("second")\nstrategy.entry("S",strategy.short)');
const second=require(modulePath);
console.log(JSON.stringify({case:'import_cache_warmup_collision',firstImport,firstResults,secondImport,sameObject:first===second,reloaded:second.evaluate({priceHistory:[candle(3)]}),exports:Object.keys(second)}));
delete require.cache[require.resolve(modulePath)];
const third=require(modulePath);console.log(JSON.stringify({case:'explicit_require_cache_clear',result:third.evaluate({priceHistory:[candle(3)]})}));
const shortKeySrc='//@version=5\nstrategy("shortkey")\nif close > open\n    strategy.entry("L",strategy.long)';
importSource('one',shortKeySrc);delete require.cache[require.resolve(modulePath)];
const shortKeyMod=require(modulePath);console.log(JSON.stringify({case:'generated_short_key_candle',result:shortKeyMod.evaluate({symbol:'SYNTH',timeframe:'15',priceHistory:[{t:1,o:10,h:12,l:9,c:11,v:100}]})}));
console.log(JSON.stringify({case:'scanner_string_comment',source:'indicator("http://example")\nstrategy("tick",calc_on_every_tick=true)',scan:new Scanner().scan('indicator("http://example")\nstrategy("tick",calc_on_every_tick=true)')}));
