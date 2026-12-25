 'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
require(path.join(process.cwd(),'test/helpers/require-isolation.cjs'))();
const out=path.join(process.cwd(),'data/learning-descriptor');fs.mkdirSync(out,{recursive:true});
process.env.PROFILE='backtest-all';process.env.WEBSOCKET_AUTH_TOKEN='synthetic';process.env.BACKTEST_RUN_DESCRIPTOR_PATH=path.join(out,'descriptor.json');
const prefix='positionSizing.learningSizing.';
const descriptor={schemaVersion:1,launchProfile:'backtest-all',identity:{broker:'alpaca',assetClass:'stocks',tradingPair:'TSLA',symbols:['TSLA'],candleTimeframe:'15m'},
 data:{candleFile:path.join(out,'synthetic.json')},report:{tag:'learning',outputDir:path.join(out,'reports')},state:{stateFile:path.join(out,'state.json'),dataDir:out,freshStart:true},services:{dashboard:false,notifications:false,sentry:false,webhookOrders:false},feeProfile:'ttp_real',overrides:{}};
const C=require(path.join(process.cwd(),'foundation/ConfigLoader'));
const rows=[];
for(const [key,value] of [['enabled',true],['minimumSamples',5],['minimumSimilarity',.5],['sameDirectionOnly',false],['sameStrategyOnly',true],['tiers.1.minimumSuccessRate',.6],['tiers.1.multiplier',1.5],['tiers.2.minimumSuccessRate',.85],['tiers.2.multiplier',1.9],['tiers.3.minimumSuccessRate',.95],['tiers.3.multiplier',3]]){
 descriptor.overrides={[prefix+key]:value};fs.writeFileSync(process.env.BACKTEST_RUN_DESCRIPTOR_PATH,JSON.stringify(descriptor));C._resetForTest();C.load({role:'bot',loadDotenv:false,silent:true});
 assert.equal(C.get(prefix+key),value);assert.equal(C.getSettingsView().fields[prefix+key].editable,false);rows.push({path:prefix+key,value,source:C.getSource(prefix+key)});
}
for(const [key,value] of [['minimumSamples',101],['minimumSimilarity',1.1],['tiers.3.multiplier',.5],['tiers.3.minimumSuccessRate',.6]]){
 descriptor.overrides={[prefix+key]:value};fs.writeFileSync(process.env.BACKTEST_RUN_DESCRIPTOR_PATH,JSON.stringify(descriptor));C._resetForTest();let error;try{C.load({role:'bot',loadDotenv:false,silent:true})}catch(e){error=e.message;}assert(error&&error.includes('learningSizing'));rows.push({path:prefix+key,value,error});
}
const {UnifiedPatternMemory}=require(path.join(process.cwd(),'core/UnifiedPatternMemory'));
descriptor.overrides={[prefix+'enabled']:true};fs.writeFileSync(process.env.BACKTEST_RUN_DESCRIPTOR_PATH,JSON.stringify(descriptor));C._resetForTest();C.load({role:'bot',loadDotenv:false,silent:true});const memory=new UnifiedPatternMemory();assert.equal(memory.decisionReadsEnabled,false);assert.equal(memory.getConfidence([1,2,3],{}),null);
const scope={symbol:'TSLA',timeframe:'15m',brokerId:'alpaca',accountId:'synthetic',accountIdSource:'fixture',assetClass:'stocks',executionMode:'backtest',featureSchema:'synthetic-nine'};const features=Array(9).fill(.5);for(let i=0;i<10;i++)assert.equal(memory.recordOutcome(features,{...scope,pnl:1,pnlPercent:1,netPnlDollars:1,holdTimeMs:60000,exitReason:'synthetic',strategy:'Synthetic',tradeId:'harvest-'+i,outcomeStatus:'complete',direction:'long',timestamp:Date.now()}),true);assert.equal(memory.getConfidence(features,scope),null);console.log('RESULT '+JSON.stringify({rows,stats:memory.getStats(),harvested:10,harvestOnlyPreserved:true,readsDisabledByBacktestPolicy:true,limits:['Typed admission and policy only, not a full replay; no bank-read exception introduced']}));process.exit(0);
