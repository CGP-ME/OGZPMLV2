// Verifier B current-source adaptation; see adaptations.json.
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict');
const root=process.cwd();require(path.join(root,'test/helpers/require-isolation.cjs'))();
const hash=raw=>crypto.createHash('sha256').update(raw).digest('hex');
const sourceVariant='current';
const sourcePin={sourceHashes:Object.fromEntries(['run-empire-v2.js','core/CandleStore.js','core/CandleProcessor.js','core/TradingLoop.js','core/FeatureExtractor.js'].map(f=>[f,hash(fs.readFileSync(f))]))};
for(const key of ['WEBSOCKET_AUTH_TOKEN','ALPACA_API_KEY','ALPACA_API_SECRET','KRAKEN_API_KEY','KRAKEN_API_SECRET'])process.env[key]='learning-hydration-unused-fixture';
const ConfigLoader=require(path.join(root,'foundation/ConfigLoader'));
const original=JSON.parse(fs.readFileSync('config/settings.json'));
const settings=structuredClone(original);settings.patternMemory.persistToDisk=false;
fs.writeFileSync('config/settings.json',JSON.stringify(settings));
ConfigLoader.load({force:true,silent:true,loadDotenv:false});
const Runner=require(path.join(root,'run-empire-v2'));
const {CandleStore}=require(path.join(root,'core/CandleStore'));
const CandleProcessor=require(path.join(root,'core/CandleProcessor'));
const {StrategyOrchestrator}=require(path.join(root,'core/StrategyOrchestrator'));
const TradingLoop=require(path.join(root,'core/TradingLoop'));
const OrderExecutor=require(path.join(root,'core/OrderExecutor'));
const {UnifiedPatternMemory}=require(path.join(root,'core/UnifiedPatternMemory'));
const {EnhancedPatternChecker}=require(path.join(root,'core/EnhancedPatternRecognition'));
const FeatureExtractor=require(path.join(root,'core/FeatureExtractor'));
const IndicatorEngine=require(path.join(root,'core/indicators/IndicatorEngine'));
const state=require(path.join(root,'core/StateManager')).getInstance();
const SessionRouter=require(path.join(root,'core/SessionRouter'));
const {confirmedClosedCandleAtBoundary}=require(path.join(root,'core/ReplayClosedCandleBoundary'));
const scope={symbol:'TSLA',timeframe:'15m',brokerId:'alpaca',accountId:'fixture-hydration',accountIdSource:'fixture',assetClass:'stocks',executionMode:'paper'};
const frameMs=frame=>Number(frame.slice(0,-1))*({m:60000,h:3600000,d:86400000}[frame.slice(-1)]);
function candles(count,frame,end) {
 const ms=frameMs(frame),rows=Array.from({length:count},(_,i)=>{
  const p=20+i*0.03,etime=end-(count-1-i)*ms;
  return {...scope,timeframe:frame,t:etime-ms,time:etime-ms,etime,o:p-0.01,h:p+0.1,l:p-0.1,c:p,v:10000,
    historyComplete:true,historyOrigin:'broker_rest',historyObservedAt:Date.now()};
 });
 if(frame===scope.timeframe){const p=rows.at(-2).c;Object.assign(rows.at(-2),{o:p+0.1,h:p+0.12,l:p-0.12,c:p-0.1});Object.assign(rows.at(-1),{o:p-0.11,h:p+0.35,l:p-0.13,c:p+0.32});}
 return rows;
}
async function run(name,count,cache=null,repeat=false) {
 const cachePath=path.join(root,'data/candle-history.json');fs.mkdirSync(path.dirname(cachePath),{recursive:true});
 if(fs.existsSync(cachePath))fs.unlinkSync(cachePath);
 const runner=Object.create(Runner.prototype),requests=[],plans=[],frames=[];
 runner.config={...scope,enableBacktestMode:false,tradingMode:'PAPER',dataFeed:ConfigLoader.get('dataFeed'),traceEventMaxBufferedBytes:ConfigLoader.get('observability.traceEventMaxBufferedBytes')};
 runner.candleTimeframe=scope.timeframe;runner.tradingPair=scope.symbol;runner.priceHistory=[];
 runner.observationTimeframes=ConfigLoader.get('orchestrator.mtfTimeframes');
 runner.symbolContexts=new Map();runner.symbolTimeframeContexts=new Map();runner.brokerAccountIdentities=new Map();
 runner.sessionRouterConfig=ConfigLoader.get('sessionRouter');
 const end=Date.UTC(2026,11,22,18);
 let nextNativeCandle=null;
 const broker={getBrokerName:()=>scope.brokerId,getCandles:async(symbol,timeframe,limit)=>{requests.push({symbol,timeframe,limit});
   if(timeframe===scope.timeframe){const rows=candles((count===null?limit:count)+1,timeframe,end);nextNativeCandle=rows.pop();return rows;}
   return candles(timeframe===scope.timeframe&&count!==null?count:limit,timeframe,end);}};
 // External transport and time are synthetic; startup and admission methods are actual.
 runner.sessionRouter=Object.assign(Object.create(SessionRouter.prototype),{activeBroker:broker,activeSession:'stocks',activeCallbackEpoch:1,
   transitionInProgress:false,enabled:true,mode:'scheduled',startupReady:false,clock:()=>Date.parse('2026-12-23T16:00:00Z')});
 const beforeStartup=runner.sessionRouter.getEntryBlockStatus();
 runner.strategyOrchestrator=new StrategyOrchestrator({minStrategyConfidence:ConfigLoader.get('confidence.minStrategyConfidence'),
   mtfBaseTimeframe:[...runner.observationTimeframes].sort((a,b)=>frameMs(a)-frameMs(b))[0]});
 runner._candleStore=new CandleStore({maxCandles:ConfigLoader.get('internals.candleStore.maxCandles'),historyRequirements:tf=>runner.strategyOrchestrator.getHistoryRequirements(tf)});
 let cachedRows=[];
 if(cache){
  const restCount=count===null?runner._candleStore.getHydrationLimit(scope.timeframe):count;
  const old=candles(cache.count+(cache.overlap||0),scope.timeframe,end-(restCount+1-(cache.overlap||0))*900000);
  if(cache.foreign)for(const candle of old)candle.brokerId='kraken';
  const cacheStore=new CandleStore({maxCandles:ConfigLoader.get('internals.candleStore.maxCandles'),historyRequirements:tf=>runner.strategyOrchestrator.getHistoryRequirements(tf)});
  cacheStore.addCandles(scope.symbol,scope.timeframe,old);assert(cacheStore.saveToDisk(cachePath).success);
  cachedRows=cacheStore.getRetainedCandles(scope.symbol,scope.timeframe);
 }
 runner._registerRoutableSymbolContexts([scope.symbol],{timeframe:scope.timeframe});
 runner.candleAggregator={getIntervalMs:frameMs};
 runner.candleProcessor=new CandleProcessor(runner);
 let newerRetainedObservation=null;
 if(cache?.seedRetained){
  runner.candleProcessor.processHistoricalCandles(cachedRows,{persist:false,retainOnly:true,source:'fixture_existing_native_cache'});
  const retained=runner._candleStore.getRetainedCandles(scope.symbol,scope.timeframe).at(-1);assert(retained);
  newerRetainedObservation={...retained,c:retained.c+0.001,historyObservedAt:Math.max(Date.now(),retained.historyObservedAt+1)};
  runner.candleProcessor.processHistoricalCandles([newerRetainedObservation],{persist:false,retainOnly:true,source:'fixture_newer_native_observation'});
 }
 const receipt=await runner.hydrateActiveTimeframeFromRest([scope.symbol]);
 const repeatedReceipt=repeat?await runner.hydrateActiveTimeframeFromRest([scope.symbol]):null;
 await runner.sessionRouter.completeStartup();
 const frame=runner.getSymbolTimeframeContext(scope.symbol,scope.timeframe);
 const checker=new EnhancedPatternChecker();checker.memory=new UnifiedPatternMemory();
 const ctx={runner,config:runner.config,paperTrading:true,backtestMode:false,candleTimeframe:scope.timeframe,strategyOrchestrator:runner.strategyOrchestrator,
  regimeDetection:ConfigLoader.get('regimeDetection'),patternChecker:checker,getSymbolTimeframeContext:runner.getSymbolTimeframeContext.bind(runner),
  broadcastPatternAnalysis:()=>{},dashboardWs:{readyState:1,bufferedAmount:0,send:text=>frames.push(JSON.parse(text))}};
 runner.dashboardWs=ctx.dashboardWs;runner.broadcastPatternAnalysis=ctx.broadcastPatternAnalysis;
 runner.orderExecutor=new OrderExecutor(ctx);ctx.orderExecutor=runner.orderExecutor;
 runner.orderExecutor._runPreOrderEntryGate=async plan=>{plans.push(structuredClone(plan));return {allowed:false,reason:'fixture_transport_boundary',failedRules:['fixture_transport_boundary']};};
 runner.tradingLoop=new TradingLoop(ctx);
 const workingAfterHydration=frame.priceHistory.length;
 let nativeBoundary=null,nativeIngestion=null;
 {
  // Invoke the production completed-feed boundary and ingestion in the order used by the runner callback.
  nativeBoundary=confirmedClosedCandleAtBoundary({candleClosed:true,candleRevision:false,priorCandle:frame.priceHistory.at(-1),
    lastDecisionCandle:frame.lastDecisionCandle,incomingCandle:nextNativeCandle,incomingScope:scope,symbol:scope.symbol});
  assert(nativeBoundary,'Actual native-close boundary must admit the next completed candle');
  const c=nextNativeCandle;
  nativeIngestion=runner.handleMarketData({...scope,traceId:`native-${name}`,candleClosed:true,sourceEventTime:Date.now(),sourceEventKind:'fixture_native_close',
    data:[c.t,c.etime,c.o,c.h,c.l,c.c,c.c,c.v,1]});
  assert.equal(nativeIngestion.acceptedAsNew,true);
 }
 const input=runner.tradingLoop.captureDecisionInput(scope.symbol,scope.timeframe);
 frame.lastDecisionCandle={...input.priceHistory.at(-1)};
 const features=FeatureExtractor.extract({indicators:input.indicators,candles:input.priceHistory});
 const retainedFeatures=FeatureExtractor.extract({indicators:input.indicators,candles:input.strategyHistory.candles});
 const retainedEngine=new IndicatorEngine({...ConfigLoader.get('indicators.engine'),...ConfigLoader.get('internals.indicators.engine'),symbol:scope.symbol,tf:scope.timeframe});
 retainedEngine.updateCandles(input.strategyHistory.candles);
 const recomputedRetainedFeatures=FeatureExtractor.extract({indicators:retainedEngine.getSnapshot().indicators,candles:input.strategyHistory.candles});
 // Native quote freshness is a separate external input from historical candle readiness.
 const now=Date.now();assert(state.updateLastPrice(scope.symbol,input.marketData.price,now,now));
 await runner.runTradingCycle(scope.symbol,`hydration-${name}`,scope.timeframe,input);
 const duplicateBoundary=confirmedClosedCandleAtBoundary({candleClosed:true,candleRevision:false,priorCandle:frame.priceHistory.at(-1),
   lastDecisionCandle:frame.lastDecisionCandle,incomingCandle:nextNativeCandle,incomingScope:scope,symbol:scope.symbol});
 assert.equal(duplicateBoundary,null,'Duplicate native close must not create another decision');
 const duplicate=nextNativeCandle;
 const duplicateIngestion=runner.handleMarketData({...scope,traceId:`duplicate-${name}`,candleClosed:true,sourceEventTime:Date.now(),sourceEventKind:'fixture_native_close',
   data:[duplicate.t,duplicate.etime,duplicate.o,duplicate.h,duplicate.l,duplicate.c,duplicate.c,duplicate.v,1]});
 assert.equal(duplicateIngestion.acceptedAsNew,false);
 const older=input.priceHistory.at(-2);
 const olderBoundary=confirmedClosedCandleAtBoundary({candleClosed:true,candleRevision:false,priorCandle:frame.priceHistory.at(-1),
   lastDecisionCandle:frame.lastDecisionCandle,incomingCandle:older,incomingScope:scope,symbol:scope.symbol});
 assert.equal(olderBoundary,null,'Older native close must not create another decision');
 const olderIngestion=runner.handleMarketData({...scope,traceId:`older-${name}`,candleClosed:true,sourceEventTime:Date.now(),sourceEventKind:'fixture_native_close',
   data:[older.t,older.etime,older.o,older.h,older.l,older.c,older.c,older.v,1]});
 assert.equal(olderIngestion.acceptedAsNew,false);
 const working=frame.priceHistory,workingTimes=working.map(c=>c.t),engineTimes=frame.indicatorEngine.candles.map(c=>c.t);
 assert(working.length<=runner._candleStore.config.maxCandles);
 assert.equal(new Set(workingTimes).size,workingTimes.length);assert.deepEqual(workingTimes,[...workingTimes].sort((a,b)=>a-b));
 assert.equal(new Set(engineTimes).size,engineTimes.length);assert.deepEqual(engineTimes,[...engineTimes].sort((a,b)=>a-b));
 for(const c of working){assert.equal(c.brokerId,scope.brokerId);assert.equal(c.timeframe,scope.timeframe);assert.equal(c.symbol,scope.symbol);}
 const expectedRest=candles((count===null?runner._candleStore.getHydrationLimit(scope.timeframe):count)+1,scope.timeframe,end);
 for(const c of expectedRest.slice(-runner._candleStore.config.maxCandles)){
   const retained=working.find(x=>x.t===c.t);assert(retained);for(const k of ['o','h','l','c','v'])assert.equal(retained[k],c[k],`${name}: REST/native ${k} authority at ${c.t}`);
 }
 const retainedObservation=newerRetainedObservation?runner._candleStore.getRetainedCandles(scope.symbol,scope.timeframe).find(c=>c.t===newerRetainedObservation.t):null;
 if(newerRetainedObservation){assert(retainedObservation);assert.equal(retainedObservation.c,newerRetainedObservation.c);assert.equal(retainedObservation.historyObservedAt,newerRetainedObservation.historyObservedAt);}
 const result={name,cache,repeat,cachedRows,newerRetainedObservation,retainedObservation,requests,receipt,repeatedReceipt,beforeStartup,workingAfterHydration,nativeBoundary,nativeIngestion,duplicateBoundary,duplicateIngestion,olderBoundary,olderIngestion,
  workingCandles:working,indicatorCandles:frame.indicatorEngine.candles,sessionEntryBlock:runner._sessionRouterEntryBlock(scope.symbol),workingCount:frame.priceHistory.length,
  retainedCount:frame.retainedHistory.length,engineCount:frame.indicatorEngine.candles.length,decisionWorkingCount:input.priceHistory.length,
  decisionRetainedCount:input.strategyHistory.candles.length,features,retainedFeatures,recomputedRetainedFeatures,plans,frames,
  lastEvaluation:runner.strategyOrchestrator.lastEvaluation};
 await checker.memory.cleanup();
 console.log('HYDRATION_CASE '+JSON.stringify({name,requested:requests.find(x=>x.timeframe===scope.timeframe).limit,
  hydration:receipt.status,historyComplete:receipt.hydrated.find(x=>x.timeframe===scope.timeframe).historyComplete,
  workingAfterHydration,working:result.workingCount,retained:result.retainedCount,engine:result.engineCount,featureAvailable:features.available,
  unavailable:features.unavailableFields,recomputedRetainedAvailable:recomputedRetainedFeatures.available,entryPlans:plans.length,winner:plans[0]?.entryStrategy,entryBlocked:result.sessionEntryBlock.blocked}));
 return result;
}
(async()=>{
 const results=[];
 results.push(await run('full_rest',null));
 results.push(await run('genuinely_short_18',18));
 results.push(await run('ready_on_next_close_19',19));
 results.push(await run('available_cache_40',18,{count:40}));
 results.push(await run('cache_capacity_300',18,{count:300}));
 results.push(await run('cache_overlap_10',18,{count:40,overlap:10}));
 results.push(await run('repeated_hydration',18,{count:40},true));
 results.push(await run('foreign_broker_cache',18,{count:40,foreign:true}));
 results.push(await run('existing_newer_retained_cache',18,{count:300,seedRetained:true}));
 assert.equal(results[0].receipt.hydrated.find(x=>x.timeframe===scope.timeframe).historyComplete,true);
 assert.equal(results[0].features.available,true);
 for(const result of results){assert.equal(result.beforeStartup.blocked,true);assert.equal(result.sessionEntryBlock.blocked,false);assert(result.plans.length>0);}
 for(const result of [results[1],results[7]]){assert.equal(result.features.available,false);assert.deepEqual(result.features.unavailableFields,['bbPosition']);assert.equal(result.plans[0].entryStrategy,'CandlePattern');}
 assert.equal(results[1].recomputedRetainedFeatures.available,false);
 assert.equal(results[2].workingCount,20);assert.equal(results[2].features.available,true);
 const loadedSourceHashes={};for(const f of Object.keys(require.cache))if(f.startsWith(root+path.sep)&&!f.includes('/node_modules/'))loadedSourceHashes[path.relative(root,f)]=hash(fs.readFileSync(f));
 await new Promise((resolve,reject)=>process.stdout.write('RESULT '+JSON.stringify({sourceVariant,sourcePin,loadedSourceHashes,settingsView:ConfigLoader.getSettingsView(),results})+'\n',e=>e?reject(e):resolve()));
 process.exit(0);
})().catch(error=>{console.error(error.stack);process.exit(1);});
