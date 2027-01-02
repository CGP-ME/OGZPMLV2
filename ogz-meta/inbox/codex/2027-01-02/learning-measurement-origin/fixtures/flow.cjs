'use strict';
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const root=process.cwd();
require(root+'/test/helpers/require-isolation.cjs')();
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const pin=JSON.parse(fs.readFileSync(__dirname+'/source-pin.json'));
for(const [name,expected] of Object.entries(pin.files)) if(hash(fs.readFileSync(name))!==expected) throw Error('Source mismatch: '+name);
const settingsBytes=fs.readFileSync('config/settings.json');
fs.writeFileSync('.env','WEBSOCKET_AUTH_TOKEN=isolated-review-token-not-real\nKRAKEN_API_KEY=isolated\nKRAKEN_API_SECRET=aXNvbGF0ZWQ=\nALPACA_API_KEY=isolated\nALPACA_API_SECRET=isolated\nBROKER_ACCOUNT_ID=independent-fixture\n');
process.env.PROFILE='paper';
const Bot=require(root+'/run-empire-v2.js');
const ConfigLoader=require(root+'/foundation/ConfigLoader');
const IndicatorEngine=require(root+'/core/indicators/IndicatorEngine');
const FeatureExtractor=require(root+'/core/FeatureExtractor');
const {UnifiedPatternMemory,getInstance}=require(root+'/core/UnifiedPatternMemory');
const {EnhancedPatternChecker}=require(root+'/core/EnhancedPatternRecognition');
const {StrategyOrchestrator}=require(root+'/core/StrategyOrchestrator');
const TradingLoop=require(root+'/core/TradingLoop');
const {makePublicConsumer,browserErrors}=require('./public-host.cjs');
const clone=x=>structuredClone(x);
const out={head:pin.head,checks:[],cases:{},limits:[
 'Synthetic ordinary OHLC and synthetic completed outcomes; no actual trade, private bank or natural customer incident.',
 'Actual production methods execute in the disposable launcher. Public scripts use a minimal offline DOM/socket host, not a live browser.',
 'No settings, eligibility, calibration, or sizing enablement changes beyond the one requested isolated RSI-period save.'
]};
const check=(name,pass,actual)=>out.checks.push({name,pass:!!pass,...(actual===undefined?{}:{actual})});
const scope={symbol:'BTC-USD',timeframe:'15m',brokerId:'kraken',accountId:'independent-fixture',accountIdSource:'fixture',assetClass:'crypto',executionMode:'paper'};
const candles=Array.from({length:220},(_,i)=>{
 const c=100+i*.02+.7*Math.sin(i/5),o=100+(i-1)*.02+.7*Math.sin((i-1)/5),t=1798500000000+i*900000;
 return {o,h:Math.max(o,c)+.3,l:Math.min(o,c)-.3,c,v:100+10*Math.sin(i/7),t,etime:t+900000,symbol:scope.symbol,tf:scope.timeframe,timeframe:scope.timeframe};
});
const m=new UnifiedPatternMemory(), checker=new EnhancedPatternChecker(); checker.memory=m;
const engine=new IndicatorEngine({...ConfigLoader.get('indicators.engine'),...ConfigLoader.get('internals.indicators.engine'),symbol:scope.symbol,tf:scope.timeframe});
const ui=makePublicConsumer();
const frames=[];
const bot=Object.create(Bot.prototype);
Object.assign(bot,{config:{...scope,enableBacktestMode:false},brokerAccountIdentities:new Map(),sessionRouterConfig:{mode:'static',staticSession:'crypto'},candleTimeframe:scope.timeframe,patternChecker:checker,priceHistory:candles,symbolContexts:new Map([[scope.symbol,{priceHistory:candles}]]),dashboardWs:{readyState:1,send(text){const frame=JSON.parse(text);frames.push(frame);ui.feed(frame);}}});
const loop=new TradingLoop({config:scope,patternChecker:checker,regimeDetection:ConfigLoader.get('regimeDetection'),broadcastPatternAnalysis:bot.broadcastPatternAnalysis.bind(bot)});
const selection={sameDirectionOnly:true,sameStrategyOnly:false,direction:'long',strategy:'RSI'};
function query(record){return m.getConfidence(record.features,{...scope,featureSchema:record.featureSchema},selection);}
function produce(indicators){return {indicators:clone(indicators),record:FeatureExtractor.extract({indicators,candles})};}
function save(value,id){const view=ConfigLoader.getSettingsView();const r=ConfigLoader.saveSettings({requestId:id,expectedRevision:view.configuration.settings,expectedSettingsHash:view.configuration.settingsHash,changes:{'indicators.engine.rsiPeriod':value}});return {success:r.success,saved:r.saved,applied:r.applied,changed:r.changed,reason:r.reason,configuration:r.configuration,field:r.fields?.['indicators.engine.rsiPeriod']};}
function train(record,count,label){const tagged={...scope,featureSchema:record.featureSchema,featureDefinition:record.featureDefinition,featureOrigin:record.featureOrigin}; const sig=m.recordObservation(record.features,tagged);for(let i=0;i<count;i++){if(!m.recordOutcome(record.features,{...tagged,outcomeStatus:'complete',tradeId:label+'-'+i,direction:'long',timestamp:Date.now(),netPnlDollars:10,pnl:10,pnlPercent:1,holdTimeMs:900000,exitReason:'fixture_close',strategy:'RSI'})) throw Error('Synthetic outcome rejected');}return sig;}
function consumer(p,patterns){const o=new StrategyOrchestrator({mtfBaseTimeframe:scope.timeframe});const mtf=o.captureDecisionMtf(scope.symbol,candles.at(-1));const r=o.evaluate(p.indicators,patterns,null,candles,{...scope,price:candles.at(-1).c,patternScope:scope,patternMemory:m,mtf});return {action:r.action,direction:r.direction,confidence:r.confidence,winnerStrategy:r.winnerStrategy,sizingMultiplier:r.sizingMultiplier,sizingContributors:r.sizingContributors,learningSnapshot:r.learningSnapshot,filteredResults:r.filteredResults,unavailableStrategies:r.unavailableStrategies};}
function gather(p){const start=frames.length;const g=loop._gatherData(candles.at(-1).c,{fibonacciDetector:null},scope.symbol,{symbol:scope.symbol,volume:candles.at(-1).v},scope.timeframe,{indicators:clone(p.indicators),priceHistory:candles,structure:null,regimeInputContext:{timeframe:scope.timeframe,atrPeriod:engine.config.atrPeriod}});return {featureRecord:g.featureRecord,patterns:g.patterns,frames:frames.slice(start),public:ui.state(),consumer:consumer(p,g.patterns),queryAfterObservation:query(p.record)};}
try{
 out.settings={before:ConfigLoader.getReceipt(),field:ConfigLoader.getSettingsView().fields['indicators.engine.rsiPeriod'],engine:clone(ConfigLoader.get('indicators.engine')),sizing:clone(ConfigLoader.get('positionSizing.learningSizing'))};
 out.input={scope,candles};
 const initial=produce(engine.computeBatch(candles).indicators);
 check('Ordinary initial engine produces complete learned features',initial.record.available,initial.record);
 const sig=train(initial.record,12,'prior-setting');
 out.cases.before={producer:initial,signature:sig,query:query(initial.record),bank:clone(m.patterns),gather:gather(initial)};
 const sameSave=save(out.settings.engine.rsiPeriod,'independent-unchanged-rsi');
 const same=produce(engine.updateCandle(candles.at(-1)).indicators);
 out.cases.unchanged={save:sameSave,producer:same,query:query(same.record),gather:gather(same)};
 check('Unchanged supported save is accepted without revision or feature changes',sameSave.success&&sameSave.changed===false&&JSON.stringify(same.record.features)===JSON.stringify(initial.record.features)&&sameSave.configuration.fingerprint===out.settings.before.fingerprint,sameSave);
 const changedSave=save(7,'independent-hot-rsi-7');
 const hot=produce(engine.updateCandle(candles.at(-1)).indicators);
 const fresh=new IndicatorEngine({...ConfigLoader.get('indicators.engine'),...ConfigLoader.get('internals.indicators.engine'),symbol:scope.symbol,tf:scope.timeframe});
 const freshRecord=produce(fresh.computeBatch(candles).indicators);
 out.cases.hot={save:changedSave,enginePeriod:engine.config.rsiPeriod,producer:hot,fresh:freshRecord,queryBeforeObservation:query(hot.record),bankBeforeObservation:clone(m.patterns),gather:gather(hot)};
 check('Supported changed save publishes new receipt and period',changedSave.success&&changedSave.changed===true&&changedSave.configuration.fingerprint!==out.settings.before.fingerprint&&engine.config.rsiPeriod===7,changedSave);
 check('Existing hot engine equals fresh current recipe on retained history',JSON.stringify(hot.record.features)===JSON.stringify(freshRecord.record.features));
 check('This ordinary setting change changes RSI measurement but retains layout-normalization schema',hot.record.features[0]!==initial.record.features[0]&&hot.record.featureSchema===initial.record.featureSchema,{before:initial.indicators.rsi,after:hot.indicators.rsi,schema:hot.record.featureSchema});
 check('No change to customer learned-sizing enablement or thresholds',JSON.stringify(out.settings.sizing)===JSON.stringify(ConfigLoader.get('positionSizing.learningSizing')));
 out.cases.hot.afterOutcomeSignature=train(hot.record,1,'current-setting');
 out.cases.hot.bankAfterOutcome=clone(m.patterns);
 out.cases.hot.queryAfterOutcome=query(hot.record);
 check('Current indicator settings travel through extraction and gathered pattern evidence',hot.record.featureOrigin?.indicatorSettings?.rsi?.period===7 && out.cases.hot.gather.patterns.every(p=>p.featureOrigin?.indicatorSettings?.rsi?.period===7));
 check('Initial settings remain attached to stored representative and completed outcomes',Object.values(out.cases.before.bank).every(p=>p.featureOrigin?.indicatorSettings?.rsi?.period===14 && p.outcomes.every(o=>o.featureOrigin?.indicatorSettings?.rsi?.period===14)));
 const wire=out.cases.hot.gather.frames.find(f=>f.type==='pattern_analysis');
 check('Runner carries origin metadata to current public card',wire.pattern.allPatterns.every(p=>p.featureOrigin?.indicatorSettings?.rsi?.period===7),wire.pattern);
 out.settings.after=ConfigLoader.getReceipt();
 out.browserErrors=browserErrors;
 check('Runner emits ordinary current frames before and after the supported save',['before','unchanged','hot'].every(k=>out.cases[k].gather.frames.some(f=>f.type==='pattern_analysis')));
 check('Public handler accepts current frames without host errors',browserErrors.length===0,browserErrors);
}catch(error){out.failure={message:error.message,stack:error.stack};}
finally{
 clearInterval(m._saveTimer);clearInterval(getInstance()._saveTimer);
 fs.writeFileSync('config/settings.json',settingsBytes);
 out.loadedSources=Object.keys(require.cache).filter(p=>p.startsWith(root+'/')&&!p.includes('/node_modules/')&&!p.includes('/independent/')).sort().map(p=>({path:path.relative(root,p),sha256:hash(fs.readFileSync(p))}));
 out.summary={completed:!out.failure,checks:out.checks.length,failed:out.checks.filter(c=>!c.pass).length};
 process.stdout.write('\nINDEPENDENT_RESULT='+JSON.stringify(out)+'\n',()=>process.exit(out.failure||out.summary.failed?1:0));
}
