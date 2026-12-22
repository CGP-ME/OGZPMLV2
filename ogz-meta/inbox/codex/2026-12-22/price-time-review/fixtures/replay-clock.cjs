 'use strict';
const pin=require('./restore-source.cjs'), fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=process.cwd(),print=(...args)=>process.stdout.write(args.join(' ')+'\n');
const now=Date.parse('2026-12-22T15:05:00Z');Date.now=()=>now;
const file='/tmp/TSLA_1m_review.json';
const descriptor={schemaVersion:1,launchProfile:'backtest-all',identity:{broker:'alpaca',assetClass:'stocks',tradingPair:'TSLA',symbols:['TSLA'],candleTimeframe:'1m'},
 data:{candleFile:file},report:{tag:'independent-price-time',outputDir:'/tmp/reports'},
 state:{stateFile:'/tmp/replay-state.json',dataDir:'/tmp/replay-data',freshStart:true},
 services:{dashboard:false,notifications:false,sentry:false,webhookOrders:false},feeProfile:'ttp_real'};
fs.writeFileSync('/tmp/review-descriptor.json',JSON.stringify(descriptor));
process.env.BACKTEST_RUN_DESCRIPTOR_PATH='/tmp/review-descriptor.json';
for(const name of ['WEBSOCKET_AUTH_TOKEN','ALPACA_API_KEY','ALPACA_API_SECRET','KRAKEN_API_KEY','KRAKEN_API_SECRET']) process.env[name]='independent-price-time-synthetic-not-a-credential';
require(path.join(root,'foundation/ConfigLoader')).load({loadDotenv:false,silent:true,role:'bot'});
const Bot=require(path.join(root,'run-empire-v2'));const bot=new Bot();
Object.defineProperty(bot,'trai',{value:null});
// Capture only process termination so both windows can produce inspection receipts.
const shutdownRequests=[]; bot.shutdown=async code=>{shutdownRequests.push(code);return {exitCode:code};};
function reportsAt(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?reportsAt(path.join(dir,e.name)):e.name.startsWith('report-')&&e.name.endsWith('.json')?[JSON.parse(fs.readFileSync(path.join(dir,e.name)))]:[]);}
const state=bot.stateManager;const records=[];
const {subscribeTrace}=require(path.join(root,'core/TraceSpine'));const traces=[];subscribeTrace(e=>traces.push(e));
const emit=(name,data)=>{const r={name,variant:pin.variant,...data};records.push(r);print('CASE '+JSON.stringify(r));};
const batches=[];const realUpdate=state.updateLastPrice.bind(state);
state.updateLastPrice=(...args)=>{const accepted=realUpdate(...args);batches.push({args,accepted,observation:state.getLastPriceObservation(args[0])});return accepted;};
async function main(){
 for(const [name,time] of [['future-replay',Date.parse('2027-01-04T15:00:00Z')],['reset-past-replay',Date.parse('2026-12-21T15:00:00Z')]]){
  state.initializeFreshState(20000);const resetObservation=state.getLastPriceObservation('TSLA');
  // Real source contexts are reset by their canonical store between independent replay windows.
  bot._candleStore=new (require(path.join(root,'core/CandleStore')).CandleStore)({maxCandles:1000,historyRequirements:tf=>bot.strategyOrchestrator.getHistoryRequirements(tf)});
  bot.symbolContexts.clear();bot.symbolTimeframeContexts.clear();bot._registerRoutableSymbolContexts(['TSLA'],{timeframe:'1m',brokerId:'alpaca',sessionRouterMode:'static',staticSession:'stocks'});
  fs.writeFileSync(file,JSON.stringify(Array.from({length:3},(_,i)=>({symbol:'TSLA',timeframe:'1m',t:time+i*60000,etime:time+(i+1)*60000,o:100+i,h:102+i,l:99+i,c:101+i,v:1000}))));
  const from=batches.length;const outcome=await bot.loadHistoricalDataAndBacktest();
  assert.equal(outcome.success,true,JSON.stringify(outcome));
  assert.equal(batches.length-from,3,'all three production replay batches must reach StateManager');
  emit(name,{outcome,shutdownRequests:[...shutdownRequests],resetObservation,batches:batches.slice(from),mark:state.getLastPriceObservation('TSLA'),
   replayBatches:traces.filter(t=>t.event==='REPLAY_BATCH_READY').slice(-3),reports:reportsAt('/tmp/reports')});
 }
 print('RESULT_JSON '+JSON.stringify({variant:pin.variant,records}));
}
main().then(()=>process.exit(0),e=>{print(e.stack);process.exit(1)});
