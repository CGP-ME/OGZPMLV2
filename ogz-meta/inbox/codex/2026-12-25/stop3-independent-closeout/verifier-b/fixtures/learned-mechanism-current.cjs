'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
require(path.join(process.cwd(),'test/helpers/require-isolation.cjs'))();
const settings=JSON.parse(fs.readFileSync('config/settings.json'));
settings.patternMemory.persistToDisk=false;
settings.launchProfiles.paper.strategies.soloFilter=['EMASMACrossover'];
settings.positionSizing.learningSizing={calibration:"provisional",enabled:false,minimumSamples:10,minimumSimilarity:.8,sameDirectionOnly:true,sameStrategyOnly:false,
 tiers:{1:{minimumSuccessRate:.7,multiplier:1.2},2:{minimumSuccessRate:.8,multiplier:1.6},3:{minimumSuccessRate:.9,multiplier:2}}};
fs.writeFileSync('config/settings.json',JSON.stringify(settings));
process.env.PROFILE='paper';
for(const k of ['ALPACA_API_KEY','ALPACA_API_SECRET','KRAKEN_API_KEY','KRAKEN_API_SECRET'])process.env[k]='synthetic-learning-sizing';
process.env.WEBSOCKET_AUTH_TOKEN='synthetic-learning-sizing';
const C=require(path.join(process.cwd(),'foundation/ConfigLoader'));C.load({role:'bot',loadDotenv:false,silent:true});
const {UnifiedPatternMemory}=require(path.join(process.cwd(),'core/UnifiedPatternMemory'));
const {StrategyOrchestrator}=require(path.join(process.cwd(),'core/StrategyOrchestrator'));
const IndicatorEngine=require(path.join(process.cwd(),'core/indicators/IndicatorEngine'));
const FeatureExtractor=require(path.join(process.cwd(),'core/FeatureExtractor'));
const {RegimeDetector}=require(path.join(process.cwd(),'core/RegimeDetector'));
const {LearningSnapshotSchema}=require(path.join(process.cwd(),'core/dto/DecisionLedgerSchema'));
const scope={symbol:'TSLA',timeframe:'15m',brokerId:'alpaca',accountId:'sizing-fixture',accountIdSource:'fixture',assetClass:'stocks',executionMode:'paper'};
const end=Date.now()-900000;
function wave(short=false){return Array.from({length:300},(_,i)=>{const c=(i<210?200-i*.25:147.5+(i-210)*1.5)/10; const price=short?40-c:c; const t=end+(i-299)*900000;
 return {...scope,t,etime:t+900000,o:price,h:price+.01,l:price-.01,c:price,v:10000,historyComplete:true};});}
function evaluate(history,memory,patterns){
 const orch=new StrategyOrchestrator({mtfBaseTimeframe:'15m'}); let row,used;
 for(let i=199;i<history.length;i++){
  const h=history.slice(0,i+1),engine=new IndicatorEngine({...C.get('indicators.engine'),...C.get('internals.indicators.engine'),symbol:scope.symbol,tf:scope.timeframe});
  engine.updateCandles(h);const indicators=engine.getSnapshot().indicators;
  // TradingLoop._gatherData (current line 2028) supplies this consumer representation.
  indicators.trend=indicators.superTrendDirection??null;
  h.forEach(c=>orch.ingestMarketCandle(scope.symbol,c));
  const mtf=orch.captureDecisionMtf(scope.symbol,h.at(-1));
  const detected=new RegimeDetector(C.get('regimeDetection')).detect(indicators,h,{timeframe:'15m',atrPeriod:engine.config.atrPeriod});
  const regime={currentRegime:detected.regime,confidence:detected.confidence,parameters:detected.details,input:detected.input};
  const feature=FeatureExtractor.extract({indicators,candles:h});
  const activePatterns=feature.available?[{...feature,name:'synthetic-market-features',confidence:.75}]:[];
  if(memory && patterns && i===history.length-1) patterns(memory,feature,h.at(-1).etime);
  row=orch.evaluate(indicators,activePatterns,regime,h,{price:h.at(-1).c,timeframe:'15m',symbol:scope.symbol,mtf,patternMemory:memory,patternScope:scope});
  if(row.winnerStrategy==='EMASMACrossover' && row.direction === (history[0].c < history[199].c ? 'sell' : 'buy')){used={history:h,indicators,feature,patterns:activePatterns};break;}
 }
 return {row,...used};
}
function seed(memory,feature,time, wins=9, direction='long',strategy='other-strategy',count=10,complete=true){
 assert(feature.available);
 for(let i=0;i<count;i++){const pnl=i<wins?1:-1;assert(memory.recordOutcome(feature.features,{...scope,featureSchema:feature.featureSchema,
   pnl,pnlPercent:pnl,netPnlDollars:pnl,holdTimeMs:900000,exitReason:'synthetic-completed',strategy,timestamp:time-1000-i,tradeId:`fixture-${direction}-${time}-${i}`,direction,...(complete?{outcomeStatus:'complete'}:{})}));}
}
const WebSocketManager=require(path.join(process.cwd(),'core/WebSocketManager'));
const settingsReceipts=[];
const settingsManager=new WebSocketManager({dashboardWs:{readyState:1,send:message=>settingsReceipts.push(JSON.parse(message))}});
function reload(changes){
 const flat={};
 function visit(object,prefix){for(const [key,value] of Object.entries(object)){
  if(value!==null && typeof value==='object' && !Array.isArray(value))visit(value,prefix+'.'+key);else flat[prefix+'.'+key]=value;
 }}
 visit(changes,'positionSizing.learningSizing');
 const view=C.getSettingsView();
 const result=settingsManager.handleSettings({type:'set_settings',requestId:'learning-fixture-'+settingsReceipts.length,expectedRevision:view.configuration.settings,expectedSettingsHash:view.configuration.settingsHash,changes:flat});
 assert(result.success,JSON.stringify(result));
 for(const [key,value] of Object.entries(flat))assert.deepEqual(C.get(key),value);
 return result;
}
async function main(){
const rows=[];
for(const short of [false,true]) {
 const direction=short?'short':'long', history=evaluate(wave(short),null).history;
 const disabled=evaluate(history,new UnifiedPatternMemory(),(m,f,t)=>seed(m,f,t,9,direction));
 assert.equal(disabled.row.winnerStrategy,'EMASMACrossover');assert.equal(disabled.row.sizingContributors.learningMultiplier,1);
 reload({enabled:true});
 const qualified=evaluate(history,new UnifiedPatternMemory(),(m,f,t)=>seed(m,f,t,9,direction));
 assert.equal(qualified.row.winnerStrategy,disabled.row.winnerStrategy);assert.equal(qualified.row.direction,disabled.row.direction);assert.equal(qualified.row.confidence,disabled.row.confidence);
 assert.equal(qualified.row.sizingContributors.learningMultiplier,2,JSON.stringify(qualified.row.sizingContributors.learnedSizing));assert.equal(qualified.row.sizingMultiplier,disabled.row.sizingMultiplier*2);
 assert.equal(qualified.row.learningSnapshot.sizingQualification.evidence.successRate,.9);assert.equal(qualified.row.learningSnapshot.decisionImpact,'sizing_request_only');
 assert(LearningSnapshotSchema.safeParse(qualified.row.learningSnapshot).success);
 const tierOne=evaluate(history,new UnifiedPatternMemory(),(m,f,t)=>seed(m,f,t,7,direction));
 assert.equal(tierOne.row.sizingContributors.learningMultiplier,1.2);
 reload({minimumSamples:11});
 const tooFew=evaluate(history,new UnifiedPatternMemory(),(m,f,t)=>seed(m,f,t,9,direction));
 assert.equal(tooFew.row.sizingContributors.learnedSizing.reason,'insufficient_completed_outcomes');
 reload({minimumSamples:10,minimumSimilarity:1});
 const near=evaluate(history,new UnifiedPatternMemory(),(m,f,t)=>seed(m,{...f,features:f.features.map((v,i)=>i===f.features.findIndex(n=>Math.abs(n)<998)?v+.123:v)},t,9,direction));
 assert.equal(near.row.sizingContributors.learningMultiplier,1);
 assert.equal(near.row.sizingContributors.learnedSizing.reason,'match_similarity_below_requirement');
 reload({minimumSimilarity:.8});
 const opposite=evaluate(history,new UnifiedPatternMemory(),(m,f,t)=>seed(m,f,t,10,short?'long':'short'));
 assert.equal(opposite.row.sizingContributors.learningMultiplier,1);assert.equal(opposite.row.sizingContributors.learnedSizing.evidence.sampleCount,0);
 const legacy=evaluate(history,new UnifiedPatternMemory(),(m,f,t)=>seed(m,f,t,10,direction,'other-strategy',10,false));
 assert.equal(legacy.row.sizingContributors.learningMultiplier,1);assert.equal(legacy.row.sizingContributors.learnedSizing.evidence.sampleCount,0);
 reload({sameStrategyOnly:true});
 const wrongStrategy=evaluate(history,new UnifiedPatternMemory(),(m,f,t)=>seed(m,f,t,10,direction));assert.equal(wrongStrategy.row.sizingContributors.learningMultiplier,1);
 reload({sameStrategyOnly:false,sameDirectionOnly:false});
 const pooled=evaluate(history,new UnifiedPatternMemory(),(m,f,t)=>seed(m,f,t,8,short?'long':'short'));assert.equal(pooled.row.sizingContributors.learningMultiplier,1.6);
 const selected=row=>({winnerStrategy:row.winnerStrategy,direction:row.direction,confidence:row.confidence,sizingMultiplier:row.sizingMultiplier,learningSnapshot:row.learningSnapshot});
 rows.push({direction,disabled:selected(disabled.row),qualified:selected(qualified.row),opposite:opposite.row.sizingContributors.learnedSizing,legacy:legacy.row.sizingContributors.learnedSizing,wrongStrategy:wrongStrategy.row.sizingContributors.learnedSizing,tierOne:tierOne.row.sizingContributors.learnedSizing,tooFew:tooFew.row.sizingContributors.learnedSizing,near:near.row.sizingContributors.learnedSizing,pooled:pooled.row.sizingContributors.learnedSizing});
 reload({enabled:false,sameDirectionOnly:true});
}
fs.writeSync(1,'RESULT '+JSON.stringify({rows,mechanismOnly:true,actualRegisteredStrategy:true})+'\n');
}
module.exports={C,scope,wave,evaluate,seed,reload,UnifiedPatternMemory,settingsReceipts};
if(require.main===module) main().then(()=>process.exit(0),e=>{console.error(e.stack);process.exit(1);});
