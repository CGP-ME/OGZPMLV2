'use strict';
const path = require('path');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
Object.assign(process.env, {
  PROFILE: 'paper', KRAKEN_API_KEY: 'synthetic-kraken-key', KRAKEN_API_SECRET: 'c3ludGhldGlj',
  ALPACA_API_KEY: 'synthetic-alpaca-key', ALPACA_API_SECRET: 'synthetic-alpaca-secret',
  WEBSOCKET_AUTH_TOKEN: 'synthetic-dashboard-token-for-isolated-probe',
});
const Config = require(path.join(root, 'foundation/ConfigLoader'));
const resolved = Config.load({role:'bot', loadDotenv:false, silent:true});
const sm = require(path.join(root, 'core/StateManager')).getInstance();
const Executor = require(path.join(root, 'core/OrderExecutor'));
const Router = require(path.join(root, 'core/OrderRouter'));
const Eval = require(path.join(root, 'core/EvalRuleEngine'));
const Webhook = require(path.join(root, 'core/WebhookOrderAdapter'));
const ecm = require(path.join(root, 'core/ExitContractManager')).getInstance();
const out = (label, value) => console.log('OBSERVATION '+JSON.stringify({label,...value}));
const history = Array.from({length:30},(_,i)=>({o:10,h:10.1,l:9.9,c:10,v:10000,time:1780000000000+i*60000}));
const input = {priceHistory:history};
const contract = ecm.createExitContract('RSI',{confidence:0.75},{timeframe:'1m',volatility:0.1});
function executor({assetClass='stocks', live=false, webhook, router, gate}={}) {
  const brokerId = assetClass==='crypto'?'kraken':'alpaca';
  const config={brokerId,accountId:brokerId+':synthetic',accountIdSource:'synthetic',assetClass,
    executionMode:live?'live':'paper',timeframe:'1m',enableBacktestMode:false,evalTraceEnabled:false};
  return new Executor({config,backtestMode:false,paperTrading:!live,executionMode:config.executionMode,
    backtestFast:true,candleTimeframe:'1m',orderRouter:router,webhookAdapter:webhook,
    evalRuleEngine:new Eval({config:resolved.config.evalRules}),preOrderEntryGate:gate});
}
function decision(action='BUY', confidence=75){return {action,confidence,direction:action==='BUY'?'long':'short'};}
function orch(mult=1){return {winnerStrategy:'RSI',sizingMultiplier:mult,exitContract:contract,marketCondition:'ranging',confluence:{count:1,strategies:['RSI']}};}
function execute(ex,symbol,conf=75,mult=1,action='BUY',price=10){
  return ex.executeTrade(decision(action,conf),{},price,{rsi:25,volatility:0.1},[],null,orch(mult),symbol,'1m',input);
}
function reset(){sm.initializeFreshState(10000,{source:'synthetic-isolated-probe'});}
async function main(){
  out('canonical_config',{fingerprint:resolved.fingerprint,errors:resolved.errors,mode:resolved.config.mode,
    positionSizing:resolved.config.positionSizing,entrySizing:resolved.config.entryLogic.sizing,
    dynamicSizing:resolved.config.features.enableDynamicSizing,confidenceSizing:resolved.config.internals.confidenceSizing,
    sources:Object.fromEntries(['positionSizing.basePositionSize','positionSizing.maxPositionSize','positionSizing.maxTotalExposure'].map(k=>[k,Config.getSource(k)]))});
  for(const confidence of [50,62.5,75,90,100]){
    reset();const plans=[];const ex=executor({gate:plan=>{plans.push(plan);return {allowed:false,reason:'synthetic_capture_boundary'};}});
    const result=await execute(ex,'TEST',confidence,1);
    out('sizing_curve',{confidence,result,plan:plans.map(p=>({baseSizeUsd:p.baseSizeUsd,sizeUsd:p.sizeUsd,quantity:p.orderQuantity,confidenceMultiplier:p.confidenceMultiplier,maxPositionSizeUsd:p.maxPositionSizeUsd,requestedSizeUsd:p.requestedSizeUsd}))});
  }
  reset();let plans=[];const ex=executor({gate:p=>{plans.push(p);return {allowed:false};}});
  await execute(ex,'TEST',100,2.5);
  out('boosted_ceiling',{sizeUsd:plans[0].sizeUsd,requestedSizeUsd:plans[0].requestedSizeUsd,absoluteCapSizeUsd:plans[0].absoluteCapSizeUsd,maxPositionSizeUsd:plans[0].maxPositionSizeUsd});

  reset();const router=new Router();const submitted=[];
  const adapter={name:'alpaca',type:'stocks',executionEvidenceVersion:1,getBrokerName:()=> 'alpaca',
    getAccountIdentity:()=>({brokerId:'alpaca',accountId:'alpaca:synthetic'}),
    supportsFractionalShares:()=>true,
    placeBuyOrder:async(symbol,qty,price,options)=>{submitted.push({symbol,qty,clientOrderId:options.clientOrderId});return {success:true,orderId:'synthetic-'+symbol};},
    getOrderStatus:async()=>({available:false,reason:'synthetic_transport_unavailable'}),
  };
  router.registerBroker(adapter,['AAA','BBB','CCC','DDD','EEE','FFF','GGG']);
  const pending=executor({live:true,router});
  for(const symbol of ['AAA','BBB','CCC','DDD','EEE','FFF','GGG']){
    const result=await execute(pending,symbol,100,2.5);
    out('pending_order',{symbol,result,submitted:submitted.length,active:sm.get('activeTrades').size,
      pending:sm.getBrokerOrders().filter(o=>!o.settled).length,available:sm.getAvailableCapital(10)});
  }
  const duplicate=await execute(pending,'AAA',100,2.5);
  out('same_asset_pending',{duplicate,submitted:submitted.length});

  reset();const webhook=new Webhook({enabled:true,dryRun:false,liveTrading:true,
    webhookUrl:'https://synthetic.invalid/hook',timeout:1000,orderLogCap:10,entryThrottleMs:0});
  webhook._post=async payload=>({status:200,body:JSON.stringify({status:'accepted',synthetic:true})});
  const webhookEx=executor({live:true,webhook});
  const webhookResult=await execute(webhookEx,'TEST');
  out('webhook_ack_without_fill',{result:webhookResult,activeTrades:Array.from(sm.get('activeTrades').values()).map(t=>({orderId:t.orderId,symbol:t.symbol,size:t.size,sizeUsd:t.sizeUsd,orderQuantity:t.orderQuantity,entryPrice:t.entryPrice,direction:t.direction,accountId:t.accountId,brokerId:t.brokerId,executionRoute:t.executionRoute})),equity:sm.getEquity(10),brokerOrders:sm.getBrokerOrders().length});

  const settings=require(path.join(root,'config/settings.json'));
  const production=Config.snapshot({...process.env,PROFILE:'production'},{role:'bot',loadDotenv:false,silent:true});
  out('production_profile',{mode:production.config.mode,evalEnabled:production.config.evalRules.enabled});
  const clock=()=>Date.UTC(2026,11,1,15,0,0);
  const cryptoGate=new Eval({config:production.config.evalRules,now:clock,getCandles:()=>[]});
  const crypto=await cryptoGate.check({symbol:'BTC-USD',brokerId:'kraken',assetClass:'crypto',quantityUnit:'base',orderQuantity:0.01,currentEquity:10000});
  out('production_crypto_gate',{result:crypto});
  const staleEngine=new Eval({config:{enabled:true,ttp:{enabled:true,marketTime:{enabled:false},earningsRestriction:{enabled:false},accountLimits:{enabled:false},volumeCap:production.config.evalRules.ttp.volumeCap}},now:clock,
    getCandles:()=>[{etime:clock()-3600000,volume:100000},{etime:clock()-60000,volume:0}]});
  const stale=await staleEngine.check({symbol:'TEST',brokerId:'alpaca',assetClass:'stocks',quantityUnit:'shares',orderQuantity:100,currentEquity:10000});
  out('volume_fallback_age',{nowMs:clock(),configuredMaxAge:production.config.evalRules.ttp.volumeCap.maxReferenceAgeMs,result:stale});

  reset();sm.set('activeTrades',new Map([['synthetic-position',{orderId:'synthetic-position',symbol:'AAA',direction:'long',entryPrice:10,size:500,sizeUsd:500}]]));
  out('missing_symbol_mark',{equityAtOtherPrice100:sm.getEquity(100),availableAtOtherPrice100:sm.getAvailableCapital(100),equityAtOwnPrice10:sm.getEquity(10),markCount:sm.get('lastPrices').size});
  sm.updateLastPrice('AAA',10,clock()-86400000);
  out('old_symbol_mark',{equity:sm.getEquity(100),markTime:sm.get('lastPriceTimes').get('AAA'),nowMs:clock()});
}
main().then(()=>process.exit(0)).catch(error=>{console.error(error.stack);process.exit(1);});
