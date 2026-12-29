'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const h = require('./state-support.cjs');
const root = process.cwd();
const repaired = process.argv.includes('--repaired');
const SessionRouter = require(root + '/core/SessionRouter');
const TradingLoop = require(root + '/core/TradingLoop');
const { emitTrace, createTraceId } = require(root + '/core/TraceSpine');
const { normalizeOhlc, normalizeVolume, toTimestampMs } = require(root + '/foundation/ohlc-normalize');
const { confirmedClosedCandleAtBoundary } = require(root + '/core/ReplayClosedCandleBoundary');
const source = fs.readFileSync('run-empire-v2.js','utf8');
const ast = require('acorn').parse(source,{ecmaVersion:'latest'});
let callback;
require('acorn-walk').simple(ast,{VariableDeclarator(n){if(n.id.name==='ohlcHandler')callback=n.init;}});
assert.ok(callback);
const owner = ast.body.find(n=>n.type==='ClassDeclaration'&&n.id.name==='OGZPrimeV14Bot');
const names=['_quarantineCandleDataSymbol','_resolveCandleDataHalt','_trackRuntimeOperation',
  '_activeTimeframeSilenceLimitMs','_getSilentNativeFrames','_normalizeHydrationCandle'];
const methods=owner.body.body.filter(n=>names.includes(n.key.name));
assert.equal(methods.length,names.length);
const functions=ast.body.filter(n=>n.type==='FunctionDeclaration'&&
  ['normalizeRuntimeSymbol','normalizeOhlcForProcessor','ohlcTimestampMs','describeSymbolContexts'].includes(n.id.name));
const context={Date,console,Map,Set,Promise,stateManager:h.state,emitTrace,createTraceId,
  normalizeOhlc,normalizeVolume,toTimestampMs,confirmedClosedCandleAtBoundary,
  captureRuntimeFatal:(...args)=>assert.fail(JSON.stringify(args)),runtimeAuditSink:{redactForOutput:x=>x}};
const construct=vm.runInNewContext(functions.map(n=>source.slice(n.start,n.end)).join('\n')+
  '\n(class RunnerOwner {'+methods.map(n=>source.slice(n.start,n.end)).join('\n')+
  '\nhandler(){return '+source.slice(callback.start,callback.end)+';} })',context);
function makeBot(){
  const bot=new construct(),d=h.driver();
  const frames=new Map(['AAPL','MSFT'].map(symbol=>[symbol,{priceHistory:[],lastNativeData:null}]));
  const scope={...h.scope('AAPL'),sessionRouterEpoch:7,sessionRouterTransitionId:'synthetic-epoch'};
  const broker={fromBrokerSymbol:x=>x,getBrokerName:()=> 'alpaca',config:{mode:'paper'},
    getPositions:async()=>[],getOpenOrders:async()=>[],getBalance:async()=>({USD:20000}),
    getAccountIdentity:()=>({brokerId:'alpaca',accountId:scope.accountId,accountIdSource:'broker'})};
  Object.assign(bot,{config:{...h.loaded.config,executionMode:'paper'},candleTimeframe:'1m',
    observationTimeframes:['1m'],evaluationTimeframes:['1m'],timeframeDiagnostics:{},_runtimeOperations:new Map(),
    candleAggregator:{getIntervalMs:()=>60000},livenessWatchdogStartedAt:h.getNow(),
    symbolContexts:frames,getSymbolTimeframeContext:s=>frames.get(s),
    getCandleScopeEnvelope:()=>scope,syncDashboardRuntimeScope:()=>{},handled:[],analyses:[],
    handleMarketData(event){this.handled.push(event);return {acceptedAsNew:true};},
    runTradingCycle(...args){this.analyses.push(args);}});
  bot.tradingLoop=new TradingLoop(bot);
  bot.tradingLoop.captureDecisionInput=()=>({priceHistory:[{...scope,t:h.getNow()-60000,etime:h.getNow(),c:101}]});
  bot.sessionRouter=Object.create(SessionRouter.prototype);
  Object.assign(bot.sessionRouter,{stateManager:h.state,clock:h.getNow,ctx:{config:bot.config,orderExecutor:d.ex},
    executeTrade:d.ex.executeTrade.bind(d.ex),activeCallbackEpoch:7,activeSession:'stocks',
    activeBroker:broker,stockSymbols:['AAPL','MSFT'],cryptoSymbols:['BTC-USD'],transitionInProgress:false});
  return {bot,frames,broker,scope,driver:d,handler:bot.handler()};
}
async function drain(bot){
  const results=[];
  while(bot._runtimeOperations.size)results.push(...await Promise.all([...bot._runtimeOperations.keys()]));
  await bot.tradingLoop.waitForPendingOperations();return results;
}
function event(volume,symbol='AAPL',array=false){
  const data={t:h.getNow()-60000,etime:h.getNow(),o:100,h:102,l:99,c:101,
    ...(volume===undefined?{}:{v:volume})};
  return {symbol,timeframe:'1m',priceTimestamp:h.getNow(),sourceEventTime:h.getNow(),
    sourceEventKind:'synthetic_native_bar',candleClosed:true,sessionRouterEpoch:7,
    sessionRouterBrokerId:'alpaca',sessionRouterTransitionId:'synthetic-epoch',
    data:array?[data.t,data.etime,100,102,99,101,null,volume,null]:data};
}
async function main(){
  const records=[];
  const values=[['absent',undefined],['null',null],['blank',''],['boolean',false],
    ['malformed','12bad'],['negative',-1],['infinite',Infinity],['zero',0],['positive',100],['numeric_string','100']];
  for(const array of [false,true]) for(const [name,volume] of values){
    h.reset();await h.open(array?'short':'long');const x=makeBot();
    x.handler(event(volume,'AAPL',array));const results=await drain(x.bot);
    const valid=['zero','positive','numeric_string'].includes(name);
    const before={handled:x.bot.handled.length,analyses:x.bot.analyses.length,
      halt:h.state.isSymbolHalted('AAPL','native_feed_unavailable'),remaining:h.state.getTradesBySymbol('AAPL').length,
      alarm:results.find(r=>r?.status==='invalid_volume')||null,closed:h.state.get('closedTrades')};
    if(repaired){assert.equal(before.halt,!valid);assert.equal(before.handled,valid?1:0);
      assert.equal(before.remaining,valid?1:0);if(!valid){assert.equal(before.analyses,0);assert.ok(before.alarm);}}
    // Feed a second symbol and execute its ordinary paper entry through the real executor.
    x.handler(event(100,'MSFT'));await drain(x.bot);
    const healthy=await h.submit(x.driver,'long','MSFT',10);
    assert.equal(h.state.isSymbolHalted('MSFT'),false);
    assert.equal(h.state.getTradesBySymbol('MSFT').length,1,JSON.stringify(healthy));
    let recovery=null;
    if(before.halt){
      const nativeStillMissing=await x.bot._resolveCandleDataHalt('AAPL',[{timeframe:'1m',timeframeMs:60000,
        scopeEnvelope:x.scope,restRequestStartedAt:h.getNow(),candles:[{etime:h.getNow()}]}],x.broker,()=>true,'native_feed_unavailable');
      assert.equal(nativeStillMissing.reason,'native_feed_still_unavailable');
      x.handler(event(100));await drain(x.bot);
      x.frames.get('AAPL').lastNativeData={...x.scope,eventTimeMs:h.getNow()};
      const restored=x.bot._normalizeHydrationCandle(event(100).data,'AAPL','1m',60000);
      assert.ok(restored);
      recovery=await x.bot._resolveCandleDataHalt('AAPL',[{timeframe:'1m',timeframeMs:60000,
        scopeEnvelope:x.scope,restRequestStartedAt:h.getNow(),candles:[restored]}],x.broker,()=>true,'native_feed_unavailable');
      assert.equal(recovery.status,'recovered',JSON.stringify(recovery));assert.equal(h.state.isSymbolHalted('AAPL'),false);
    }
    records.push({name,shape:array?'array':'object',before,healthySymbolEntry:healthy,healthySymbolPositions:h.state.getTradesBySymbol('MSFT').length,recovery});
  }
  const hashes=Object.fromEntries(Object.keys(require.cache).filter(f=>f.startsWith(root+'/')&&!f.includes('/node_modules/'))
    .map(f=>[f.slice(root.length+1),crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')]));
  hashes['run-empire-v2.js']=crypto.createHash('sha256').update(source).digest('hex');
  console.log('NATIVE_VOLUME_RESULT '+JSON.stringify({repaired,records,hashes,limits:[
    'Actual AST-extracted native callback/quarantine/recovery and real StateManager, TradingLoop queue, SessionRouter, paper OrderExecutor.',
    'Synthetic broker REST, native health watermark and candle/strategy boundary; no live fault injection, browser or whole-bot acceptance.']}));
}
main().then(()=>process.exit(0),e=>{console.error(e.stack);process.exit(1);});
