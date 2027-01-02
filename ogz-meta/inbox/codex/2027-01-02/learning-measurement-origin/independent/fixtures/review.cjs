'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const crypto = require('crypto');
const vm = require('vm');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const mode = process.argv[2] || 'candidate';
const pin = require('./source-pin.json');
if (mode === 'baseline') {
  for (const [name, source] of Object.entries(require('./base-sources.json'))) fs.writeFileSync(path.join(root, name), source);
}
const digest = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const source = Object.fromEntries(Object.keys(pin.files).map(name => [name, digest(path.join(root, name))]));
if (mode === 'candidate') assert.deepEqual(source, pin.files);
for (const name of ['KRAKEN_API_KEY','KRAKEN_API_SECRET','ALPACA_API_KEY','ALPACA_API_SECRET','WEBSOCKET_AUTH_TOKEN']) process.env[name]='synthetic-independent-origin';
process.env.PROFILE='paper';
const NOW = Date.parse('2027-01-02T00:00:00Z');
Date.now = () => NOW;
const C = require(path.join(root,'foundation/ConfigLoader'));
C.load({role:'bot',loadDotenv:false,silent:true});
const save = changes => {
  const receipt=C.getReceipt();
  const result=C.saveSettings({requestId:'independent-origin',expectedRevision:receipt.settings,expectedSettingsHash:receipt.settingsHash,changes});
  assert.equal(result.success,true,JSON.stringify(result)); return {changed:result.changed};
};
const Engine=require(path.join(root,'core/indicators/IndicatorEngine'));
const Feature=require(path.join(root,'core/FeatureExtractor'));
const {EnhancedPatternChecker}=require(path.join(root,'core/EnhancedPatternRecognition'));
const {UnifiedPatternMemory}=require(path.join(root,'core/UnifiedPatternMemory'));
const TradingLoop=require(path.join(root,'core/TradingLoop'));
const OrderExecutor=require(path.join(root,'core/OrderExecutor'));
const TradeJournal=require(path.join(root,'core/TradeJournal'));
const State=require(path.join(root,'core/StateManager'));
const {getInstance:getExitContracts}=require(path.join(root,'core/ExitContractManager'));
const results={mode,source,cases:[],facts:{}};
function check(name,fn) { const value=fn(); results.cases.push({name,pass:true}); return value; }
const scope={symbol:'BTC-USD',brokerId:'kraken',accountId:'independent-origin',accountIdSource:'broker',assetClass:'crypto',executionMode:'paper',timeframe:'1m'};
const candles=Array.from({length:240},(_,i)=>({timeframe:'1m',t:NOW-(240-i)*60000,etime:NOW-(239-i)*60000,o:100+i*.17,h:100.7+i*.17,l:99.6+i*.17,c:100.3+i*.17,v:1000+i%7*100}));
const volatile=Array.from({length:240},(_,i)=>({...candles[i],o:100+i*.07+3*Math.sin(i*.55),h:101+i*.07+3*Math.sin(i*.55),l:99+i*.07+3*Math.sin(i*.55),c:100.5+i*.07+3*Math.sin(i*.55)}));
const engine=new Engine({...C.get('indicators.engine'),symbol:scope.symbol});
const movingEngine=new Engine({...C.get('indicators.engine'),symbol:scope.symbol});
engine.computeBatch(candles); movingEngine.computeBatch(volatile);
const snapshot=engine.getSnapshot();
const beforeSettings=structuredClone(C.get('indicators.engine'));
const movingRsiBefore=movingEngine.getSnapshot().indicators.rsi;
const checker=new EnhancedPatternChecker();
const memory=checker.memory;
const broadcast=[];
const ctx={config:{...scope,enableBacktestMode:false},patternChecker:checker,backtestFast:false,
 regimeDetection:C.get('regimeDetection'),broadcastPatternAnalysis:(patterns,indicators,symbol)=>broadcast.push({patterns,indicators,symbol})};
const loop=new TradingLoop(ctx);
function gather(input=snapshot) {return loop._gatherData(candles.at(-1).c,{},scope.symbol,{...scope,volume:1200},scope.timeframe,{priceHistory:candles,indicators:structuredClone(input.indicators),regimeInputContext:{timeframe:'1m',atrPeriod:C.get('indicators.engine.atrPeriod')},structure:null});}
const first=gather();
check('ordinary production gather retains observation',()=>{assert.equal(first.featureRecord.available,true);assert.ok(first.patterns.length);assert.ok(Object.keys(memory.patterns).length);});
const p14=first.patterns.find(p=>p.features?.length);
const lookup={...scope,featureSchema:p14.featureSchema};
check('origin includes actual producer settings',()=>{if(mode==='candidate'){
 assert.equal(p14.featureOrigin.indicatorSettings.rsi.period,beforeSettings.rsiPeriod);
 assert.equal(p14.featureOrigin.indicatorSettings.macd.fastPeriod,beforeSettings.macdFast);
 assert.equal(p14.featureOrigin.candleSample.count,candles.length);
 assert.equal(memory.getPatternStats(p14.features,lookup).measurementOrigins.representative.indicatorSettings.rsi.period,beforeSettings.rsiPeriod);
}});
const executor=new OrderExecutor({config:{...scope,tradingMode:'PAPER'},patternChecker:checker});
function closedOutcome(pattern,id,pnl=1) {
 const trade={...scope,orderId:id,patterns:[pattern],entryStrategy:'RSI'};
 return executor._recordClosedTradePatternOutcome(trade,{tradeId:id,outcomeStatus:'complete',direction:'long',netPnlDollars:pnl,netPnlPercent:pnl,holdMs:60000,exitReason:'signal',strategy:'RSI',closedAt:NOW});
}
check('ordinary completed result recorded',()=>assert.equal(closedOutcome(p14,'origin-before'),true));
const firstStats=memory.getConfidence(p14.features,lookup);
results.facts.before={features:p14.features,schema:p14.featureSchema,confidence:firstStats.confidence,source:firstStats.source};
(async()=>{
 const state=State.getInstance();
 const contract={...getExitContracts().getDefaultContract('RSI',{timeframe:'1m'}),timeframe:'1m'};
 const open=await state.openPosition(100,candles.at(-1).c,{...scope,orderId:'saved-origin',action:'BUY',direction:'long',entryStrategy:'RSI',entryTime:NOW,patterns:first.patterns,entryIndicators:first.indicators,exitContract:contract,entryOrderQuantity:100/candles.at(-1).c,entryOrderQuantityUnit:'base',remainingOrderQuantity:100/candles.at(-1).c,remainingOrderQuantityUnit:'base'});
 assert.equal(open.success,true,JSON.stringify(open));
 const savedTrade=state.get('activeTrades').get('saved-origin');
 const reloadedState=new State.StateManager();
 const reloadedTrade=reloadedState.get('activeTrades').get('saved-origin');
 assert.ok(reloadedTrade,'synthetic persisted trade reloaded');
 const journal=new TradeJournal({dataDir:'/tmp/independent-origin-journal',scope,startingBalance:10000,maxInMemoryTrades:100,maxEquityPoints:100});
 const journalEntry=journal.recordEntry({orderId:'saved-origin',direction:'BUY',entryPrice:reloadedTrade.entryPrice,size:100,usdValue:100,confidence:85,fees:reloadedTrade.entryFee,patterns:reloadedTrade.patterns,indicators:first.indicators,entryStrategy:'RSI',timestamp:NOW});
 assert.ok(journalEntry);
 const saveUnchanged=save({'indicators.engine.rsiPeriod':beforeSettings.rsiPeriod});
 check('unchanged Save preserves revision behavior',()=>assert.equal(saveUnchanged.changed,false));
 save({'indicators.engine.rsiPeriod':7});
 const nextSnapshot=engine.getSnapshot();
 const movingRsiAfter=movingEngine.getSnapshot().indicators.rsi;
 const second=gather(nextSnapshot);
 const p7=second.patterns.find(p=>p.features?.length);
 check('period Save updates actual measurement without changing schema',()=>{
  assert.notEqual(movingRsiBefore,movingRsiAfter);
  assert.equal(p7.featureSchema,p14.featureSchema);
  assert.deepEqual(p7.features,p14.features);
  if(mode==='candidate') assert.equal(p7.featureOrigin.indicatorSettings.rsi.period,7);
 });
 check('saved trade and journal retain earlier entry settings',()=>{if(mode==='candidate'){
  assert.equal(reloadedTrade.patterns[0].featureOrigin.indicatorSettings.rsi.period,beforeSettings.rsiPeriod);
  assert.equal(journalEntry.patterns[0].featureOrigin.indicatorSettings.rsi.period,beforeSettings.rsiPeriod);
  const reloadedJournal=new TradeJournal({dataDir:'/tmp/independent-origin-journal',scope,startingBalance:10000,maxInMemoryTrades:100,maxEquityPoints:100});
  assert.equal(reloadedJournal.openTrades.get('saved-origin').patterns[0].featureOrigin.indicatorSettings.rsi.period,beforeSettings.rsiPeriod);
 }});
 check('entry TRAI receipt retains original origin',()=>{if(mode==='candidate') assert.equal(executor._entryPatternRecordForTrai(reloadedTrade).featureOrigin.indicatorSettings.rsi.period,beforeSettings.rsiPeriod);});
 check('closing an older entry uses entry origin after Save',()=>assert.equal(executor._recordClosedTradePatternOutcome(reloadedTrade,{tradeId:'saved-origin',outcomeStatus:'complete',direction:'long',netPnlDollars:-1,netPnlPercent:-1,holdMs:60000,exitReason:'signal',strategy:'RSI',closedAt:NOW}),true));
 check('new entry result records new settings',()=>assert.equal(closedOutcome(p7,'origin-after'),true));
 const mixed=memory.getPatternStats(p7.features,lookup);
 check('representative and mixed outcome origins remain distinct',()=>{if(mode==='candidate'){
  assert.equal(mixed.measurementOrigins.representative.indicatorSettings.rsi.period,beforeSettings.rsiPeriod);
  assert.deepEqual(mixed.measurementOrigins.outcomeSettings.map(g=>[g.indicatorSettings.rsi.period,g.count]),[[beforeSettings.rsiPeriod,2],[7,1]]);
 }});
 // Exercise both historical match projections using ordinary production-generated features.
 for(let i=0;i<Math.max(C.get('patternMemory.minSamples'),checker.options.fastPathMinTradeHistory)+2;i++) memory.recordObservation(p7.features,{...lookup,featureOrigin:p7.featureOrigin,featureDefinition:p7.featureDefinition});
 const normal=checker.analyzePatterns({...scope,featureRecord:second.featureRecord})[0];
 const fast=checker.analyzePatterns({...scope,featureRecord:second.featureRecord,fastPath:true})[0];
 check('normal and fast match consumers carry origin disclosure',()=>{if(mode==='candidate'){
  assert.equal(normal.matchedMeasurementOrigins.retainedCount,3);
  assert.equal(fast.matchedMeasurementOrigins.retainedCount,3);
 }});
 const {StrategyOrchestrator}=require(path.join(root,'core/StrategyOrchestrator'));
 const orchestrator=new StrategyOrchestrator({mtfBaseTimeframe:'1m'});
 for(const candle of candles)orchestrator.ingestMarketCandle(scope.symbol,candle);
 const mtf=orchestrator.captureDecisionMtf(scope.symbol,candles.at(-1));
 const strategyResult=orchestrator.evaluate(second.indicators,[normal],second.regime,candles,{symbol:scope.symbol,timeframe:'1m',patternMemory:memory,patternScope:scope,price:candles.at(-1).c,mtf});
 const learningReceipts=[];
 function collectReceipts(value){if(!value||typeof value!=='object')return;if(value.learningSnapshot)learningReceipts.push(value.learningSnapshot);for(const [key,child]of Object.entries(value))if(key!=='learningSnapshot')collectReceipts(child);}
 collectReceipts(strategyResult);
 results.facts.strategyDebug=strategyResult;
 check('native strategy receipt preserves current and matched origins',()=>{
  assert.ok(learningReceipts.length,'native strategies must produce a learning receipt');
  for(const receipt of learningReceipts){if(mode==='candidate'){
   assert.equal(receipt.featureOrigin.indicatorSettings.rsi.period,7);
   assert.equal(receipt.matchedMeasurementOrigins.representative.indicatorSettings.rsi.period,beforeSettings.rsiPeriod);
  }}
 });
 results.facts.strategy={direction:strategyResult.direction,winnerStrategy:strategyResult.winnerStrategy,confidence:strategyResult.confidence,sizingMultiplier:strategyResult.sizingMultiplier,
  receipts:learningReceipts.map(x=>({featureSource:x.featureSource,featureSchema:x.featureSchema,source:x.source,confidence:x.confidence,sampleCount:x.sampleCount,sizingQualification:x.sizingQualification,featureOrigin:x.featureOrigin,matchedMeasurementOrigins:x.matchedMeasurementOrigins}))};
 // Snapshot writes/reloads happen only in this disposable filesystem.
 assert.equal(memory.save().success,true);
 const reloadedMemory=new UnifiedPatternMemory();
 check('pattern bank save/reload retains observed and outcome origins',()=>{if(mode==='candidate') assert.deepEqual(reloadedMemory.getPatternStats(p7.features,lookup).measurementOrigins,mixed.measurementOrigins);});
 // Mutate a detached caller object after recording; the saved representative/outcomes are owned copies.
 if(mode==='candidate') p7.featureOrigin.indicatorSettings.rsi.period=99;
 check('recorded origins are owned snapshots',()=>{if(mode==='candidate') assert.equal(memory.getPatternStats(p7.features,lookup).measurementOrigins.outcomeSettings.at(-1).indicatorSettings.rsi.period,7);});
 if(mode==='candidate') p7.featureOrigin.indicatorSettings.rsi.period=7;
 const limit=C.get('patternMemory.recentResultCount');
 for(let i=0;i<limit+1;i++) assert.equal(closedOutcome(p7,'retained-'+i,i%2?1:-1),true);
 const retained=memory.getPatternStats(p7.features,lookup);
 check('disclosure names the retained window and its counts',()=>{if(mode==='candidate'){
  assert.equal(retained.measurementOrigins.retainedCount,limit);
  assert.equal(retained.measurementOrigins.retainedLimit,limit);
  assert.equal(retained.measurementOrigins.population,'retained_outcomes_only');
  assert.deepEqual(retained.measurementOrigins.outcomeSettings.map(g=>[g.indicatorSettings.rsi.period,g.count]),[[7,limit]]);
 }});
 // Historical producer shape: remove only metadata from this synthetic bank and reload it.
 memory.saveOrThrow();
 const bank=JSON.parse(fs.readFileSync(memory.storagePath,'utf8'));
 for(const pattern of Object.values(bank.patterns)) {delete pattern.featureOrigin;for(const outcome of pattern.outcomes) delete outcome.featureOrigin;}
 fs.writeFileSync(memory.storagePath,JSON.stringify(bank));
 const legacyMemory=new UnifiedPatternMemory();
 const legacyStats=legacyMemory.getPatternStats(p7.features,lookup);
 check('valid legacy bank is explicit unknown without migration',()=>{if(mode==='candidate'){
  assert.equal(legacyStats.measurementOrigins.representative,null);
  assert.deepEqual(legacyStats.measurementOrigins.outcomeSettings,[{indicatorSettings:null,count:limit}]);
  const disk=JSON.parse(fs.readFileSync(memory.storagePath,'utf8'));
  assert.ok(Object.values(disk.patterns).every(p=>!Object.hasOwn(p,'featureOrigin')));
 }});
 // Native runner methods, no bot constructor, startup, broker or network transport.
 const Runner=require(path.join(root,'run-empire-v2'));
 const frames=[];
 const runner=Object.create(Runner.prototype);
 Object.assign(runner,{candleTimeframe:'1m',priceHistory:candles,symbolContexts:new Map(),patternChecker:checker,
  dashboardWs:{readyState:1,send:raw=>frames.push(JSON.parse(raw))},marketData:{symbol:scope.symbol,volume:1200},
  getCandleScopeEnvelope:()=>({...scope})});
 runner.broadcastPatternAnalysis([normal],second.indicators,scope.symbol);
 const frame=frames.find(f=>f.type==='pattern_analysis'); assert.ok(frame,JSON.stringify(frames));
 const nodes=new Map();
 const rootNode={innerHTML:'',classList:{add(){},remove(){},toggle(){}}}; nodes.set('patternCard',rootNode);
 const handlers=new Map();
 const OGZ={register(name,value){this[name]=value;},get(name){return name==='Socket'?{registerHandler:(name,handler)=>handlers.set(name,handler),unregisterHandler:name=>handlers.delete(name)}:null;},bus:{on(){},off(){}}};
 const document={getElementById:id=>nodes.get(id),createElement:()=>({remove(){}}),head:{appendChild:node=>nodes.set(node.id,node)},addEventListener(){}};
 const browser={window:{OGZ},document,console,Date,Map,Set,setTimeout:fn=>{fn();return 0;},clearTimeout(){}};
 vm.runInNewContext(fs.readFileSync(path.join(root,'public/js/panels/pattern-card.js'),'utf8'),browser,{filename:'public/js/panels/pattern-card.js'});
 const card=OGZ.PatternCard;card.init();card.setSymbol(scope.symbol);assert.ok(handlers.has('pattern_analysis'));
 handlers.get('pattern_analysis')(frame);
 const mixedHtml=rootNode.innerHTML;
 check('public Pattern Card renders actual runner frame origins',()=>{assert.ok(card._compute().currentPattern);if(mode==='candidate'){
  assert.ok(mixedHtml.includes('Current observation'));
  assert.ok(mixedHtml.includes('RSI: 7 periods'));
  assert.ok(mixedHtml.includes(`RSI: ${beforeSettings.rsiPeriod} periods`));
  assert.ok(mixedHtml.includes('Origins of 3 retained outcomes'));
  assert.ok(mixedHtml.includes('not the entire outcome history'));
 }});
 const legacyChecker=new EnhancedPatternChecker();legacyChecker.memory=legacyMemory;
 const legacyPattern=legacyChecker.analyzePatterns({...scope,featureRecord:second.featureRecord})[0];
 frames.length=0;runner.broadcastPatternAnalysis([legacyPattern],second.indicators,scope.symbol);
 handlers.get('pattern_analysis')(frames.find(f=>f.type==='pattern_analysis'));
 const legacyHtml=rootNode.innerHTML;
 check('public card distinguishes new current origin and unknown old origin',()=>{if(mode==='candidate'){
 assert.ok(legacyHtml.includes('RSI: 7 periods'));assert.ok(legacyHtml.includes('Origin unknown — indicator settings were not recorded.'));
 }});
 results.facts.numeric={movingRsiBefore,movingRsiAfter,features:p7.features,schema:p7.featureSchema,legacyConfidence:legacyMemory.getConfidence(p7.features,lookup).confidence,
 normalConfidence:normal.confidence,fastConfidence:fast.confidence,tradeSize:reloadedTrade.sizeUsd,tradeFee:reloadedTrade.entryFee,patternCount:Object.keys(memory.patterns).length,window:limit};
 results.facts.origins={mixed:mixed.measurementOrigins,retained:retained.measurementOrigins,legacy:legacyStats.measurementOrigins};
 results.facts.consumer={mixedHtml,legacyHtml,frame};
 results.loadedSource=Object.fromEntries(Object.keys(require.cache).filter(file=>file.startsWith(root+'/')&&!file.includes('/node_modules/')&&!file.includes('/independent/')).map(file=>[path.relative(root,file),digest(file)]));
 results.sourceAfter=Object.fromEntries(Object.keys(pin.files).map(name=>[name,digest(path.join(root,name))]));
 assert.deepEqual(results.sourceAfter,source);
 console.log('INDEPENDENT_RESULT='+JSON.stringify(results));
 process.exit(0);
})().catch(error=>{console.error('INDEPENDENT_FAILURE='+JSON.stringify({mode,message:error.message,stack:error.stack,cases:results.cases,facts:results.facts}));process.exit(1);});
