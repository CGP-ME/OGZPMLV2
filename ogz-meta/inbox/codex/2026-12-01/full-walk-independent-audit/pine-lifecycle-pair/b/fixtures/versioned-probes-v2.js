'use strict';
const path=require('path'),crypto=require('crypto');
const Runtime=require(path.join(process.cwd(),'pine-transpiler/core/PineRuntime'));
const candle=(close,i=0)=>({timestamp:Date.UTC(2026,0,5,15)+i*60000,open:close,high:close+1,low:close-1,close,volume:100});
const replacer=(k,v)=>v===undefined?'__undefined__':typeof v==='symbol'?v.toString():typeof v==='function'?'__function__':typeof v==='number'&&!Number.isFinite(v)?String(v):v;
function run(id,body,version=5,bars=[candle(100)],options={}){
 const source='//@version='+version+'\nstrategy("'+id+'")\n'+body;
 const record={id,version,source,sha256:crypto.createHash('sha256').update(source).digest('hex'),bars:[]};
 try{const r=new Runtime(source,options);for(const c of bars){let signal,error;try{signal=r.evaluate(c)}catch(e){error={name:e.name,code:e.code,message:e.message}}
 record.bars.push(JSON.parse(JSON.stringify({signal,error,state:r.state,positionSize:r.bridge.position_size,pendingEntry:r.bridge.pendingEntry},replacer)));}}
 catch(e){record.loadError={name:e.name,code:e.code,message:e.message}}
 console.log(JSON.stringify(record,replacer));
}
run('v5-history','a=close\np=close[1]\nz=a[0]',5,[candle(1),candle(2,1)]);
run('v5-for-down','n=0\nfor i=3 to 1\n    n+=1\nplot(n)');
run('v6-for-down','n=0\nfor i=3 to 1\n    n+=1\nplot(n)',6);
run('v5-while-bound','n=0\nwhile n<1002\n    n+=1\nfinished=n==1002\nplot(n)');
run('v5-block-scope','x=1\nif true\n    x=2\ny=x\nplot(y)');
run('v5-function-var','f()=>\n    var n=0\n    n+=1\n    n\nx=f()\nplot(x)',5,[candle(1),candle(2,1),candle(3,2)]);
for(const v of [5,6]){
 run('v'+v+'-lazy','var a=array.new_int(0)\nf()=>\n    array.push(a,1)\n    true\nx=false and f()\nn=array.size(a)\nplot(n)',v);
 run('v'+v+'-integer-division','const int a=5\nconst int b=2\nx=a/b\nplot(x)',v);
}
run('v5-named-ta','x=ta.sma(source=close,length=2)\nplot(x)',5,[candle(1),candle(2,1)]);
run('v5-one-arg-highest','x=ta.highest(2)\nplot(x)');
run('v5-string-condition','s=str.contains("abc","z")\nif s\n    strategy.entry("L",strategy.long)');
run('v5-entry-when','strategy.entry("L",strategy.long,when=false)');
run('v5-named-entry','strategy.entry(id="L",direction=strategy.long,qty=3)');
run('v5-stop-entry','strategy.entry("L",strategy.long,qty=3,stop=999)',5,[candle(100),candle(101,1)]);
run('v5-close-wrong-id','if bar_index==0\n    strategy.entry("L",strategy.long)\nif bar_index==1\n    strategy.close("OTHER")',5,[candle(100),candle(101,1)]);
run('v5-rounding','x=ta.sma(close,2)\ny=math.round(1.2345,2)\nplot(x)',5,[candle(1),candle(2,1)],{mintick:1});
run('v5-cross-hl2','x=ta.crossover(hl2,1.5)\nplot(x?1:0)',5,[candle(1),candle(2,1)]);
run('v5-array-default','a=array.new_float(2)\nx=array.get(a,0)\nplot(x)');
run('v5-typed-decl','int x=1.5\nplot(x)');
run('v5-function-final-decl','f(x)=>\n    z=x+1\na=f(close)\nplot(a)');
