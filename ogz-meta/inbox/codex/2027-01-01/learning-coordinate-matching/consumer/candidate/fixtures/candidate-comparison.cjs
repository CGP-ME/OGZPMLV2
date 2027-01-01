'use strict';
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const assert = require('node:assert/strict'), Module = require('node:module');
const root = process.cwd(), sha = b => crypto.createHash('sha256').update(b).digest('hex');
const pin = JSON.parse(fs.readFileSync(path.join(__dirname, 'source-pin.json')));
for (const [file, hash] of Object.entries(pin.files)) assert.equal(sha(fs.readFileSync(file)), hash, file);
const loadedSources = {}, originalLoader = Module._extensions['.js'];
Module._extensions['.js'] = function(module, filename) {
  if (filename.startsWith(root + '/') && !filename.includes('/node_modules/')) loadedSources[path.relative(root, filename)] = sha(fs.readFileSync(filename));
  return originalLoader(module, filename);
};
Object.assign(process.env, { PROFILE: 'paper', WEBSOCKET_AUTH_TOKEN: 'fixture-only',
  ALPACA_API_KEY: 'fixture-only', ALPACA_API_SECRET: 'fixture-only', KRAKEN_API_KEY: 'fixture-only', KRAKEN_API_SECRET: 'fixture-only' });
const settingsPath = 'config/settings.json', originalSettingsBytes = fs.readFileSync(settingsPath);
const originalSettings = JSON.parse(originalSettingsBytes);
const C = require(root + '/foundation/ConfigLoader');
C.load({role:'bot',loadDotenv:false,silent:true});
const { UnifiedPatternMemory } = require(root + '/core/UnifiedPatternMemory');
const { EnhancedPatternChecker } = require(root + '/core/EnhancedPatternRecognition');
const { StrategyOrchestrator } = require(root + '/core/StrategyOrchestrator');
const IndicatorEngine = require(root + '/core/indicators/IndicatorEngine');
const FeatureExtractor = require(root + '/core/FeatureExtractor');
const { RegimeDetector } = require(root + '/core/RegimeDetector');
const TradingLoop = require(root + '/core/TradingLoop');
const TRAIDecisionModule = require(root + '/core/TRAIDecisionModule');
const scope = { symbol:'TSLA',timeframe:'15m',brokerId:'alpaca',accountId:'l01-consumer-fixture',accountIdSource:'fixture',assetClass:'stocks',executionMode:'paper' };
const checker = new EnhancedPatternChecker(), memories = [checker.memory];
const end = Date.now() - 900000;
const candles = Array.from({length:300}, (_, i) => {
  const price = (i < 210 ? 200 - i * .25 : 147.5 + (i - 210) * 1.5) / 10;
  const t = end + (i - 299) * 900000;
  return {...scope,t,etime:t+900000,o:price,h:price+.01,l:price-.01,c:price,v:10000,historyComplete:true};
});
function input(history, transform = null) {
  const engine = new IndicatorEngine({...C.get('indicators.engine'),...C.get('internals.indicators.engine'),symbol:scope.symbol,tf:scope.timeframe});
  engine.updateCandles(history);
  let indicators = engine.getSnapshot().indicators;
  // Exact consumer vocabulary assignment in TradingLoop._gatherData:2029.
  indicators.trend = indicators.superTrendDirection ?? null;
  if (transform) indicators = transform(indicators);
  const feature = FeatureExtractor.extract({indicators,candles:history});
  assert(feature.available, JSON.stringify(feature));
  const detected = new RegimeDetector(C.get('regimeDetection')).detect(indicators, history, {timeframe:scope.timeframe,atrPeriod:engine.config.atrPeriod});
  return {history,indicators,feature,structure:engine.getRawState().sr,regimeInputContext:{timeframe:scope.timeframe,atrPeriod:engine.config.atrPeriod},regime:{currentRegime:detected.regime,confidence:detected.confidence,parameters:detected.details,input:detected.input}};
}
function seed(memory, feature, direction) {
  for (let i=0;i<10;i++) assert(memory.recordOutcome(feature.features, {...scope,featureSchema:feature.featureSchema,featureDefinition:feature.featureDefinition,
    pnl:1,pnlPercent:1,netPnlDollars:1,holdTimeMs:900000,exitReason:'synthetic-completed',strategy:'EMASMACrossover',
    timestamp:Date.now()-1000-i,tradeId:'synthetic-'+memories.indexOf(memory)+'-'+i,direction,outcomeStatus:'complete'}));
}
function setEnabled(enabled) {
  const settings = structuredClone(originalSettings);
  settings.positionSizing.learningSizing.enabled = enabled;
  fs.writeFileSync(settingsPath, JSON.stringify(settings));
  C.load({role:'bot',loadDotenv:false,silent:true,force:true});
  assert.equal(C.get('positionSizing.learningSizing.enabled'),enabled);
}
function evaluate(data, memory, gathered = null) {
  const orch = new StrategyOrchestrator({mtfBaseTimeframe:scope.timeframe});
  for (const candle of data.history) orch.ingestMarketCandle(scope.symbol,candle);
  const mtf = orch.captureDecisionMtf(scope.symbol,data.history.at(-1));
  checker.memory = memory;
  const patterns = gathered ? gathered.patterns : checker.analyzePatterns({featureRecord:data.feature,...scope});
  const row = orch.evaluate(gathered ? gathered.indicators : data.indicators,patterns,gathered ? gathered.regime : data.regime,data.history,{price:data.history.at(-1).c,timeframe:scope.timeframe,symbol:scope.symbol,mtf,patternMemory:memory,patternScope:scope});
  return {row,patterns,registeredStrategies:orch.strategies.map(s=>s.name)};
}
function compact(row) {
  return {action:row.action,winnerStrategy:row.winnerStrategy,direction:row.direction,confidence:row.confidence,
    sizingMultiplier:row.sizingMultiplier,learningSnapshot:row.learningSnapshot,sizingContributors:row.sizingContributors};
}
function query(memory, feature, override = {}) {
  return memory.getConfidence(feature.features,{...scope,featureSchema:feature.featureSchema,...override},
    {sameDirectionOnly:true,sameStrategyOnly:false,direction:'long',strategy:'EMASMACrossover'});
}
function difference(a,b) {
  assert.equal(a.featureSchema,b.featureSchema);
  return a.labels.map((label,i)=>({label,index:i,stored:a.features[i],query:b.features[i],delta:b.features[i]-a.features[i]}));
}
function paired(data,memory) {
  setEnabled(false); const disabled = evaluate(data,memory);
  setEnabled(true); const enabled = evaluate(data,memory);
  assert.equal(enabled.row.winnerStrategy,disabled.row.winnerStrategy);
  assert.equal(enabled.row.direction,disabled.row.direction);
  assert.equal(enabled.row.confidence,disabled.row.confidence);
  return {disabled:compact(disabled.row),enabled:compact(enabled.row),registeredStrategies:enabled.registeredStrategies,patterns:enabled.patterns};
}
function naturalOrder(data, seedFeature, enabled) {
  setEnabled(enabled);
  const memory = new UnifiedPatternMemory();memories.push(memory);
  assert.equal(memory.getStats().total,0);seed(memory,seedFeature,'long');
  checker.memory=memory;
  const before={lookup:query(memory,data.feature),stats:memory.getStats()};
  const broadcasts=[];
  const loop=new TradingLoop({config:scope,patternChecker:checker,regimeDetection:C.get('regimeDetection'),backtestFast:false,
    broadcastPatternAnalysis:(patterns,indicators,symbol)=>broadcasts.push({patterns,indicators,symbol})});
  const gathered=loop._gatherData(data.history.at(-1).c,{fibonacciDetector:null},scope.symbol,
    {timestamp:data.history.at(-1).t,volume:data.history.at(-1).v},scope.timeframe,
    {priceHistory:data.history,indicators:structuredClone(data.indicators),structure:data.structure,regimeInputContext:data.regimeInputContext});
  assert.deepEqual(gathered.featureRecord.features,data.feature.features);
  assert.equal(broadcasts.length,1);
  const after={lookup:query(memory,data.feature),stats:memory.getStats()};
  const selected=evaluate(data,memory,gathered);
  return {enabled,before,after,gatherPatterns:gathered.patterns,recordedObservations:loop._patternObservationCount,
    selected:compact(selected.row),registeredStrategies:selected.registeredStrategies};
}
function naturalPair(data, seedFeature) {
  const disabled=naturalOrder(data,seedFeature,false),enabled=naturalOrder(data,seedFeature,true);
  assert.equal(enabled.selected.winnerStrategy,disabled.selected.winnerStrategy);
  assert.equal(enabled.selected.direction,disabled.selected.direction);
  assert.equal(enabled.selected.confidence,disabled.selected.confidence);
  return {disabled,enabled};
}
async function extraConsumers(ordinary, near, different, memory) {
  // Use the genuine singleton consumed by the local TRAI method; never initialize a provider.
  assert.strictEqual(require(root+'/core/UnifiedPatternMemory').getInstance(),memory);
  setEnabled(false);
  const trai = new TRAIDecisionModule();
  assert.equal(trai.traiCore,null);
  const failureScope={...scope,accountId:'l01-consumer-failure'};
  for(let i=0;i<10;i++)assert(memory.recordOutcome(ordinary.feature.features,{...failureScope,
    featureSchema:ordinary.feature.featureSchema,featureDefinition:ordinary.feature.featureDefinition,
    pnl:-1,pnlPercent:-1,netPnlDollars:-1,holdTimeMs:900000,exitReason:'synthetic-completed',strategy:'EMASMACrossover',
    timestamp:Date.now()-1000-i,tradeId:'synthetic-failure-'+i,direction:'long',outcomeStatus:'complete'}));
  const tags=[];
  for(const [outcome,caseScope] of [['success',scope],['failure',failureScope]]) {
    for(const [kind,data] of [['exact',ordinary],['similar',different]]) {
      const queryScope={...caseScope,featureSchema:data.feature.featureSchema};
      const lookup=memory.getConfidence(data.feature.features,queryScope);
      const avoid=memory.shouldAvoid(data.feature.features,queryScope);
      const promoted=memory.isPromoted(data.feature.features,queryScope);
      const confidence=await trai.calculateConfidence({action:'BUY',confidence:.92},
        {...caseScope,featureRecord:data.feature},{sentiment:'neutral',risk:'medium'});
      assert.equal(avoid,outcome==='failure');assert.equal(promoted,outcome==='success');
      assert.equal(confidence,outcome==='success'?lookup.confidence:0);
      assert.equal(lookup.source,(kind==='exact'?'learned_':'similarity_')+outcome);
      tags.push({outcome,kind,lookup,shouldAvoid:avoid,isPromoted:promoted,traiConfidence:confidence});
    }
  }
  assert.equal(trai.traiCore,null);assert.equal(trai.state.isInitialized,false);
  // Existing customer threshold only. This test value is not a calibration proposal.
  setEnabled(true);
  const thresholdBefore={value:C.get('patternMemory.dtwThreshold'),lookup:query(memory,different.feature),selected:compact(evaluate(different,memory).row)};
  const thresholdSettings=structuredClone(originalSettings);
  thresholdSettings.patternMemory.dtwThreshold=.99;thresholdSettings.positionSizing.learningSizing.enabled=true;
  fs.writeFileSync(settingsPath,JSON.stringify(thresholdSettings));C.load({role:'bot',loadDotenv:false,silent:true,force:true});
  assert.equal(C.get('patternMemory.dtwThreshold'),.99);
  const thresholdAfter={value:C.get('patternMemory.dtwThreshold'),different:query(memory,different.feature),near:query(memory,near.feature),
    exact:query(memory,ordinary.feature),selected:compact(evaluate(different,memory).row)};
  assert.equal(thresholdAfter.different,null);assert(thresholdAfter.near);assert(thresholdAfter.exact);
  assert.equal(thresholdAfter.selected.winnerStrategy,thresholdBefore.selected.winnerStrategy);
  assert.equal(thresholdAfter.selected.direction,thresholdBefore.selected.direction);
  assert.equal(thresholdAfter.selected.confidence,thresholdBefore.selected.confidence);
  assert.equal(thresholdBefore.selected.sizingContributors.learningMultiplier,2);
  assert.equal(thresholdAfter.selected.sizingContributors.learningMultiplier,1);
  setEnabled(false);
  const flatHistory=structuredClone(candles),last=flatHistory.at(-1);
  Object.assign(last,{o:last.c,h:last.c,l:last.c});
  const flat=input(flatHistory),flatChangedHistory=structuredClone(flatHistory);flatChangedHistory.at(-1).v/=10;
  const flatChanged=input(flatChangedHistory),flatMemory=new UnifiedPatternMemory();memories.push(flatMemory);
  assert.equal(flatMemory.getStats().total,0);seed(flatMemory,flat.feature,'long');
  assert.equal(flat.feature.status,'partial');assert.equal(flat.feature.features.length,8);
  assert(!flat.feature.labels.includes('priceAction'));assert.equal(flatChanged.feature.featureSchema,flat.feature.featureSchema);
  assert.notEqual(flat.feature.featureSchema,ordinary.feature.featureSchema);
  const flatExact=query(flatMemory,flat.feature),flatSimilar=query(flatMemory,flatChanged.feature),crossSchema=query(flatMemory,ordinary.feature);
  assert.equal(flatExact.similarity,1);assert.equal(flatSimilar.source,'similarity_success');assert.equal(crossSchema,null);
  const expectedSimilarity=Math.max(0,1-flat.feature.features.reduce((sum,value,index)=>sum+Math.abs(value-flatChanged.feature.features[index]),0)/(8*C.get('internals.patternMemory.matching.distanceScale')));
  assert.equal(flatSimilar.similarity,expectedSimilarity);
  return {sourceTagConsumers:tags,traiProviderInitialized:false,thresholdControl:{before:thresholdBefore,after:thresholdAfter,restored:C.get('patternMemory.dtwThreshold')},
    eightCoordinate:{flat:{feature:flat.feature,lastCandle:flat.history.at(-1)},changed:{feature:flatChanged.feature,lastCandle:flatChanged.history.at(-1)},
      coordinates:difference(flat.feature,flatChanged.feature),exact:flatExact,similar:flatSimilar,expectedSimilarity,crossSchema,
      direct:paired(flatChanged,flatMemory),actualGatherOrder:naturalPair(flatChanged,flat.feature)}};
}
async function main() {
  const ordinary = input(candles), memory = memories[0];
  assert.equal(memory.getStats().total,0,'Synthetic bank must start empty');
  seed(memory,ordinary.feature,'long');
  const nearCandles=structuredClone(candles); nearCandles.at(-1).v *= 1.1;
  const differentCandles=structuredClone(candles); differentCandles.at(-1).h += .3; differentCandles.at(-1).l -= .3; differentCandles.at(-1).v /= 10;
  const near=input(nearCandles),different=input(differentCandles);
  const controls={exact:query(memory,ordinary.feature),near:query(memory,near.feature),different:query(memory,different.feature),
    otherAccount:query(memory,different.feature,{accountId:'other-fixture'}),otherTimeframe:query(memory,different.feature,{timeframe:'1h'}),
    otherSchema:query(memory,different.feature,{featureSchema:'explicit-other-schema'})};
  assert.equal(controls.otherAccount,null);assert.equal(controls.otherTimeframe,null);assert.equal(controls.otherSchema,null);
  const actual = {ordinary:{...ordinary,history:undefined,lastCandle:candles.at(-1)},near:{...near,history:undefined,lastCandle:nearCandles.at(-1)},
    different:{...different,history:undefined,lastCandle:differentCandles.at(-1)},nearCoordinates:difference(ordinary.feature,near.feature),
    differentCoordinates:difference(ordinary.feature,different.feature),controls,
    exactSizing:paired(ordinary,memory),differentSizing:paired(different,memory),
    actualGatherOrder:{exact:naturalPair(ordinary,ordinary.feature),different:naturalPair(different,ordinary.feature)}};
  const aHistory=structuredClone(candles).map(c=>({...c,v:1000}));
  Object.assign(aHistory.at(-1),{o:aHistory.at(-1).c-.01,h:aHistory.at(-1).c+.005,l:aHistory.at(-1).c-.015});
  const bHistory=structuredClone(aHistory);bHistory.at(-1).v=7600/19.6;
  const controlled=atrNormalized=>indicators=>({...indicators,rsiNormalized:.2,trend:'up',atrNormalized,bb:{percentB:.2}});
  const a=input(aHistory,controlled(.2)),b=input(bHistory,controlled(.85));
  const controlledMemory=new UnifiedPatternMemory();memories.push(controlledMemory);
  assert.equal(controlledMemory.getStats().total,0);seed(controlledMemory,a.feature,'long');
  const dto={qualification:'Controlled RSI/trend/normalized ATR/BB DTO fields; not all candle-derived. Actual extractor, UPM, EPR and registered orchestrator execute.',
    a:{indicators:a.indicators,feature:a.feature,lastCandle:aHistory.at(-1)},b:{indicators:b.indicators,feature:b.feature,lastCandle:bHistory.at(-1)},
    coordinates:difference(a.feature,b.feature),exact:query(controlledMemory,a.feature),matched:query(controlledMemory,b.feature),sizing:paired(b,controlledMemory),actualGatherOrder:naturalPair(b,a.feature)};
  const siblingConsumers=await extraConsumers(ordinary,near,different,memory);
  fs.writeFileSync(settingsPath,originalSettingsBytes);C.load({role:'bot',loadDotenv:false,silent:true,force:true});
  for(const [file,hash] of Object.entries(pin.files))assert.equal(sha(fs.readFileSync(file)),hash,file);
  const result={source:pin,initialLearningSizing:originalSettings.positionSizing.learningSizing,settingsChangedInIsolation:['positionSizing.learningSizing.enabled','patternMemory.dtwThreshold (0.99 threshold contrast only)'],
    sourceSettingsRestored:true,ordinary:actual,controlledDto:dto,siblingConsumers,loadedSources,
    limits:['Synthetic candles/outcomes in disposable isolation; no real bank prevalence or runtime claim.',
      'All originally configured strategy registrations run; no solo filter or strategy replacement. Existing match threshold is changed only in the explicitly isolated threshold contrast and restored.',
      'Controlled DTO contrast is separate from ordinary producer-derived inputs. High ordinary similarity alone is not a defect verdict.',
      'Actual _gatherData and registered selection boundary execute in source order; no complete runner admission, broker execution, orders or fills are claimed.',
      'No replacement metric, calibration, learning-policy or customer-enable change.']};
  await new Promise((resolve,reject)=>process.stdout.write('\nL01_CANDIDATE_RESULT='+JSON.stringify(result)+'\n',e=>e?reject(e):resolve()));
}
main().catch(error=>{console.error(error.stack);process.exitCode=1;}).finally(async()=>{
  fs.writeFileSync(settingsPath,originalSettingsBytes);
  for(const memory of memories)await memory.cleanup();
});
