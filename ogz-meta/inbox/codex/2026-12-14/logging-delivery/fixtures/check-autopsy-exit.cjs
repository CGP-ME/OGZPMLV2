'use strict';
require(process.cwd()+'/test/helpers/require-isolation.cjs')();
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const {createRequire}=require('module');
function load(name,deps){const filename=path.resolve(name),module={exports:{}};const real=createRequire(filename);vm.runInNewContext(fs.readFileSync(process.argv.includes('--baseline') && name==='core/TradingLoop.js' ? __dirname+'/autopsy-before.js' : filename,'utf8'),{module,exports:module.exports,console,__filename:filename,__dirname:path.dirname(filename),Buffer,process,require:key=>Object.hasOwn(deps,key)?deps[key]:real(key)},{filename});return module.exports;}
const {subscribeTrace}=require(process.cwd()+'/core/TraceSpine');
const root=path.resolve('autopsy-exit-fixture');fs.mkdirSync(root);fs.writeFileSync(root+'/blocked','not a directory');
const config={get:key=>{
if(key==='internals.decisionRecords.autopsyEnabled')return true;
if(key==='internals.decisionRecords.autopsyFallbackDirectory')return root+'/blocked/fallback';
if(key==='observability.strategyDiagnostics')return false;
assert.fail('unexpected config '+key);
},getReceipt:()=>({fixture:true}),getCachedSnapshot:()=>({config:{paths:{backtestOutputDir:root+'/blocked/output'}}})};
const output=load('core/OutputPaths.js',{'../foundation/ConfigLoader':config});
const logger=load('core/DecisionAutopsyLogger.js',{'../foundation/ConfigLoader':config,'./OutputPaths':output});
let trade, consistency=false;
const exit={updateMaxProfit(){},checkExitConditions(){return {shouldExit:true,confidence:100,exitReason:'synthetic_contract_exit',exitFraction:1};}};
const Loop=load('core/TradingLoop.js',{'../foundation/ConfigLoader':config,'./StateManager':{getInstance:()=>({get:key=>key==='activeTrades'?new Map([[trade?.id,trade]]):null,getTradesBySymbol:()=>[trade]})},'./RegimeDetector':{RegimeDetector:class{}},'./FeatureExtractor':{},'./FeatureFlagManager':{getInstance:()=>({})},'./ExitContractManager':{getInstance:()=>exit},'./CandlePatternDetector':class{},'./TradeNarrator':{getNarrator:()=>({})},'./DecisionAutopsyLogger':logger});
const scope={symbol:'SYNTHETIC',timeframe:'1m',brokerId:'synthetic',accountId:'synthetic',assetClass:'stock',executionMode:'paper'};
const frames=[],handoffs=[];const unsubscribe=subscribeTrace(f=>frames.push(f));
const loop=Object.create(Loop.prototype);
loop.ctx={config:{...scope,timeframe:'15m',evalTraceEnabled:false,traceEventMaxBufferedBytes:65536},candleTimeframe:'15m',orderExecutor:{getOccupiedEntrySymbols:()=>new Set(['SYNTHETIC'])},executeTrade:async(...args)=>handoffs.push(args)};
loop._patternScope=(symbol,timeframe)=>({...scope,symbol,timeframe});
loop._getTradeExitContext=()=>({exitTimeframe:'1m',marketData:{symbol:'SYNTHETIC',timestamp:1700000000000},price:101,priceSource:'synthetic',priceEventTimeMs:1700000000000,priceHistory:[],indicators:{},nearestStructure:null});
loop._checkTtpConsistencyProfitCap=()=>({enabled:true,shouldExit:consistency,tradeId:trade.id});
(async()=>{
for(const direction of ['long','short']) for(const isConsistency of [false,true]){
 trade={id:direction+'-'+isConsistency,symbol:'SYNTHETIC',timeframe:'1m',direction,side:direction,entryPrice:100,size:10};consistency=isConsistency;
 const n=handoffs.length;
 if(process.argv.includes('--baseline')) { await assert.rejects(loop._checkExitsOnly('SYNTHETIC'),{code:'DECISION_AUTOPSY_PERSIST_FAILED'});assert.equal(handoffs.length,n);continue;}
 await loop._checkExitsOnly('SYNTHETIC');
 assert.equal(handoffs.length,n+1);assert.equal(handoffs.at(-1)[0].action,direction==='long'?'SELL':'COVER');assert.equal(handoffs.at(-1)[0].tradeId,trade.id);
 const f=frames.findLast(x=>x.event==='DECISION_AUTOPSY_WRITE_FAILED');assert.equal(f.timeframe,'1m');assert.equal(f.fields.protectiveExitNotBlocked,true);assert.equal(f.fields.errorCode,'ENOTDIR');
}
if(process.argv.includes('--baseline')){unsubscribe();console.log(JSON.stringify({status:'reproduced',blockedProtectiveExitCases:4,handoffs:handoffs.length,source:'7fc9d72e:core/TradingLoop.js'}));return;}
assert.throws(()=>loop._writeDecisionAutopsy({traceId:'entry',symbol:'SYNTHETIC',timeframe:'1m',price:101,priceHistory:[],marketData:{},decision:{action:'BUY'}}),{code:'DECISION_AUTOPSY_PERSIST_FAILED'});
const sequence=frames.filter(f=>f.traceId==='entry');assert(sequence.length===3);assert(sequence.every(f=>f.timeframe==='1m'));
// Evaluate the actual main-decision call's timeframe argument for an exit owned
// by another frame; this is source-binding proof, not a full signal generation run.
const source=fs.readFileSync('core/TradingLoop.js','utf8');
const ast=require('acorn').parse(source,{ecmaVersion:'latest'});let timeframeExpression;
function inspect(node){if(!node||typeof node!=='object')return;if(node.type==='CallExpression'&&node.callee?.property?.name==='_writeDecisionAutopsy'){
 const prop=node.arguments[0]?.properties?.find(p=>p.key?.name==='timeframe');if(prop){const text=source.slice(prop.value.start,prop.value.end);if(text.includes('analysisTimeframe'))timeframeExpression=text;}}
 for(const value of Object.values(node))if(Array.isArray(value))value.forEach(inspect);else if(value&&typeof value==='object')inspect(value);}
inspect(ast);assert(timeframeExpression);
assert.equal(vm.runInNewContext(timeframeExpression,{analysisTimeframe:'15m',selectedExitContext:{exitTimeframe:'1m'}}),'1m');
assert.equal(vm.runInNewContext(timeframeExpression,{analysisTimeframe:'15m',selectedExitContext:null}),'15m');
unsubscribe();console.log(JSON.stringify({status:'verified',protectiveExitHandoffs:handoffs.length,normalAndConsistencyLongAndShort:true,mainDecisionFrameBindingVerified:true,actualFilesystemFailure:'ENOTDIR',entryPersistenceRefusalPreserved:true,allFailureFramesKeepOperationTimeframe:true,noBrokerOrRuntimeTouched:true}));
})().catch(error=>{console.error(error);process.exitCode=1});
