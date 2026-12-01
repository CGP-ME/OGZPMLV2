'use strict';
const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto');
const root=process.cwd();
const temp=fs.mkdtempSync('/tmp/pine-import-b-');
const importer=path.join(root,'pine-transpiler/tools/pine-import.js');
const Runtime=require(path.join(root,'pine-transpiler/core/PineRuntime'));
const candle=(close,i=0)=>({timestamp:Date.UTC(2026,0,2,15)+i*60000,open:close,high:close+1,low:close-1,close,volume:100});
function error(e){return {name:e.name,code:e.code||null,message:e.message};}
function run(name,source,sub='one'){
 const dir=path.join(temp,sub);fs.mkdirSync(dir,{recursive:true});
 const p=path.join(dir,name+'.pine');fs.writeFileSync(p,source);
 const child=cp.spawnSync(process.execPath,[importer,p],{cwd:root,encoding:'utf8'});
 const output=path.join(root,'pine-transpiler/modules',name+'.js');
 const report={name,source,cli:{status:child.status,signal:child.signal,stdout:child.stdout,stderr:child.stderr},outputExists:fs.existsSync(output)};
 if(report.outputExists){report.generatedSha256=crypto.createHash('sha256').update(fs.readFileSync(output)).digest('hex');
   try{delete require.cache[require.resolve(output)];const module=require(output);report.exports=Object.keys(module);report.loaded=true;return {report,module};}
   catch(e){report.loadError=error(e);}}
 return {report};
}
for(const [name,source] of [
 ['b-invalid-syntax','strategy("bad")\nx = ('],
 ['b-unsupported-request','strategy("bad")\nx = request.security(syminfo.tickerid,"D",close)'],
 ['b-refuse-varip','strategy("bad")\nvarip float x=0'],
 ["b-quote'name",'strategy("valid source")\nx = close']
]) console.log(JSON.stringify(run(name,source).report));
const first=run('b-collision','strategy("one")\nx=1');
const second=run('b-collision','strategy("two")\nx=2','two');
console.log(JSON.stringify({case:'same-basename',first:first.report,second:second.report,replaced:first.report.generatedSha256!==second.report.generatedSha256}));
const source='strategy("warm")\nif ta.sma(close,3)>0\n    strategy.entry("L",strategy.long)';
const warm=run('b-warm',source);const history=[candle(1,0),candle(2,1),candle(3,2)];
warm.report.firstCallWithThreeBars=warm.module.evaluate({priceHistory:history});
const direct=new Runtime(source);warm.report.directReplay=history.map(c=>direct.evaluate(c));console.log(JSON.stringify(warm.report));
const context=run('b-context','strategy("context")\nx=syminfo.ticker\nstrategy.entry("L",strategy.long)');
context.report.withHostContext=context.module.evaluate({priceHistory:[candle(100)],symbol:'AAA',timeframe:'1m',mintick:0.01,extras:{symbol:'AAA',timeframe:'1m',mintick:0.01}});console.log(JSON.stringify(context.report));
const shared=run('b-shared','strategy("shared")\nif close>0\n    strategy.entry("L",strategy.long)');
shared.report.first=shared.module.evaluate({priceHistory:[candle(100)],symbol:'AAA'});
shared.report.otherSymbol=shared.module.evaluate({priceHistory:[candle(200,1)],symbol:'BBB'});console.log(JSON.stringify(shared.report));
