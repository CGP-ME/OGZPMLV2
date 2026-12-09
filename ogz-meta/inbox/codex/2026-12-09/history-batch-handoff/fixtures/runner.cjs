'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { make, candle, input, digest, Config, IndicatorEngine, phase, hash, now } = require('./handoff.cjs');
const { emitTrace, createTraceId, subscribeTrace } = require(process.cwd() + '/core/TraceSpine');
const { toTimestampMs } = require(process.cwd() + '/foundation/ohlc-normalize');
const { normalizeAssetSymbol } = require(process.cwd() + '/core/AssetRegistry');
const source=fs.readFileSync('run-empire-v2.js','utf8');
const methods=['hydrateActiveTimeframeFromRest','_normalizeHydrationCandle','loadCandleHistory'];
const bindings={ Date, console, setImmediate, require, __dirname:process.cwd(),
  emitTrace,createTraceId,ohlcTimestampMs:toTimestampMs,normalizeRuntimeSymbol:normalizeAssetSymbol,
  resolvedConfig:{config:{mode:Config.get('mode')}},
  stateManager:{isSymbolHalted:()=>false, updateLastPrice:()=>true},
};
function productionMethod(name) {
  const start=source.search(new RegExp('^  (?:async )?'+name+'\\(', 'm'));
  assert.notEqual(start,-1,name);
  const end=source.indexOf('\n  }',start)+4;
  assert.ok(end>start);
  return vm.runInNewContext('({'+source.slice(start,end)+'})',bindings)[name];
}
async function run(name, switchAfterFirst) {
  const owners=new Map(['1m','5m'].map(tf=>[tf,make(tf,true)]));
  const primary=owners.get('1m');
  const store=primary.store;
  // Both real frame contexts share the same production store, as in the runner.
  owners.get('5m').context.candleStore=store;
  const ctx=primary.ctx;
  ctx.getSymbolTimeframeContext=(symbol,tf)=>{assert.equal(symbol,'TSLA');return owners.get(tf).context;};
  ctx.strategyOrchestrator.describeStrategyHistory=(candle,history)=>[primary.sms.describeHistory(candle,history)];
  ctx.observationTimeframes=['1m','5m'];
  ctx.config.enableBacktestMode=false;
  ctx.candleAggregator={getIntervalMs:tf=>tf==='1m'?60000:300000};
  ctx.candleProcessor=primary.processor;
  let clock=now, requests=0, callbacks=0;
  Date.now=()=>clock;
  const broker={getBrokerName:()=> 'alpaca',getCandles:async(symbol,tf,limit)=>{
    requests++;
    const rows=Array.from({length:limit},(_,i)=>candle(i,tf));
    // Native revisions arrive while the history request is in progress.
    clock++;
    for(const row of rows.slice(-2)) ctx.candleProcessor.processNewCandle({
      ...row,historyOrigin:'broker_native',historyObservedAt:clock,c:row.c+0.05,h:row.h+0.05,
    },{persist:false});
    return rows;
  }};
  ctx.sessionRouter={activeBroker:broker,activeSession:'stocks',activeCallbackEpoch:1,transitionInProgress:false};
  ctx._getRestRecoveryScopeEnvelope=(source,symbol,timeframe)=>({symbol,timeframe,brokerId:'alpaca',
    accountId:'synthetic-paper',accountIdSource:'fixture',assetClass:'stocks',executionMode:'paper'});
  ctx._quarantineCandleDataSymbol=()=>{throw new Error('fixture unexpectedly reached external data quarantine');};
  for(const name of methods)ctx[name]=productionMethod(name);
  const events=[];
  const unsubscribe=subscribeTrace((event)=>events.push(event));
  const actualBatch=ctx.candleProcessor.processHistoricalCandles;
  let firstPublication=false;
  if(actualBatch) ctx.candleProcessor.processHistoricalCandles=function(rows,options){
    const result=actualBatch.call(this,rows,options);
    if(rows.length && options.source==='boot_rest_hydration' && !firstPublication){
      firstPublication=true;
      setImmediate(()=>{callbacks++;if(switchAfterFirst)ctx.sessionRouter.activeCallbackEpoch++;});
    }
    return result;
  };
  const start=performance.now();
  const result=await ctx.hydrateActiveTimeframeFromRest(['TSLA']);
  const durationMs=performance.now()-start;
  unsubscribe();
  const batches=events.filter(event=>event.event==='CANDLE_HISTORY_APPLIED'
    && event.fields.source==='boot_rest_hydration');
  if(phase!=='before') {
    assert.equal(callbacks,1,'queued native/timer callback runs between complete frame publications');
    assert.equal(result.status,switchAfterFirst?'session_changed':'ready');
    assert.equal(result.hydrated.length,switchAfterFirst?1:2);
    assert.equal(batches.length,result.hydrated.length);
    for (const batch of batches) {
      assert.equal(batch.fields.symbol,'TSLA');
      assert.equal(batch.fields.newerObservationsRetained,2);
      assert.equal(batch.fields.working,248);
      assert.ok(Number.isFinite(batch.fields.elapsedMs));
    }
    for(const item of result.hydrated){
      const owner=owners.get(item.timeframe);
      const latest=owner.context.priceHistory.at(-1);
      assert.equal(owner.context.marketData.price,latest.c);
      assert.equal(latest.historyOrigin,'broker_native');
      assert.equal(item.strategyHistory[0].source,'CandleStore');
      assert.equal(owner.context.priceHistory.length,250);
    }
  }
  return {name,requests,status:result.status,hydrated:result.hydrated.map(x=>({symbol:x.symbol,timeframe:x.timeframe,
    candles:x.candles,historyComplete:x.historyComplete,strategyHistory:x.strategyHistory})),callbacks,durationMs,
    batchReceipts:batches.map(event=>event.fields),
    sourceSha256:hash(source),scopeFenceObserved:result.status==='session_changed',
    marketDataMatchesRetained:result.hydrated.every(x=>owners.get(x.timeframe).context.marketData.price===owners.get(x.timeframe).context.priceHistory.at(-1).c)};
}
async function main(){
  const results=[await run('complete_two_native_frames',false),await run('session_changes_between_frames',true)];
  Date.now=()=>now;
  const cached=make('1m',true);
  const rows=Array.from({length:8640},(_,i)=>({...candle(i,'1m'),historyOnly:i<8390}));
  cached.processor.processHistoricalCandles(rows,{persist:false,source:'fixture_cache_seed'});
  fs.mkdirSync('data',{recursive:true});
  const saved=cached.store.saveToDisk('data/candle-history.json');
  assert.equal(saved.success,true);
  const fresh=make('1m',true);
  fresh.ctx.candleProcessor=fresh.processor;
  fresh.processor.processHistoricalCandles(rows.slice(-250),{persist:false,source:'fixture_rest_working'});
  const before={working:fresh.context.priceHistory.map(input),indicator:fresh.context.indicatorEngine.getSnapshot(),
    root:fresh.ctx.indicatorEngine.getSnapshot(),saves:fresh.ctx.saves};
  const startCount=fresh.context.retainedHistory.length;
  const scope={brokerId:'alpaca',accountId:'synthetic-paper',accountIdSource:'fixture',assetClass:'stocks',executionMode:'paper'};
  const restore=productionMethod('loadCandleHistory').call(fresh.ctx,'TSLA','1m',scope,rows.at(-250).t);
  const restored=fresh.context.retainedHistory.length-startCount;
  assert.ok(restored>0);
  assert.deepEqual({working:fresh.context.priceHistory.map(input),indicator:fresh.context.indicatorEngine.getSnapshot(),
    root:fresh.ctx.indicatorEngine.getSnapshot(),saves:fresh.ctx.saves},before);
  results.push({name:'actual_native_cache_restore',status:restore.status,restored,
    workingAndIndicatorsUnchanged:true,sourceSha256:hash(source)});
  console.log('HISTORY_RUNNER_RESULT '+JSON.stringify({phase,results,
    limits:'Actual extracted runner hydration/normalization/cache-restoration methods and actual candle consumers; synthetic broker/account/mark/persistence collaborators. No orders, broker calls or runtime activation.'}));
}
main().catch(error=>{console.error(error.stack);process.exitCode=1;});
