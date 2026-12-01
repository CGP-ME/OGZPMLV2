'use strict';
const path = require('path'), root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
Object.assign(process.env, {PROFILE:'paper', KRAKEN_API_KEY:'synthetic', KRAKEN_API_SECRET:'c3ludGhldGlj', ALPACA_API_KEY:'synthetic', ALPACA_API_SECRET:'synthetic', WEBSOCKET_AUTH_TOKEN:'synthetic-isolated-token'});
const C = require(path.join(root,'foundation/ConfigLoader')); C.load({loadDotenv:false,silent:true});
const sm = require(path.join(root,'core/StateManager')).getInstance();
const { StrategyOrchestrator: Orchestrator } = require(path.join(root,'core/StrategyOrchestrator'));
const Executor = require(path.join(root,'core/OrderExecutor'));
const Router = require(path.join(root,'core/OrderRouter'));
const Eval = require(path.join(root,'core/EvalRuleEngine'));
const out = (label,value) => console.log('OBSERVATION '+JSON.stringify({label,...value}));
const now = () => Date.UTC(2026,11,1,15,0,0);
const baseHistory = Array.from({length:30},(_,i)=>({o:10,h:10.1,l:9.9,c:10,v:10000,time:now()-1800000+i*60000,timeframe:'1m'}));
const contract = require(path.join(root,'core/ExitContractManager')).getInstance().createExitContract('RSI',{confidence:.75},{timeframe:'1m',volatility:.1});
const decision = {action:'BUY',confidence:75};
const orch = {winnerStrategy:'RSI',sizingMultiplier:1,exitContract:contract,marketCondition:'ranging',confluence:{count:1,strategies:['RSI']}};
function ex({live=false,router=null,gate=null}={}) { return new Executor({backtestMode:false,paperTrading:!live,executionMode:live?'live':'paper',backtestFast:true,candleTimeframe:'1m',orderRouter:router,evalRuleEngine:gate || new Eval({config:C.get('evalRules')}),config:{brokerId:'alpaca',accountId:'alpaca:synthetic',accountIdSource:'synthetic',assetClass:'stocks',executionMode:live?'live':'paper',timeframe:'1m',evalTraceEnabled:false}}); }
function entry(executor,symbol='TEST') { return executor.executeTrade(decision,{},10,{rsi:25,volatility:.1},[],null,orch,symbol,'1m',{priceHistory:baseHistory}); }
async function main() {
  sm.initializeFreshState(10000);
  const orchestrator = new Orchestrator({mtfBaseTimeframe:'1m'});
  // Limit this synthetic cohort to the actual registered ORB closure; its implementation is untouched.
  const orb = orchestrator.registeredStrategies.find(s=>s.name==='OpeningRangeBreakout');
  if (!orb) throw new Error('ORB is not registered in this profile');
  orchestrator.registeredStrategies=[orb]; orchestrator.strategies=[orb]; orchestrator.builtinStrategies=new Set([orb]);
  const start=Date.UTC(2026,11,1,14,30), history=[];
  const bars=Array.from({length:15},()=>({o:10,h:10.05,l:9.95,c:10}));
  bars.push({o:10.05,h:10.15,l:10,c:10.1},{o:10.1,h:10.4,l:10.1,c:10.3},{o:10.35,h:10.5,l:10.25,c:10.45});
  let result;
  for(let i=0;i<bars.length;i++) {
    history.push({...bars[i],v:10000,time:start+i*60000,timeframe:'1m',symbol:'TEST'});
    result=orchestrator.evaluate({atr:.1,volatility:.1,rsi:50},[],null,history,{symbol:'TEST',timeframe:'1m',price:bars[i].c,mtf:{confluence:null,indicators:{},candles:{}}});
  }
  out('orb_winner_contract',{action:result.action,winner:result.winnerStrategy,confidence:result.confidence,hasOrderTypeHint:Object.hasOwn(result,'orderTypeHint'),hasLimitPrice:Object.hasOwn(result,'limitPrice'),candidates:result.allResults,exitContract:result.exitContract});
  if (result.action==='HOLD') throw new Error('Synthetic ORB sequence did not yield a winner');
  const execution=await ex().executeTrade({action:result.action,confidence:result.confidence},{},10.45,{atr:.1,volatility:.1,rsi:50},[],null,result,'TEST','1m',{priceHistory:history});
  out('orb_paper_execution',{execution,trades:Array.from(sm.get('activeTrades').values()).map(t=>({entryPrice:t.entryPrice,size:t.size,orderQuantity:t.orderQuantity,entryStrategy:t.entryStrategy,stopLossPercent:t.exitContract?.stopLossPercent})),requestedLimit:result.allResults.find(r=>r.strategyName==='OpeningRangeBreakout')?.limitPrice});

  sm.initializeFreshState(10000);
  let submissions=0;
  const router=new Router();router.registerBroker({name:'alpaca',type:'stocks',executionEvidenceVersion:1,getBrokerName:()=> 'alpaca',getAccountIdentity:()=>({brokerId:'alpaca',accountId:'alpaca:synthetic'}),supportsFractionalShares:()=>true,getOrderStatus:async()=>({available:false,reason:'synthetic_should_not_be_read_for_rejected_order'}),placeBuyOrder:async()=>{submissions++;return {success:false,definitiveRejection:true,error:'synthetic definitive rejection'};}},['TEST']);
  const volumeGate=new Eval({config:{enabled:true,ttp:{enabled:true,marketTime:{enabled:false},earningsRestriction:{enabled:false},accountLimits:{enabled:false},volumeCap:{enabled:true,timeframe:'1m',percent:.05,maxReferenceAgeMs:180000,fallbackToMostRecentVolume:true}}},now,getCandles:()=>[{time:now()-60000,v:600}]});
  const volumeExecutor=ex({live:true,router,gate:volumeGate});
  const attempts=[];
  for(let i=0;i<3;i++) attempts.push(await entry(volumeExecutor));
  out('rejected_orders_volume_reservation',{attempts,submissions,reservations:Array.from(volumeGate.openingVolumeReservations),active:sm.get('activeTrades').size,pendingBrokerOrders:sm.getBrokerOrders().filter(o=>!o.settled).length});

  sm.initializeFreshState(10000);
  let pauseReceipt=null;
  const pauseGate=new Eval({config:{enabled:true,ttp:{enabled:true,marketTime:{enabled:false},earningsRestriction:{enabled:true,blockEntries:true},accountLimits:{enabled:false},volumeCap:{enabled:false}}},now,getEarningsStatus:async()=>{pauseReceipt=await sm.pauseTrading('synthetic dashboard pause while earnings check pending',{source:'dashboard_manual',recoverable:false});return false;}});
  const pausedEntry=await entry(ex({gate:pauseGate}));
  out('pause_during_gate',{pauseReceipt,pausedEntry,paused:sm.isPaused(),active:sm.get('activeTrades').size,pauseSource:sm.get('pauseSource')});
}
main().then(()=>process.exit(0)).catch(error=>{console.error(error.stack);process.exit(1);});
