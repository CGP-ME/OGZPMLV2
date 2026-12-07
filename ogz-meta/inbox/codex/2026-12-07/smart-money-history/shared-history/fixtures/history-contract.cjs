'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const assert = require('assert/strict');
const req = f => require(path.resolve(f));
req('test/helpers/require-isolation.cjs')();
const identity = require('./source.json');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const verify = () => { for (const [file, hash] of Object.entries(identity.hashes)) assert.equal(sha(fs.readFileSync(file)),hash,file); };
verify();
const scratch = fs.mkdtempSync('/tmp/sms-native-contract-');
process.env.DOTENV_CONFIG_PATH = path.join(scratch,'synthetic.env');
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH, 'ALPACA_API_KEY=synthetic\nALPACA_API_SECRET=synthetic\nKRAKEN_API_KEY=synthetic\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic\n');
process.env.PROFILE = 'paper';
const Config = req('foundation/ConfigLoader'); Config.load({silent:true});
const SMS = req('modules/SmartMoneySweep');
const { CandleStore } = req('core/CandleStore');
const { SymbolTradingContext } = req('core/SymbolTradingContext');
const { StrategyOrchestrator: Orchestrator } = req('core/StrategyOrchestrator');
const Processor = req('core/CandleProcessor');
const Loop = req('core/TradingLoop');
const smsConfig = Config.get('strategies.SmartMoneySweep');
const classifier = new SMS(() => smsConfig);
const durations = {'1m':60000,'5m':300000,'15m':900000,'30m':1800000,'1h':3600000,'4h':14400000,'1d':86400000};
const end = Date.parse('2026-12-07T00:00:00Z');
function candles(frame,count,symbol='BTC-USD',brokerId='kraken') {
 const span=durations[frame];
 return Array.from({length:count},(_,i)=>{
  const t=end-(count-i)*span, inside=classifier._inCashSession(new Date(t));
  const price=(inside?100:200)+Math.sin(i/4);
  return {symbol,timeframe:frame,brokerId,accountId:'synthetic-account',accountIdSource:'synthetic_fixture',
    assetClass:brokerId==='alpaca'?'stocks':'crypto',executionMode:'paper',
    t,etime:t+span,o:price,h:price+2,l:price-2,c:price+1,v:100+i%29,
    historyComplete:true,historyOrigin:'broker_rest',historyObservedAt:end};
 });
}
function input(store, frame, symbol='BTC-USD', brokerId='kraken') {
 const latest=store.getCandles(symbol,frame).at(-1);
 return {source:'CandleStore',symbol,timeframe:frame,cutoff:latest.etime,
  candles:structuredClone(store.getRetainedCandles(symbol,frame).filter(c=>c.etime<=latest.etime && c.brokerId===brokerId && c.historyComplete))};
}
const results=[];
for(const frame of Object.keys(durations)) {
 const sms=new SMS(()=>smsConfig), store=new CandleStore({maxCandles:250,historyRequirements:tf=>[sms.getHistoryRequirement(tf)]});
 const rows=candles(frame,Math.max(250,sms.getHistoryRequirement(frame).fetchBars));
 store.addCandles('BTC-USD',frame,rows);
 const frozen=input(store,frame), working=store.getCandles('BTC-USD',frame);
 let profileInput=null, calculated=null; const real=sms._computeVolumeProfile;
 sms._computeVolumeProfile=function(selected){profileInput=structuredClone(selected);calculated=real.call(this,selected);return calculated;};
 sms.update(working.at(-1),working,frozen);
 const status=sms.historyStatus;
 const expected=rows.filter(c=>classifier._inCashSession(new Date(c.t))).slice(-status.required);
 if(status.required>0){assert.equal(status.status,'ready',frame);assert.deepEqual(profileInput,expected,frame);assert.deepEqual(calculated,real.call(sms,expected));}
 else {assert.equal(status.reason,'profile_count_unavailable');assert.equal(profileInput,null);}
 assert.deepEqual(working,rows.slice(-250));
 results.push({case:'native_profile',frame,received:rows.length,retained:store.getRetainedCandles('BTC-USD',frame).length,working:working.length,readiness:status,profile:calculated});
}
// Real shortage and the registered consumer's unavailable receipt, then real recovery.
const orch=new Orchestrator({mtfBaseTimeframe:'15m'});
assert.ok(orch.strategies.some(s=>s.name==='SmartMoneySweep'));
const shortStore=new CandleStore({maxCandles:250,historyRequirements:tf=>orch.getHistoryRequirements(tf)});
const shortRows=candles('15m',250);shortStore.addCandles('BTC-USD','15m',shortRows);
const entry=orch.strategies.find(s=>s.name==='SmartMoneySweep');
orch.currentEvaluationUnavailableStrategies=[];
const unavailable=entry.evaluate({priceHistory:shortStore.getCandles('BTC-USD','15m'),entriesEnabled:true,
 extras:{symbol:'BTC-USD',timeframe:'15m',strategyHistory:input(shortStore,'15m')}});
assert.equal(unavailable.reason,'profile_history_incomplete');assert.equal(unavailable.history.selected,0);
assert.equal(unavailable.manualReconciliationRequired,undefined);
results.push({case:'registered_shortage',receipt:unavailable});
const allRows=candles('15m',700);shortStore.addCandles('BTC-USD','15m',allRows);
entry.evaluate({priceHistory:shortStore.getCandles('BTC-USD','15m'),entriesEnabled:true,
 extras:{symbol:'BTC-USD',timeframe:'15m',strategyHistory:input(shortStore,'15m')}});
assert.equal(orch.symbolStrategyModules.get('SmartMoneySweep').get('BTC-USD').get('15m').historyStatus.status,'ready');
results.push({case:'recovered_without_reset',readiness:orch.symbolStrategyModules.get('SmartMoneySweep').get('BTC-USD').get('15m').historyStatus});
function owner(extended){
 const strategyOrchestrator=new Orchestrator({mtfBaseTimeframe:'1m'});
 const store=new CandleStore({maxCandles:250,historyRequirements:tf=>extended?strategyOrchestrator.getHistoryRequirements(tf):[]});
 const frame=new SymbolTradingContext('BTC-USD',store,{timeframe:'1m',
  indicatorConfig:{...Config.get('indicators.engine'),...Config.get('internals.indicators.engine'),tf:'1m'},
  emaCrossoverConfigProvider:()=>({...Config.get('strategies.EMASMACrossover'),...Config.get('strategyBehavior.emaCrossover')}),
  maDynamicSRConfig:Config.get('strategies.MADynamicSR'),maDynamicSRConfigProvider:()=>Config.get('strategies.MADynamicSR'),
  volumeProfileConfigProvider:()=>Config.get('strategies.VolumeProfile')});
 const ctx={_candleStore:store,candleTimeframe:'1m',tradingPair:'TSLA',priceHistory:[],
  config:{dataFeed:Config.get('dataFeed')},strategyOrchestrator,getSymbolTimeframeContext:()=>frame};
 return {ctx,frame,store,processor:new Processor(ctx)};
}
const extended=owner(true),control=owner(false), warm=candles('1m',8640);
for(const row of warm.slice(0,-250)) extended.processor.processNewCandle({...row},{retainOnly:true,persist:false});
assert.equal(extended.frame.priceHistory.length,0,'retention-only must not become working input');
for(const row of warm.slice(-250)){
 extended.processor.processNewCandle({...row},{persist:false});control.processor.processNewCandle({...row},{persist:false});
 assert.deepEqual(extended.frame.priceHistory,control.frame.priceHistory);
 assert.deepEqual({...extended.frame.indicatorEngine.getSnapshot(),timestamp:null},{...control.frame.indicatorEngine.getSnapshot(),timestamp:null});
 assert.deepEqual(extended.frame.emaCrossover.getSnapshot(),control.frame.emaCrossover.getSnapshot());
 assert.deepEqual(extended.frame.maDynamicSR.getSnapshot(),control.frame.maDynamicSR.getSnapshot());
 assert.deepEqual(extended.frame.volumeProfile.getProfile(),control.frame.volumeProfile.getProfile());
}
assert.equal(extended.frame.lastNativeData,null);
const decision=Loop.prototype.captureDecisionInput.call({ctx:extended.ctx},'BTC-USD','1m');
const beforeDigest=sha(JSON.stringify(decision));
const later={...warm.at(-1),t:end,etime:end+60000,o:101,h:103,l:99,c:102,historyComplete:false,historyObservedAt:end};
extended.processor.processNewCandle(later,{persist:false});
assert.equal(sha(JSON.stringify(decision)),beforeDigest,'frozen decision changed');
assert.ok(decision.strategyHistory.candles.every(c=>c.etime<=decision.strategyHistory.cutoff));
assert.ok(decision.strategyHistory.candles.length>250);
const comparableMtf = s => ({...s,confluence:{...s.confluence,timestamp:null},indicators:Object.fromEntries(Object.entries(s.indicators).map(([tf,v])=>[tf,{...v,timestamp:null}]))});
assert.deepEqual(comparableMtf(decision.mtf),comparableMtf(Loop.prototype.captureDecisionInput.call({ctx:control.ctx},'BTC-USD','1m').mtf));
results.push({case:'same_production_capture_and_working_consumers',workingRows:250,comparedAfterEveryRow:['OHLC','IndicatorEngine','EMA','MA_SR','VolumeProfile'],retainedRows:decision.strategyHistory.candles.length,frozenDigest:beforeDigest,nativeWatermark:null});
// Completed history survives cache, preserves inactive slots and refuses unproven input.
const file=path.join(scratch,'history.json');
const legacy={schemaVersion:2,unit:'ms',savedAt:123,candles:{legacy:[{t:123}]}};fs.writeFileSync(file,JSON.stringify(legacy));
let saved=extended.store.saveToDisk(file);assert.equal(saved.success,true);assert.equal(saved.legacyPreserved,true);
const disk=JSON.parse(fs.readFileSync(file));assert.deepEqual(disk.legacy,legacy);
assert.ok(Object.values(disk.histories).flat().every(c=>c.historyComplete && c.etime<=end));
const restored=new CandleStore({maxCandles:250,historyRequirements:tf=>[classifier.getHistoryRequirement(tf)]});
const loaded=restored.loadFromDisk(file,'kraken','BTC-USD','1m');assert.equal(loaded.status,'loaded');
assert.ok(loaded.candles.length>1950);assert.ok(loaded.candles.some(c=>c.t<end-14400000));
assert.equal(restored.loadFromDisk(file,'alpaca','BTC-USD','1m').status,'absent');
restored.addCandles('TSLA','15m',candles('15m',700,'TSLA','alpaca'));assert.equal(restored.saveToDisk(file).success,true);
assert.deepEqual(restored.loadFromDisk(file,'kraken','BTC-USD','1m').candles,loaded.candles);
const restartRows=loaded.candles.map(c=>({...c,historyOnly:true}));restored.addCandles('BTC-USD','1m',restartRows);
restored.addCandles('BTC-USD','1m',warm.slice(-250).map(c=>({...c,historyOnly:false})));
const restartInput=input(restored,'1m');assert.equal(classifier.describeHistory(warm.at(-1),restartInput).status,'ready');
const damaged=path.join(scratch,'damaged.json');fs.writeFileSync(damaged,'broken-json');const preserved=fs.readFileSync(damaged);
assert.equal(restored.loadFromDisk(damaged,'kraken','BTC-USD','1m').status,'read_failed');assert.equal(restored.saveToDisk(damaged).success,false);assert.deepEqual(fs.readFileSync(damaged),preserved);
const legacyFile=path.join(scratch,'legacy.json');fs.writeFileSync(legacyFile,JSON.stringify(legacy));assert.equal(restored.loadFromDisk(legacyFile,'kraken','BTC-USD','1m').status,'unverified_legacy_cache');
results.push({case:'cache_restart',saved,restored:loaded.candles.length,readiness:classifier.describeHistory(warm.at(-1),restartInput),inactiveSlotPreserved:true,wrongBrokerExcluded:true,legacyPreserved:true,formingExcluded:true,corruptFilePreserved:true});
async function verifyHydration() {
 const Bot=req('run-empire-v2');
 const historyPath=path.resolve('data/candle-history.json');
 fs.mkdirSync(path.dirname(historyPath),{recursive:true});
 fs.writeFileSync(historyPath,JSON.stringify(legacy));
 async function hydrate(capacity) {
  const lane=owner(true), bot=lane.ctx, calls=[];
  Object.setPrototypeOf(bot,Bot.prototype);
  bot.config={...bot.config,executionMode:'paper',enableBacktestMode:false};
  bot.observationTimeframes=[]; bot.candleProcessor=lane.processor;
  bot.candleAggregator=new (req('core/CandleAggregator').CandleAggregator)();
  const broker={getBrokerName:()=> 'kraken', getCandles:async(symbol,frame,limit)=>{calls.push({symbol,frame,limit});return warm.slice(-Math.min(limit,capacity));}};
  bot.sessionRouter={activeBroker:broker,activeSession:'crypto',activeCallbackEpoch:7,transitionInProgress:false};
  bot.getCandleScopeEnvelope=overrides=>({brokerId:'kraken',accountId:'synthetic-account',accountIdSource:'synthetic_fixture',assetClass:'crypto',executionMode:'paper',...overrides});
  const receipt=await bot.hydrateActiveTimeframeFromRest(['BTC-USD']);
  assert.equal(lane.frame.lastNativeData,null); assert.equal(lane.frame.priceHistory.length,250);
  assert.equal(receipt.hydrated[0].strategyHistory[0].brokerId,'kraken');
  return {receipt,calls};
 }
 const first=await hydrate(8640); assert.equal(first.receipt.hydrated[0].strategyHistory[0].status,'ready');
 const second=await hydrate(721); assert.equal(second.receipt.hydrated[0].strategyHistory[0].status,'ready');
 const restoredBody=JSON.parse(fs.readFileSync(historyPath));
 fs.writeFileSync(historyPath,JSON.stringify({schemaVersion:3,unit:'ms',histories:{}}));
 const coldLimited=await hydrate(721); assert.equal(coldLimited.receipt.hydrated[0].strategyHistory[0].reason,'profile_history_incomplete');
 assert.equal(coldLimited.receipt.unavailable.length,0,'profile shortage must not quarantine transport');
 results.push({case:'actual_runner_hydration_and_restart_restore',first,second,coldLimited,legacyPreserved:JSON.stringify(restoredBody.legacy)===JSON.stringify(legacy)});
}
verifyHydration().then(()=>{
verify();
console.log('SMS_HISTORY_CONTRACT_RESULT='+JSON.stringify({status:'verified',sourceFilesVerifiedBeforeAndAfter:Object.keys(identity.hashes).length,results,limitations:['Synthetic native history and isolated production method execution; no broker network, order, natural fill or profitability claim.','Cash-clock selection semantics and IVB reconstruction are unchanged. Native daily auto-lookback remains unavailable.']}));
process.exit(0);
}).catch(error=>{console.error(error);process.exit(1);});
