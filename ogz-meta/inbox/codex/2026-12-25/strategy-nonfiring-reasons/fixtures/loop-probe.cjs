'use strict';
// Derived from the retained December 24 actual-method TPO/Hermes loop probe.
// Adds observation-only module-return capture and an isolated threshold contrast.
// Only fixture variant/receipt surfaces changed; production methods remain real.
const root=process.cwd();require(root+'/test/helpers/require-isolation.cjs')();
const fs=require('fs'),crypto=require('crypto');
const sourceMode=process.argv[6]||'candidate';
if(sourceMode==='before'){
 const before=JSON.parse(fs.readFileSync(__dirname+'/baseline-sources.json','utf8'));
 for(const [file,source] of Object.entries(before))fs.writeFileSync(file,source);
}
Object.assign(process.env,{PROFILE:'paper',WEBSOCKET_AUTH_TOKEN:'synthetic-fixture',ALPACA_API_KEY:'synthetic-fixture',ALPACA_API_SECRET:'synthetic-fixture',KRAKEN_API_KEY:'synthetic-fixture',KRAKEN_API_SECRET:'synthetic-fixture'});
const name=process.argv[2]||'TimeSeriesMomentum',shape=process.argv[3]||'rise';
const variant=process.argv[5]||'baseline';
const settings=JSON.parse(fs.readFileSync('config/settings.json'));settings.launchProfiles.paper.strategies.soloFilter=name.split(',');
const selectedNames=name.split(',');
for(const owner of selectedNames){
 const entry=settings.strategies[owner];
 if((variant==='shorts'||variant==='mirror-shorts')&&Object.hasOwn(entry,'allowShorts'))entry.allowShorts=true;
 if(variant==='confirm-required')entry.entryConfirmation.minimumConfirmations=3;
 if(variant==='size-half')entry.entryConfirmation.baseSizeMultiplier=.5;
 if(variant==='disabled')settings.launchProfiles.paper.pipeline['enable'+owner]=false;
}
if(variant.startsWith('tie')){
 for(const owner of selectedNames){settings.strategies[owner].confidenceBase=.85;settings.strategies[owner].maxConfidence=.85;}
 if(variant==='tie-htf')settings.strategies.EMATrendRetest.entryConfirmation.timeframes=['1h'];
}
if(variant==='confirm-ready')for(const owner of selectedNames)settings.strategies[owner].entryConfirmation.minimumConfirmations=3;
if(variant==='threshold-high'||variant==='mirror-threshold-high')settings.confidence.minStrategyConfidence=.99;
if(variant==='mixed-threshold')settings.confidence.minStrategyConfidence=.79;
if(variant==='tpo-vote')settings.strategies.OGZTPO.voteWeight=.5;
if(variant==='tpo-strength')settings.strategies.OGZTPO.strengthConfidenceMultiplier=1;
if(variant==='tpo-unused-controls'){const p=settings.strategies.OGZTPO;p.voteWeight=.5;p.confluenceBonusStrength=.2;for(const mode of Object.values(p.modes))mode.voteMultiplier*=2;}
if(variant==='masr-trend-off')settings.strategies.MADynamicSR.conditionFlags.trendGate=false;
if(variant==='nowick-touch')settings.strategies.NoWickImbalance.entryMode='tap';
if(variant==='rsi-filter-off')settings.strategies.RSI.regimeMaFilter.enabled=false;
const switches={EMASMACrossover:'enableEMACrossover',BreakRetest:'enableBreakRetest'};
for(const owner of selectedNames)settings.launchProfiles.paper.pipeline[switches[owner]||'enable'+owner]=variant!=='disabled';
// Only isolated selection, never production settings. No behavior mocked.
fs.writeFileSync('config/settings.json',JSON.stringify(settings));
const C=require(root+'/foundation/ConfigLoader');const snap=C.load({loadDotenv:false,silent:true});
const {StrategyOrchestrator}=require(root+'/core/StrategyOrchestrator');
const {IndicatorCalculator:I}=require(root+'/core/IndicatorCalculator');
const {RegimeDetector}=require(root+'/core/RegimeDetector');
const so=new StrategyOrchestrator({mtfBaseTimeframe:'15m'});
const moduleReturns=[]; const observedModules=new WeakSet();
const getScopedModule=so._getSymbolStrategyModule.bind(so);
so._getSymbolStrategyModule=function(...args){
 const module=getScopedModule(...args);
 if(selectedNames.includes(args[0])&&!observedModules.has(module)){
  observedModules.add(module);
  for(const method of ['update','feedCandle','evaluate'])if(typeof module[method]==='function'){
   const original=module[method];
   module[method]=function(...input){const result=original.apply(this,input);moduleReturns.push({owner:args[0],method,result:structuredClone(result)});return result;};
  }
 }
 return module;
};
const scope={brokerId:'alpaca',accountId:'synthetic-fixture',accountIdSource:'fixture',assetClass:'stocks',executionMode:'paper'};
const symbol='SYNTH',tf='15m',end=Date.parse('2026-12-18T16:00:00Z');
function history(frame,shape){const ms={'15m':900000,'1h':3600000,'4h':14400000,'1d':86400000}[frame];return Array.from({length:240},(_,j)=>{let c=100+j*.12;if(shape==='fall')c=140-j*.12;if(shape==='flat')c=110;if(shape==='dip')c=j<230?100+j*.12:127.6-(j-229)*.5;if(shape==='breakout')c=j<239?110+Math.sin(j)*.2:114;const o=j===0?c:c+(shape==='fall'?.08:-.08);return {...scope,symbol,timeframe:frame,t:end-(240-j)*ms,etime:end-(239-j)*ms,historyComplete:true,o,h:Math.max(o,c)+.25,l:Math.min(o,c)-.25,c,v:1000};});}
const candles=history(tf,shape);
if(shape.startsWith('sms')){
 const rows=[];for(let d=0;d<7;d++)for(let b=0;b<26;b++){
 const t=Date.parse('2026-12-08T14:30:00Z')+d*86400000+b*900000;
 rows.push({...scope,symbol,timeframe:tf,t,etime:t+900000,historyComplete:true,o:110,c:110.05,h:110.3,l:109.7,v:1000});}
 const t=Date.parse('2026-12-18T14:30:00Z');
 for(let j=0;j<6;j++)rows.push({...scope,symbol,timeframe:tf,t:t+j*900000,etime:t+(j+1)*900000,historyComplete:true,o:110,c:110.05,h:110.3,l:109.7,v:1000});
 if(shape!=='sms-flat'){
 Object.assign(rows.at(-2),{o:110,c:110.1,h:110.3,l:108.5,v:4000});
 Object.assign(rows.at(-1),{o:110.05,c:110.6,h:110.65,l:110,v:3000});}
 candles.splice(0,candles.length,...rows);
}
if(shape==='sms-flat')for(const row of candles.slice(-4))Object.assign(row,{o:110.05,c:110.05,h:110.05,l:110.05});
if(shape.startsWith('tpo'))for(let j=0;j<candles.length;j++){
 const c=shape==='tpo-flat'?110:110+Math.sin(j*.22)*4;
 Object.assign(candles[j],{o:c-.08,c,h:c+.3,l:c-.3});}

if(shape==='ma-touch')Object.assign(candles.at(-1),{o:127.3,h:127.9,l:127.2,c:127.6});
if(shape.startsWith('battle')){
 for(let j=0;j<candles.length;j++){const c=110+Math.sin(j*Math.PI/10)*.8;Object.assign(candles[j],{o:c-.1,c,h:c+.2,l:c-.2});}
 const values=[[110.8,112,110.6,111.6],[111.5,111.7,110.95,111.3],[111.3,111.5,110.95,111.2],[111.15,112.5,111,112.3]];
 for(let j=0;j<4;j++){const [o,h,l,c]=values[j];Object.assign(candles[candles.length-4+j],{o,h,l,c});}
 if(shape==='battle-miss')Object.assign(candles.at(-1),{o:111.2,h:111.4,l:111.1,c:111.25});
}
if(shape.startsWith('sweep')){
 const start=Date.parse('2026-12-18T14:30:00Z');
 const values=[[128.3,129.1,127.8,128.4],[127.7,127.8,127.2,127.4],[127.3,127.6,126.5,127.5]];
 if(shape==='sweep-limit'){values[1]=[127.5,127.7,127.1,127.3];values[2]=[127.2,127.7,127,127.6];}
 if(shape==='sweep-miss')values[2]=[127.3,127.6,127.2,127.5];
 for(let j=0;j<3;j++){const [o,h,l,c]=values[j];Object.assign(candles[candles.length-3+j],{o,h,l,c,t:start+j*900000,etime:start+(j+1)*900000});}
 for(let j=0;j<candles.length-3;j++){candles[j].t=start-(candles.length-3-j)*900000;candles[j].etime=candles[j].t+900000;}
}
if(shape==='engulf'){
 Object.assign(candles.at(-2),{o:128,c:127,h:128.2,l:126.8});
 Object.assign(candles.at(-1),{o:126.8,c:130,h:130.2,l:126.6});
}
if(shape.startsWith('nowick')){
 for(let j=0;j<candles.length;j++){const c=100+j*.1+Math.sin(j*Math.PI/2)*.8;Object.assign(candles[j],{o:c-.1,c,h:c+.3,l:c-.4});}
 Object.assign(candles.at(-2),{o:123.5,l:123.5,c:124.2,h:124.3});
 Object.assign(candles.at(-1),shape==='nowick-miss'?{o:124,c:124.4,h:124.5,l:123.9}:{o:124,c:124.1,h:124.4,l:123.4});
}
if(shape==='nowick-no-reject')Object.assign(candles.at(-1),{o:123.6,h:123.7,l:123.3,c:123.45});
if(shape.startsWith('orb')){
 const start=Date.parse('2026-12-18T14:30:00Z');
 const values=shape==='orb-flat'?[[100,101,99,100],[100,101,99,100],[100,101,99,100],[100,101,99,100]]:[[100,101,99,100],[101,102,100.8,101.8],[101.8,103,101.5,102.8],[103.2,104,103.1,103.8]];
 candles.splice(-4,4,...values.map(([o,h,l,c],j)=>({...scope,symbol,timeframe:tf,t:start+j*900000,etime:start+(j+1)*900000,historyComplete:true,o,h,l,c,v:1000})));
 // Keep warmup chronological and before opening range, not future candles.
 for(let j=0;j<candles.length-4;j++){candles[j].t=start-(candles.length-4-j)*900000;candles[j].etime=candles[j].t+900000;}
}
if(variant.startsWith('mirror')){
 for(const row of candles){const {o,h,l,c}=row;Object.assign(row,{o:240-o,h:240-l,l:240-h,c:240-c});}
}
for(const f of (variant==='confirm-required'?[]:['1h','4h','1d']))for(const bar of history(f,shape)){if(variant.startsWith('mirror')){const {o,h,l,c}=bar;Object.assign(bar,{o:240-o,h:240-l,l:240-h,c:240-c});}so.ingestMarketCandle(symbol,bar);}for(const bar of candles)so.ingestMarketCandle(symbol,bar);
const mtf=so.captureDecisionMtf(symbol,candles.at(-1));const indicators=I.calculateAll(candles);indicators.sma200=I.calculateSMA(candles,200);indicators.ema20=I.calculateEMA(candles,20);
const detected=new RegimeDetector(C.get('regimeDetection')).detect(indicators,candles,{timeframe:tf,atrPeriod:14});const regime={...detected,currentRegime:detected.regime};
const extras={...scope,symbol,timeframe:tf,price:candles.at(-1).c,mtf,strategyHistory:{}};

const IndicatorEngine=require(root+'/core/indicators/IndicatorEngine');
const {EnhancedPatternChecker}=require(root+'/core/EnhancedPatternRecognition');
const State=require(root+'/core/StateManager');const TradingLoop=require(root+'/core/TradingLoop');
const Executor=require(root+'/core/OrderExecutor');const Router=require(root+'/core/OrderRouter');
const Alpaca=require(root+'/brokers/AlpacaAdapter');const {TradeJournalBridge}=require(root+'/core/TradeJournalBridge');
async function main(){
 const sm=State.getInstance();await sm.initializeFreshState(Number(process.argv[4]||100000),{source:'synthetic fixture'});
 let clock=candles.at(-1).etime;Date.now=()=>clock;
 const frames=[],executions=[],handoffs=[],sequence=[],evaluations=[];
 const evaluate=so.evaluate.bind(so);so.evaluate=(...args)=>{const value=evaluate(...args);evaluations.push(structuredClone(value));return value;};
 const router=new Router();router.registerBroker(new Alpaca({mode:'paper',apiKey:'synthetic',apiSecret:'synthetic',accountId:scope.accountId}),[symbol]);
 const engine=new IndicatorEngine({...C.get('indicators.engine'),...C.get('internals.indicators.engine'),symbol,tf});
 const patternChecker=new EnhancedPatternChecker();
 const vp=new (require(root+'/core/VolumeProfile'))(()=>C.get('strategies.VolumeProfile'));
 let currentHistory=candles;
 const ec={config:{...scope,timeframe:tf},candleTimeframe:tf,paperTrading:true,backtestMode:false,backtestFast:true,executionMode:'paper',orderRouter:router,
  regimeDetection:C.get('regimeDetection'),patternChecker,strategyOrchestrator:so,
  dashboardWs:{readyState:1,bufferedAmount:0,send:x=>frames.push(JSON.parse(x))},traceEventMaxBufferedBytes:10000000,
  getSymbolTimeframeContext:()=>({timeframe:tf,priceHistory:currentHistory,retainedHistory:currentHistory,marketData:currentHistory.at(-1),indicatorEngine:engine,volumeProfile:vp,fibonacciDetector:null}),
  broadcastPatternAnalysis:(patterns,indicators,symbol)=>frames.push({type:'fixture_pattern_output',patterns,indicators,symbol})};
 const journal=new TradeJournalBridge({readRuntimeScope:()=>({...scope,symbol,timeframe:tf}),readState:()=>sm.getState(),readReplayHistory:()=>({ok:true,priceHistory:currentHistory}),readDashboardSocket:()=>null,emitTrace:(event,fields)=>frames.push({type:'fixture_journal_trace',event,fields})},{...C.get('internals.journal'),journalRoot:'data/fixture-journal',startingBalance:100000});
 ec.runner={journalBridge:journal};
 const ex=new Executor(ec);ec.orderExecutor=ex;
 ec.executeTrade=async(...args)=>{handoffs.push(structuredClone({decision:args[0],selected:args[6]}));const result=await ex.executeTrade(...args);executions.push(result);return result;};
 const loop=new TradingLoop(ec);let error=null;
 try{
  const startIndex=shape.startsWith('tpo')?0:shape.startsWith('battle')?candles.length-4:shape.startsWith('sweep')?candles.length-3:shape.startsWith('orb')?candles.length-4:shape.startsWith('nowick')?candles.length-2:candles.length-1;
  for(let j=0;j<candles.length;j++){
   engine.updateCandle(candles[j]);if(j<startIndex)continue;
   currentHistory=candles.slice(0,j+1);clock=candles[j].etime;sm.updateLastPrice(symbol,candles[j].c,clock);
   vp.update(candles[j],currentHistory);
   const captured=loop.captureDecisionInput(symbol,tf);
   await loop._analyze(symbol,`fixture-${name}-${j}`,tf,captured);
   sequence.push({j,regime:ec.marketRegime,positions:sm.get('activeTrades').size,pending:sm.getBrokerOrders().filter(x=>!x.settled).length});
   if(shape.startsWith('tpo')&&sm.get('activeTrades').size)break;
  }
 }catch(e){error={message:e.message,stack:e.stack};}
 const pendingBefore=sm.getBrokerOrders(),before=structuredClone(Array.from(sm.get('activeTrades').values()));let reconciliation=null,pendingReload=null;
 if(pendingBefore.some(o=>!o.settled)){
  sm.save();pendingReload=new State.StateManager().getBrokerOrders();
  const follow={...candles.at(-1),t:clock,etime:clock+900000,...(variant==='mirror'?{o:136.6,h:137.1,l:136,c:136.8}:{o:103.4,h:104,l:102.9,c:103.2})};if(variant==='pending-no-touch')Object.assign(follow,{o:105,h:106,l:104.5,c:105.5});
  if(variant==='pending-expiry')Object.assign(follow,{t:Date.parse('2026-12-18T21:15:00Z'),etime:Date.parse('2026-12-18T21:30:00Z'),o:105,h:106,l:104.5,c:105.5});
  clock=follow.etime;
  reconciliation=await ex.reconcileBrokerOrders({symbol,candle:follow});
 }
 sm.save();const reload=new State.StateManager();
 const journals=[];for(const bundle of journal._journalBundles.values())if(bundle.journal)journals.push({scope:bundle.scope,rows:fs.readFileSync(bundle.journal.paths.ledger,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse)});
 const source={};for(const f of Object.keys(require.cache).filter(p=>p.startsWith(root+'/')&&!p.includes('/node_modules/')))source[f.slice(root.length+1)]=crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
 if(shape.startsWith('tpo')){const retained=frames.filter(x=>x.type!=='fixture_pattern_output');frames.splice(0,frames.length,...retained.slice(-40));}
 function emitReceipt(text){const b=Buffer.from('RECEIPT_GZIP '+require('zlib').gzipSync(text).toString('base64')+'\n');let off=0;while(off<b.length)off+=fs.writeSync(1,b,off,Math.min(8192,b.length-off));}
 emitReceipt('RECEIPT_JSON '+JSON.stringify({name,shape,variant,sourceMode,synthetic:true,moduleReturns,minimumStrategyConfidence:C.get('confidence.minStrategyConfidence'),tpoSettings:C.get('strategies.OGZTPO'),tpoDescriptors:Object.fromEntries(Object.entries(C.getSettingsView().fields).filter(([path])=>path.startsWith('strategies.OGZTPO.'))),limits:['actual captureDecisionInput and _analyze; queue/session-router ingress not exercised','native indicator engine and empty isolated pattern memory','synthetic transport records production dashboard payload; no browser observation','paper simulation only, OHLC model is not proof of real fills','notification branch skipped using backtestFast'],input:{generator:'ogz-meta/inbox/codex/2026-12-25/strategy-nonfiring-reasons/fixtures/loop-probe.cjs',shape,balance:Number(process.argv[4]||100000),lastCandles:candles.slice(-4)},sequence,evaluations,handoffs,executions,before,pendingBefore,pendingReload,reconciliation,reloaded:Array.from(reload.get('activeTrades').values()),orders:reload.getBrokerOrders(),journals,frames,error,source,configuration:C.getReceipt()},null,2)+'\n');
 if(patternChecker.memory.saveTimer)clearInterval(patternChecker.memory.saveTimer);
}
main().then(()=>process.exit(0)).catch(e=>{console.error(e.stack);process.exit(1);});