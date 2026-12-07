'use strict';
const fs=require('fs'), path=require('path'), crypto=require('crypto'), vm=require('vm');
const assert=require('assert/strict'), req=f=>require(path.resolve(f));
req('test/helpers/require-isolation.cjs')();
const phase=process.argv[2]; assert.ok(['before','after'].includes(phase));
const identity=require('./source.json');
if(phase==='before') for(const [file,body] of Object.entries(require('./before-files.json'))) fs.writeFileSync(file,body);
const hashes={...identity.hashes,...(phase==='before'?identity.beforeHashes:{})};
const verify=()=>{for(const [file,hash] of Object.entries(hashes)) assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),hash,file);};
verify();
const scratch=fs.mkdtempSync('/tmp/sms-receipt-');process.env.PROFILE='paper';
process.env.DOTENV_CONFIG_PATH=path.join(scratch,'synthetic.env');
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH,'ALPACA_API_KEY=synthetic\nALPACA_API_SECRET=synthetic\nKRAKEN_API_KEY=synthetic\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic\n');
const Config=req('foundation/ConfigLoader');Config.load({silent:true});
const {StrategyOrchestrator}=req('core/StrategyOrchestrator'), Loop=req('core/TradingLoop');
const SMS=req('modules/SmartMoneySweep'), state=req('core/StateManager').getInstance();
const autopsy=req('core/DecisionAutopsyLogger');
const classifier=new SMS(()=>Config.get('strategies.SmartMoneySweep'));
const span=900000,end=Date.parse('2026-12-04T19:00:00Z');
function candles(count){return Array.from({length:count},(_,i)=>{const t=end-(count-i)*span,price=100+Math.sin(i/4);return {symbol:'BTC-USD',timeframe:'15m',brokerId:'kraken',t,timestamp:t,etime:t+span,o:price,h:price+2,l:price-2,c:price+1,v:100+i%29,historyComplete:true};});}
function element(){return {textContent:'',innerHTML:'',dataset:{},style:{},classList:{add(){},remove(){}},appendChild(){},addEventListener(){},removeEventListener(){},querySelector(){return null;}};}
const refs=new Map(['fresh','symbol','tf','account','position','balance','realized','trades','mode','reason','reasonMeta','trace','traceMeta','todayTrades','todayPnl','todayWR','streak','tradesMeta','tradeList'].map(k=>[k,element()]));
const root=element();root.querySelector=s=>refs.get(/data-k="([^"]+)"/.exec(s)?.[1])||null;
const handlers={},socket={registerHandler(type,fn){handlers[type]=fn;}};let panel;
const browser={console,localStorage:{getItem(){return null;}},setInterval(){return 1;},clearInterval(){},setTimeout(){},document:{getElementById(id){return id==='liveReport'?root:null;},createElement:element,createDocumentFragment:element,addEventListener(){},head:{appendChild(){}}},window:{OGZ:{get(name){return name==='Socket'?socket:null;},register(name,value){if(name==='LiveReport')panel=value;}}}};
browser.window.document=browser.document;browser.window.window=browser.window;vm.createContext(browser);vm.runInContext(fs.readFileSync('public/js/panels/live-report.js','utf8'),browser);panel.init();assert.equal(typeof handlers.trace_event,'function');
const results=[];
async function run(mode){
 state.set('activeTrades',new Map());state.set('balance',10000);state.set('position',0);
 const history=candles(mode==='shortage'?250:700),working=history.slice(-250),latest=working.at(-1);
 const orch=new StrategyOrchestrator({mtfBaseTimeframe:'15m'}),sms=orch.strategies.find(s=>s.name==='SmartMoneySweep');
 // Exercise actual SMS and real result branches with a controlled competing signal.
 const entries=[sms];if(mode==='winner')entries.push({name:'EMASMACrossover',evaluate:()=>({direction:'buy',confidence:0.95,reason:'controlled competing candidate'})});
 orch.registeredStrategies=entries;orch.strategies=entries;
 const scope=frame=>({symbol:'BTC-USD',timeframe:frame,brokerId:'kraken',accountId:'synthetic-account',assetClass:'crypto',executionMode:'paper'});
 const marketData={...latest,price:latest.c,volume:latest.v},sent=[],traceId='sms_history_'+phase+'_'+mode,handed=[];
 let actualResult;const realEvaluate=orch.evaluate.bind(orch);orch.evaluate=(...args)=>{actualResult=realEvaluate(...args);return actualResult;};
 const ctx={candleTimeframe:'1h',config:{...scope('1h'),evalTraceEnabled:true,traceEventMaxBufferedBytes:1048576},marketData,backtestMode:false,backtestFast:true,paperTrading:true,
  dashboardWs:{readyState:1,bufferedAmount:0,send(body){sent.push(JSON.parse(body));}},
  getSymbolTimeframeContext(){return {timeframe:'15m',marketData,fibonacciDetector:null};},
  runner:{isSessionRoutingActive(){return true;},getCandleScopeEnvelope({timeframe}){return scope(timeframe);}},
  patternChecker:{analyzePatterns(){return [];}},broadcastPatternAnalysis(){},regimeDetection:Config.get('regimeDetection'),
  orderExecutor:{getOccupiedEntrySymbols(){return new Set();}},strategyOrchestrator:orch,
  executeTrade:async(...args)=>{handed.push(args[0].action);return {...scope('15m'),success:false,reason:'fixture_capture_only',orderAccepted:false,stateMutationSucceeded:false};}};
 const logs=[],log=console.log;console.log=(...args)=>{logs.push(args.join(' '));log(...args);};
 try{await new Loop(ctx)._analyze('BTC-USD',traceId,'15m',{priceHistory:working,marketData,strategyHistory:{source:'CandleStore',symbol:'BTC-USD',timeframe:'15m',cutoff:latest.etime,candles:history},
  indicators:{atr:1,rsi:55,macd:0.1,macdSignal:0.05,adx:25,ema20:latest.c,ema50:latest.c,superTrendDirection:'bullish'},structure:{supports:[],resistances:[]},executionEventTimeMs:latest.etime,
  emaCrossoverSignal:null,maDynamicSRSignal:null,liquiditySweepSignal:null,volumeProfile:null,mtf:orch.captureDecisionMtf('BTC-USD',latest)});}finally{console.log=log;}
 const readiness=orch.symbolStrategyModules.get('SmartMoneySweep').get('BTC-USD').get('15m').historyStatus;
 assert.equal(readiness.status,mode==='shortage'?'unavailable':'ready');
 assert.equal(actualResult.action,mode==='shortage'?'HOLD':'BUY');
 const messages=sent.filter(x=>x.event==='STRATEGY_HISTORY'),published=logs.filter(x=>x.includes('[EVAL-TRACE][STRATEGY_HISTORY]'));
 assert.equal(messages.length,phase==='after'?1:0);assert.equal(published.length,messages.length);
 let rendered=null;
 if(phase==='after'){
  assert.deepEqual(actualResult.historyReadiness,[readiness]);const m=messages[0];assert.equal(m.traceId,traceId);assert.equal(m.timeframe,'15m');assert.equal(m.fields.selected,readiness.selected);assert.equal(m.brokerId,'kraken');assert.equal(m.executionMode,'paper');
  handlers.trace_event(m);rendered=refs.get('trace').textContent;assert.ok(rendered.includes('STRATEGY_HISTORY'));assert.ok(!rendered.includes('UNMAPPED'));assert.ok(rendered.includes('qualified '+readiness.qualified));assert.ok(rendered.includes('selected '+readiness.selected));
 }
 const saved=fs.readFileSync(autopsy.fileForDate(),'utf8').trim().split('\n').map(JSON.parse).find(r=>r.traceId===traceId);assert.ok(saved);assert.equal(saved.timeframe,'15m');assert.equal(state.getTradesBySymbol('BTC-USD').length,0);
 results.push({mode,action:actualResult.action,readiness,stdoutEvents:published.length,websocketEvents:messages.length,rendered,analysisTraceId:traceId,savedDecision:saved.decision.action,capturedHandoffs:handed,actualFills:0});
}
(async()=>{for(const mode of ['shortage','ready_signal','winner'])await run(mode);verify();console.log('SMS_RECEIPT_RESULT='+JSON.stringify({phase,sourceFilesVerified:Object.keys(hashes).length,results,limits:'Actual orchestrator, SMS, TradingLoop, TraceSpine and live-report handlers; controlled candles, competing signal, DOM and execution boundary. No host orders, broker or visual browser proof.'}));process.exit(0);})().catch(e=>{console.error(e.stack);process.exit(1);});
