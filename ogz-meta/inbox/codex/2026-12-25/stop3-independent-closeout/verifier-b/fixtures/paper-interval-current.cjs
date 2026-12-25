// Verifier B current-source adaptation; see adaptations.json.
'use strict';
const fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto'),assert=require('assert/strict');
const root=process.cwd(); require(path.join(root,'test/helpers/require-isolation.cjs'))();
const direction=process.argv[2]||'long', scenario=process.argv[3]||'ordinary', variant=process.argv[4]||'base';
const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
const sourceHashes=Object.fromEntries(['run-empire-v2.js','core/TradingLoop.js','core/OrderExecutor.js','core/BacktestRunner.js','modules/LiquiditySweepDetector.js'].map(f=>[f,sha(fs.readFileSync(f))]));
const settingsPath=path.join(root,'config/settings.json'),settings=JSON.parse(fs.readFileSync(settingsPath));
settings.orchestrator.mtfTimeframes=['15m','1h','4h','1d'];settings.orchestrator.entryTimeframes=['15m'];
settings.trai.enabled=false;
settings.launchProfiles.paper.sessionRouter.mode='static';settings.launchProfiles.paper.sessionRouter.staticSession='stocks';
settings.launchProfiles.paper.strategies.soloFilter=['LiquiditySweep'];
fs.writeFileSync(settingsPath,JSON.stringify(settings));
process.env.PROFILE='paper';
fs.writeFileSync(path.join(root,'.env'),'ALPACA_API_KEY=synthetic-paper-timing\nALPACA_API_SECRET=synthetic-paper-timing\nKRAKEN_API_KEY=synthetic-paper-timing\nKRAKEN_API_SECRET=synthetic-paper-timing\nWEBSOCKET_AUTH_TOKEN=synthetic-paper-timing\n');
const start=Date.parse('2026-12-21T14:30:00Z'),interval=900000;
let clock=start;Date.now=()=>clock;
const Bot=require(path.join(root,'run-empire-v2'));
const ConfigLoader=require(path.join(root,'foundation/ConfigLoader'));
const state=require(path.join(root,'core/StateManager')).getInstance();
const {TradeJournal}=require(path.join(root,'core/TradeJournalBridge'));
const TradeReplayCapture=require(path.join(root,'core/TradeReplayCapture'));
const trace=[];require(path.join(root,'core/TraceSpine')).subscribeTrace(item=>trace.push(item));
const bot=new Bot(),adapter=bot.sessionRouter.alpacaAdapter;
const wireMessages=[],fenceRejections=[],brokerCalls=[];
bot.orderRouter.sendOrder=async request=>{brokerCalls.push(request);return {success:false,reason:'unexpected_broker_submission'};};
// The probe supplies an already-activated paper account. Startup REST, PM2,
// actual websocket connection and live account identity are outside this run.
bot.sessionRouter.activeSession='stocks';bot.sessionRouter.activeBroker=adapter;
bot.sessionRouter.startupReady=true;bot.sessionRouter.transitionInProgress=false;
bot.sessionRouter.activeCallbackEpoch=1;bot.kraken=adapter;
adapter.accountId='timing-paper';adapter.accountIdSource='synthetic-account-receipt';
bot.promoteBrokerAccountIdentity(adapter,{source:'isolated synthetic account'});
bot.sessionRouter.on('ohlc_callback_rejected',event=>fenceRejections.push(event));
const scope=bot.getCandleScopeEnvelope({brokerId:'alpaca',timeframe:'15m',sessionRouterEpoch:1,sessionRouterTransitionId:'synthetic-paper-activation'});
if(!bot.getSymbolTimeframeContext('TSLA','15m')) bot._registerRoutableSymbolContexts(['TSLA'],scope);
const expected={sessionName:'stocks',adapter,brokerId:'alpaca',epoch:1,transitionId:'synthetic-paper-activation'};
const closedCallback=bot.sessionRouter._buildOhlcFence(expected);
adapter._ensureDataStream=callback=>callback();adapter.rws={send:message=>wireMessages.push(message)};
adapter.subscribeToTicker('TSLA',bot.sessionRouter._buildOhlcFence(expected,event=>bot.handleNativeTrade(event)));
const indicators={atr:.1,volatility:.01,rsi:50,trend:'sideways',smaFast:10,smaSlow:10,ema20:10,ema50:10,macd:{macd:0,signal:0}};
bot.tradingLoop._gatherData=()=>({indicators,patterns:[],featureRecord:null,regime:{currentRegime:'unknown',confidence:0},tpoResult:null,fibLevels:null,nearestFibLevel:null,nearestStructure:null});
function bar(t,o,h,l,c,timeframe='15m') {return {...scope,symbol:'TSLA',timeframe,t,etime:t+(timeframe==='1d'?86400000:timeframe==='1h'?3600000:timeframe==='4h'?14400000:interval),o,h,l,c,v:100000,historyComplete:true};}
const daily=Array.from({length:51},(_,i)=>bar(Date.parse('2026-10-30T00:00:00Z')+i*86400000,10,10.1,9.9,10,'1d'));
const warmup=Array.from({length:60},(_,i)=>bar(start-(60-i)*interval,10,10.02,9.98,10));
const opening=bar(start,10,10.12,9.88,10.01);
const outside=direction==='long'?bar(start+interval,9.87,9.875,9.82,9.84):bar(start+interval,10.13,10.18,10.125,10.16);
const signal=direction==='long'?bar(start+2*interval,9.83,9.855,9.7,9.85):bar(start+2*interval,10.17,10.3,10.145,10.15);
const next=direction==='long'?bar(start+3*interval,9.9,9.95,9.89,9.94):bar(start+3*interval,10.1,10.11,10.05,10.06);
function ingest(row) {
  const input={...scope,symbol:'TSLA',timeframe:row.timeframe,candleClosed:true,
    data:[row.t,row.etime,row.o,row.h,row.l,row.c,null,row.v,null],sourceEventTime:row.etime,sourceEventKind:'synthetic_native_close'};
  const result=bot.handleMarketData(input);assert(result.acceptedAsNew,JSON.stringify(result));
}
async function settle() {const result=await bot._settleRuntimeOperations();assert.equal(result.failures?.length??0,0,JSON.stringify(result));}
async function onClose(row) {
  clock=row.etime+20;
  closedCallback({data:row,symbol:'TSLA',timeframe:row.timeframe,candleClosed:true,
    priceTimestamp:row.etime,sourceEventTime:row.etime,sourceEventKind:'synthetic_native_close'});
  await settle();
}
async function trade(price,time,arrival=time+13) {
  clock=arrival;adapter._handleOneStreamMessage({T:'t',S:'TSLA',p:price,s:100,t:new Date(time).toISOString()});await settle();
}
async function main() {
  state.initializeFreshState(ConfigLoader.get('startingBalance'),{source:'isolated-paper-native-timing'});
  bot.syncDashboardRuntimeScope('TSLA',scope);
  for(const row of [...daily,bar(start-86400000,10,10.1,9.9,10,'1h'),bar(start-86400000,10,10.1,9.9,10,'4h'),...warmup]) {clock=row.etime;ingest(row);}
  await onClose(opening);await onClose(outside);
  await onClose(signal);
  const order=structuredClone(state.getBrokerOrders()[0]);
  assert(order && order.status==='deferred',JSON.stringify(trace.slice(-12)));
  assert.equal(state.getTradesBySymbol('TSLA').length,0);
  const capitalBefore=state.getEquity(),reservedAvailable=state.getAvailableCapital();
  const timing=order.context.entryPlan.entryInstructions.requestedTiming;
  const intervalEnd=signal.etime+(signal.etime-signal.t);
  assert.equal(timing.signalCandleStartMs,signal.t);assert.equal(timing.notBeforeMs,signal.etime);
  if(variant==='candidate')assert.equal(timing.expiresAtMs,intervalEnd);
  assert(reservedAvailable<capitalBefore);
  const diskPending=JSON.parse(fs.readFileSync(ConfigLoader.get('paths.stateFile'))).brokerOrders[order.clientOrderId];
  assert.equal(diskPending.status,'deferred');
  await onClose(signal);assert.equal(state.getBrokerOrders().length,1);
  await trade(next.o,signal.etime-1,signal.etime+25);assert.equal(state.getTradesBySymbol('TSLA').length,0);
  const wrongScope={...scope,accountId:'different-account',symbol:'TSLA',price:next.o,eventTimeMs:signal.etime+1,observedAtMs:signal.etime+26,source:'native_trade'};
  await bot.tradingLoop.observeNativeEntry(wrongScope);assert.equal(state.getTradesBySymbol('TSLA').length,0);
  assert.equal(state.getBrokerOrders().length,1);
  const beforeFence=fenceRejections.length;bot.sessionRouter.activeCallbackEpoch=2;
  await trade(next.o,signal.etime+2,signal.etime+27);
  assert.equal(fenceRejections.length,beforeFence+1);assert.equal(state.getBrokerOrders().length,1);
  bot.sessionRouter.activeCallbackEpoch=1;
  let crashPoint=null;
  if(scenario.startsWith('saved')) {
    let gateEntered;
    const gateReached=new Promise(resolve=>{gateEntered=resolve;});
    bot.orderExecutor.ctx.preOrderEntryGate=()=>{gateEntered();return new Promise(()=>{});};
    clock=signal.etime+50;
    // Freeze an actual release after its durable observation and refreshed plan
    // were saved but before its asynchronous entry gate returns. The old task
    // never resumes; reload exercises the saved owner, not a fabricated fill.
    bot.orderExecutor.reconcileBrokerOrders({symbol:'TSLA',nativeObservation:{...scope,symbol:'TSLA',
      price:next.o,eventTimeMs:signal.etime+37,observedAtMs:clock,source:'native_trade'}});
    await gateReached;
    crashPoint=structuredClone(state.getBrokerOrders()[0]);
    assert(crashPoint.releaseObservation);
    delete bot.orderExecutor.ctx.preOrderEntryGate;
  }
  if(scenario.startsWith('cold')||scenario.startsWith('saved')) {
    assert(state.save().success);state.load();
    assert.equal(state.getBrokerOrders()[0].clientOrderId,order.clientOrderId);
    const Executor=require(path.join(root,'core/OrderExecutor'));
    bot.orderExecutor=new Executor(bot.orderExecutor.ctx);
    bot.tradingLoop.ctx.orderExecutor=bot.orderExecutor;
  }
  let time=signal.etime+37,arrival=time+13;
  if(scenario==='end'||scenario==='cold-end') time=intervalEnd;
  if(scenario==='gap'||scenario==='saved-gap'||scenario==='cold-gap') time=intervalEnd+interval;
  if(scenario==='last')time=intervalEnd-20;
  if(scenario==='delayed'||scenario==='saved-delayed')time=intervalEnd-5;
  arrival=scenario.includes('delayed')?intervalEnd+1:time+(scenario==='last'?1:13);
  if(scenario==='latency') {
    time=intervalEnd-20;arrival=intervalEnd-10;
    bot.orderExecutor.ctx.preOrderEntryGate=async()=>{clock=intervalEnd;return {allowed:true};};
  }
  if(scenario==='forming') {
    clock=arrival;closedCallback({data:{...next,c:next.o+.01},symbol:'TSLA',timeframe:'15m',candleClosed:false,
      priceTimestamp:time,sourceEventTime:time,sourceEventKind:'synthetic_native_forming'});await settle();
  } else await trade(next.o,time,arrival);
  const active=structuredClone(state.getTradesBySymbol('TSLA')[0]||null);
  const expired=trace.filter(e=>e.event==='DEFERRED_ENTRY_EXPIRED');
  const shouldExpire=variant==='candidate'&&['end','gap','cold-end','cold-gap','saved-gap','delayed','saved-delayed','latency'].includes(scenario);
  if(shouldExpire) {
    assert.equal(active,null);assert.equal(state.getBrokerOrders().length,0);
    assert.equal(expired.length,1);assert.equal(expired[0].fields.reason,'deferred_entry_interval_missed');
    assert.equal(state.getAvailableCapital(),capitalBefore);assert.equal(state.getEquity(),capitalBefore);
    assert.equal(bot.orderExecutor.pendingEntries.size,0);
    assert.equal(JSON.parse(fs.readFileSync(ConfigLoader.get('paths.stateFile'))).brokerOrders[order.clientOrderId],undefined);
    await trade(next.o,time+1,clock+1);assert.equal(state.getTradesBySymbol('TSLA').length,0);
    assert.equal(trace.filter(e=>e.event==='DEFERRED_ENTRY_EXPIRED').length,1);
  } else {
    assert(active,JSON.stringify(trace.slice(-10)));
    assert.equal(active.entryInstructions.requestedTiming.notBeforeMs,signal.etime);
    assert.equal(active.entryInstructions.releaseObservation.eventTimeMs,scenario.startsWith('saved')?signal.etime+37:time);
    assert.equal(active.entryTime,clock);assert.equal(active.entryInstructions.executionTimeMs,clock);
    const fill=(scenario==='forming'?next.o+.01:next.o)*(direction==='long'?1+ConfigLoader.get('fees.slippage'):1-ConfigLoader.get('fees.slippage'));
    assert(Math.abs(active.entryPrice-fill)<1e-9);
    await trade(next.o,time,clock+1);assert.equal(state.getTradesBySymbol('TSLA').length,1);
  }
  let immediate=null;
  if(shouldExpire) {
    delete bot.orderExecutor.ctx.preOrderEntryGate;
    // A current ordinary instruction can use the released asset/capital.
    clock+=1000;state.updateLastPrice('TSLA',next.o,clock,clock);
    const context=order.context,orch=structuredClone(context.orchResult);delete orch.entryTiming;
    immediate=await bot.executeTrade({...context.decision,decisionId:'interval-ordinary-after-expiry',
      traceId:'interval-ordinary-after-expiry',signalId:'interval-ordinary-after-expiry'},
      order.deferredRequest.confidenceData,next.o,context.indicators,context.patterns,context.traiDecision,orch,'TSLA','15m',{
        priceHistory:order.deferredRequest.priceHistory,executionPriceEvidence:{...scope,symbol:'TSLA',price:next.o,eventTimeMs:clock,observedAtMs:clock,source:'native_trade'}});
    assert(immediate.success,JSON.stringify(immediate));
  }
  const closing=state.getTradesBySymbol('TSLA')[0];assert(closing);
  clock+=1000;state.updateLastPrice('TSLA',next.c,clock,clock);
  const exit=await bot.executeTrade({action:direction==='long'?'SELL':'COVER',confidence:75,tradeId:closing.orderId,
    exitReason:'interval_probe_close',traceId:'interval-probe-exit',signalId:'interval-probe-exit'},
    {totalConfidence:75},next.c,indicators,[],null,null,'TSLA','15m',{
      priceHistory:bot.getSymbolTimeframeContext('TSLA','15m').priceHistory,
      executionPriceEvidence:{...scope,symbol:'TSLA',price:next.c,eventTimeMs:clock,observedAtMs:clock,source:'native_trade'}});
  assert(exit.success,JSON.stringify(exit));assert.equal(state.getTradesBySymbol('TSLA').length,0);
  const bundle=bot.journalBridge._getJournalBundleForEntry(closing);
  const replay=bundle.replay.loadReplay(closing.orderId);assert.equal(replay.status,'available');
  assert.deepEqual(replay.data.entry.entryInstructions,closing.entryInstructions);
  assert.equal(brokerCalls.length,0);
  const loadedHashes=Object.fromEntries(Object.keys(require.cache).filter(p=>p.startsWith(root+'/')&&!p.includes('/node_modules/')).map(p=>[path.relative(root,p),sha(fs.readFileSync(p))]));
  for(const [name,hash] of Object.entries(loadedHashes))if(sourceHashes[name])assert.equal(hash,sourceHashes[name],name);
  console.log('INTERVAL_RESULT '+JSON.stringify({direction,scenario,variant,timing,signalStart:signal.t,signalEnd:signal.etime,intervalEnd,
    providerTime:time,arrivalTime:arrival,capitalBefore,reservedAvailable,diskPending,crashPoint,active,expired,immediate,exit,
    completedReplayInstructions:replay.data.entry.entryInstructions,fenceRejections,brokerCalls,
    events:trace.filter(e=>['ORDER_DEFERRED','DEFERRED_ENTRY_RELEASED','DEFERRED_ENTRY_EXPIRED','STATE_MUTATION'].includes(e.event)),
    loadedHashes,limits:['Synthetic native events, active account/session and clock','Actual provider parser/fence/runner/loop/selector/executor/state/journal/replay','Cold-recovery case freezes old async task rather than crashing process','No actual broker, model, PM2 or network request']}));
}
main().then(()=>process.exit(0),error=>{console.error(error.stack);process.exit(1);});
