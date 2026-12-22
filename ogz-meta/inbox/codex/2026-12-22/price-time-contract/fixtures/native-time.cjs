'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const h = require('./price-time.cjs');
const root = process.cwd();
const SessionRouter = require(root + '/core/SessionRouter');
const TradingLoop = require(root + '/core/TradingLoop');
const { emitTrace, createTraceId } = require(root + '/core/TraceSpine');
const { normalizeOhlc, toTimestampMs } = require(root + '/foundation/ohlc-normalize');
const { confirmedClosedCandleAtBoundary } = require(root + '/core/ReplayClosedCandleBoundary');
const source = fs.readFileSync('run-empire-v2.js','utf8');
const ast = require('acorn').parse(source,{ecmaVersion:'latest'});
let callback;
require('acorn-walk').simple(ast,{VariableDeclarator(n){if(n.id.name==='ohlcHandler')callback=n.init;}});
assert.ok(callback);
const owner = ast.body.find(n=>n.type==='ClassDeclaration'&&n.id.name==='OGZPrimeV14Bot');
const names=['_quarantineCandleDataSymbol','_resolveCandleDataHalt','_trackRuntimeOperation',
  '_activeTimeframeSilenceLimitMs','_getSilentNativeFrames'];
const methods=owner.body.body.filter(n=>names.includes(n.key.name));
assert.equal(methods.length,names.length);
const functions=ast.body.filter(n=>n.type==='FunctionDeclaration'&&
  ['normalizeRuntimeSymbol','normalizeOhlcForProcessor','ohlcTimestampMs','describeSymbolContexts'].includes(n.id.name));
const context={Date,console,Map,Set,Promise,stateManager:h.state,emitTrace,createTraceId,
  normalizeOhlc,toTimestampMs,confirmedClosedCandleAtBoundary,
  captureRuntimeFatal:(...args)=>assert.fail(JSON.stringify(args)),runtimeAuditSink:{redactForOutput:x=>x}};
const construct=vm.runInNewContext(functions.map(n=>source.slice(n.start,n.end)).join('\n')+
  '\n(class RunnerOwner {'+methods.map(n=>source.slice(n.start,n.end)).join('\n')+
  '\nhandler(){return '+source.slice(callback.start,callback.end)+';} })',context);
const records=[];
function makeBot(){
  const bot=new construct(),d=h.driver();
  const symbol='AAPL',frame={priceHistory:[],lastNativeData:null};
  const scope={...h.scope(symbol),sessionRouterEpoch:7,sessionRouterTransitionId:'synthetic-epoch'};
  const broker={fromBrokerSymbol:x=>x,getBrokerName:()=> 'alpaca',config:{mode:'paper'},
    getPositions:async()=>[],getOpenOrders:async()=>[],getBalance:async()=>({USD:20000}),
    getAccountIdentity:()=>({brokerId:'alpaca',accountId:scope.accountId,accountIdSource:'broker'})};
  Object.assign(bot,{config:{...h.loaded.config,executionMode:'paper'},candleTimeframe:'1m',
    observationTimeframes:['1m'],evaluationTimeframes:['1m'],timeframeDiagnostics:{},_runtimeOperations:new Map(),
    candleAggregator:{getIntervalMs:()=>60000},livenessWatchdogStartedAt:h.getNow(),
    symbolContexts:new Map([[symbol,frame]]),getSymbolTimeframeContext:()=>frame,
    getCandleScopeEnvelope:()=>scope,syncDashboardRuntimeScope:()=>{},handled:[],analyses:[],
    handleMarketData(event){this.handled.push(event);return {acceptedAsNew:true};},
    runTradingCycle(...args){this.analyses.push(args);}});
  bot.tradingLoop=new TradingLoop(bot);
  bot.tradingLoop.captureDecisionInput=()=>({priceHistory:[{...scope,t:h.getNow()-60000,etime:h.getNow(),c:101}]});
  bot.sessionRouter=Object.create(SessionRouter.prototype);
  Object.assign(bot.sessionRouter,{stateManager:h.state,clock:h.getNow,ctx:{config:bot.config,orderExecutor:d.ex},
    executeTrade:d.ex.executeTrade.bind(d.ex),activeCallbackEpoch:7,activeSession:'stocks',
    activeBroker:broker,stockSymbols:['AAPL'],cryptoSymbols:['BTC-USD'],transitionInProgress:false});
  return {bot,frame,broker,scope,handler:bot.handler()};
}
async function drain(bot){
  const results=[];
  while(bot._runtimeOperations.size)results.push(...await Promise.all([...bot._runtimeOperations.keys()]));
  await bot.tradingLoop.waitForPendingOperations();
  return results;
}
function event(scope,time,price=500){
  return {symbol:'AAPL',timeframe:'1m',priceTimestamp:time,sourceEventTime:time,
    sourceEventKind:'synthetic_native_bar',candleClosed:true,sessionRouterEpoch:7,
    sessionRouterBrokerId:'alpaca',sessionRouterTransitionId:'synthetic-epoch',
    data:{t:h.getNow()-60000,etime:h.getNow(),o:price,h:price,l:price,c:price,v:1000}};
}
async function main(){
  for(const direction of ['long','short']){
    for(const priced of [true,false]){
      h.reset();await h.open(direction);
      if(priced)h.state.updateLastPrice('AAPL',101,h.getNow());
      const x=makeBot(),start=h.traces.length;
      x.handler(event(x.scope,h.getNow()+600000));
      const results=await drain(x.bot);
      const alarm=results.find(result=>result?.status==='invalid_timestamp');
      const after={handled:x.bot.handled.length,analyses:x.bot.analyses.length,
        mark:h.state.getLastPriceObservation('AAPL'),halt:h.state.isSymbolHalted('AAPL','native_feed_unavailable'),
        remaining:h.state.getTradesBySymbol('AAPL').length,alarm,closed:h.state.get('closedTrades')};
      assert.equal(after.handled,0);assert.equal(after.analyses,0);assert.equal(after.halt,true);
      assert.equal(after.mark.price,priced?101:null);assert.equal(after.remaining,priced?0:1);
      assert.ok(alarm);
      if(!priced)assert.equal(alarm.closeFailures[0].reason,'current_exit_price_unavailable');
      // A current native observation and broker reconciliation use the existing
      // recovery owner; no direct fixture reset of the halt is allowed.
      x.handler(event(x.scope,h.getNow(),101));await drain(x.bot);
      x.frame.lastNativeData={...x.scope,eventTimeMs:h.getNow()};
      const recovery=await x.bot._resolveCandleDataHalt('AAPL',[
        {timeframe:'1m',timeframeMs:60000,scopeEnvelope:x.scope,
          restRequestStartedAt:h.getNow(),candles:[{etime:h.getNow()}]}],x.broker,()=>true,'native_feed_unavailable');
      assert.equal(recovery.status,'recovered',JSON.stringify(recovery));
      assert.equal(h.state.isSymbolHalted('AAPL'),false);assert.equal(h.state.getTradesBySymbol('AAPL').length,0);
      records.push({direction,priced,after,recovery,closedAfterRecovery:h.state.get('closedTrades')});
    }
  }
  // An ordinary older revision is still recorded as a candle, without rewinding
  // the accepted symbol price or activating symbol quarantine.
  h.reset();h.state.updateLastPrice('AAPL',101,h.getNow());
  const x=makeBot();x.handler({...event(x.scope,h.getNow()-60000,99),candleRevision:true});await drain(x.bot);
  assert.equal(x.bot.handled.length,1);assert.equal(h.state.getLastPrice('AAPL'),101);
  assert.equal(h.state.isSymbolHalted('AAPL'),false);
  records.push({name:'ordinary-older-revision',handled:x.bot.handled.length,mark:h.state.getLastPriceObservation('AAPL')});
  const hashes=Object.fromEntries(Object.keys(require.cache).filter(f=>f.startsWith(root+'/')&&!f.includes('/node_modules/'))
    .map(f=>[f.slice(root.length+1),crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')]));
  hashes['run-empire-v2.js']=crypto.createHash('sha256').update(source).digest('hex');
  console.log('NATIVE_TIME_RESULT '+JSON.stringify({records,hashes,
    limits:['Actual extracted native callback, quarantine and recovery methods; real StateManager, SessionRouter, TradingLoop queue and paper OrderExecutor.',
      'Synthetic broker REST replies, transport/candle-consumer boundary and native-health observation; not a live broker or full strategy run.']}));
}
main().then(()=>process.exit(0),e=>{console.error(e.stack);process.exit(1);});
