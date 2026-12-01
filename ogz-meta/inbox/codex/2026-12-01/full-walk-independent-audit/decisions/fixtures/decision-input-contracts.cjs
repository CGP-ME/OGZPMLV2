'use strict';
// Synthetic inputs only. Run through scripts/test-isolated.py with explicit --fixture.
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs');
const fs = require('fs');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = '/tmp/decision-input-contracts.env';
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH, 'ALPACA_API_KEY=synthetic-key\nALPACA_API_SECRET=synthetic-secret\nKRAKEN_API_KEY=synthetic-key\nKRAKEN_API_SECRET=synthetic-secret\nWEBSOCKET_AUTH_TOKEN=synthetic-token\n');
const Config = require(root + '/foundation/ConfigLoader');
Config.load({silent:true});
const {StrategyOrchestrator} = require(root + '/core/StrategyOrchestrator');
const {FeatureExtractor: LearnedFeatures} = require(root + '/core/EnhancedPatternRecognition');
const NamedFeatures = require(root + '/core/FeatureExtractor');
const ORB = require(root + '/modules/OpeningRangeBreakout');
const optimized = require(root + '/core/OptimizedIndicators');
const UMExport = require(root + '/core/UnifiedPatternMemory');
function run(name, fn) { try { console.log('OBSERVATION '+JSON.stringify({name,result:fn()})); } catch(error) { console.log('OBSERVATION '+JSON.stringify({name,error:error.stack})); process.exitCode=1; } }
const scope={symbol:'SYNTH',brokerId:'synthetic',accountId:'fixture',accountIdSource:'fixture',assetClass:'stocks',executionMode:'paper',timeframe:'15m'};
run('supplemental_resolved_configuration',()=>Object.fromEntries(['regimeBoosts','volumeProfileBoosts','indicators.engine','internals.candlePatterns','strategies.NoWickImbalance','strategies.OpeningRangeBreakout','internals.multiTimeframe.scoring','positionSizing'].map(k=>[k,Config.get(k)])));
run('two_feature_schemas_same_market',()=>{
 const candles=Array.from({length:60},(_,i)=>({t:Date.UTC(2026,0,1)+i*900000,o:100+i*.2,h:101+i*.2,l:99+i*.2,c:100.1+i*.2,v:1000+i*10}));
 const common={rsi:60,macd:1,macdSignal:.5,trend:'up',atrPercent:1,bbPercentB:60};
 return {learned:LearnedFeatures.extract({candles,rsi:common.rsi,macd:common.macd,signal:common.macdSignal,trend:common.trend}),named:NamedFeatures.extract({candles,indicators:common})};
});
run('mtf_closed_but_week_old',()=>{
 const orch=new StrategyOrchestrator({mtfBaseTimeframe:'1m'}); const mtf=orch.mtfAdapter;
 const start=Date.UTC(2026,10,1);
 for(const [tf,ms] of [['1m',60000],['1h',3600000]]) for(let i=0;i<60;i++) {
  const close=100+i*.2;mtf.ingestCandle({...scope,timeframe:tf,t:start+i*ms,etime:start+(i+1)*ms,o:close,h:close+.4,l:close-.4,c:close,v:1000},tf);
 }
 const decision={...scope,timeframe:'1m',etime:start+10*86400000};
 const snapshot=mtf.captureDecisionSnapshot(decision);
 const mismatched=mtf.captureDecisionSnapshot({...decision,accountId:'other-fixture'});
 return {decisionEnd:decision.etime,latestEndByFrame:Object.fromEntries(Object.entries(snapshot.candles).filter(([,a])=>a.length).map(([tf,a])=>[tf,a.at(-1).etime])),includedIndicators:Object.keys(snapshot.indicators),confluence:snapshot.confluence,mismatchedAccountIndicators:Object.keys(mismatched.indicators)};
});
run('orb_native_hour_window',()=>{
 const make=()=>new ORB(()=>Config.get('strategies.OpeningRangeBreakout'),()=>Config.get('exitContracts.OpeningRangeBreakout'));
 const bar=(t,h=102,l=99)=>({...scope,timeframe:'1h',t,etime:t+3600000,o:100,h,l,c:101,v:1000});
 const aligned=make();[14,15,16].forEach(hour=>aligned.update(bar(Date.UTC(2026,11,1,hour))));
 const openAnchored=make();const t=Date.UTC(2026,11,1,14,30);openAnchored.update(bar(t,110,90));
 return {hourAlignedState:aligned.state,hourAlignedOpeningRange:aligned.openingRange,openAnchoredBarEnd:t+3600000,openAnchoredState:openAnchored.state,openAnchoredOpeningRange:openAnchored.openingRange};
});
run('optimized_ema_chronology',()=>{
 const candles=[100,110,120].map(c=>({c}));
 const actual=optimized._calculateEMACore(candles,3);
 let chronological=100;for(const c of [110,120]) chronological=.5*c+.5*chronological;
 return {prices:[100,110,120],period:3,actual,chronologicalSameSeedConvention:chronological};
});
run('memory_prune_status_order',()=>{
 const UM=typeof UMExport==='function'?UMExport:UMExport.UnifiedPatternMemory;const mem=new UM();clearInterval(mem._saveTimer);
 const a=[.1,.1,.1,.1,.1,.1,.1,.1,.1],b=[.8,.8,.8,.8,.8,.8,.8,.8,.8];
 const outcome=pnl=>({...scope,pnl,pnlPercent:pnl,holdTimeMs:60000,exitReason:'synthetic',strategy:'Synthetic'});
 for(let i=0;i<10;i++){mem.recordOutcome(a,outcome(1));mem.recordOutcome(b,outcome(i%2?1:-1));}
 const before=Object.values(mem.patterns).map(p=>({status:p.status,features:p.features,winRate:p.winRate}));
 const originalConfig=mem.config;Object.defineProperty(mem,'config',{get:()=>({...originalConfig,maxPatterns:1})});mem.prune();
 return {syntheticRetentionLimit:1,before,after:Object.values(mem.patterns).map(p=>({status:p.status,features:p.features,winRate:p.winRate}))};
});
