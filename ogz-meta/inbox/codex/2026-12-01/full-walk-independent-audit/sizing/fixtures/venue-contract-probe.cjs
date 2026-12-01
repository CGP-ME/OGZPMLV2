'use strict';
const path=require('path'), root=process.cwd();
require(path.join(root,'test/helpers/require-isolation.cjs'))();
Object.assign(process.env,{PROFILE:'paper',KRAKEN_API_KEY:'synthetic',KRAKEN_API_SECRET:'c3ludGhldGlj',ALPACA_API_KEY:'synthetic',ALPACA_API_SECRET:'synthetic',WEBSOCKET_AUTH_TOKEN:'synthetic-isolated-token'});
const C=require(path.join(root,'foundation/ConfigLoader'));C.load({loadDotenv:false,silent:true});
const sm=require(path.join(root,'core/StateManager')).getInstance();
const Executor=require(path.join(root,'core/OrderExecutor'));
const Router=require(path.join(root,'core/OrderRouter'));
const Kraken=require(path.join(root,'brokers/KrakenIBrokerAdapter'));
const Alpaca=require(path.join(root,'brokers/AlpacaAdapter'));
const Webhook=require(path.join(root,'core/WebhookOrderAdapter'));
const Eval=require(path.join(root,'core/EvalRuleEngine'));
const contract=require(path.join(root,'core/ExitContractManager')).getInstance().createExitContract('RSI',{confidence:1},{timeframe:'1m',volatility:0.1});
const out=(label,value)=>console.log('OBSERVATION '+JSON.stringify({label,...value}));
const history=Array.from({length:30},(_,i)=>({o:10000,h:10001,l:9999,c:10000,v:10000,time:1780000000000+i*60000}));
function ex(router,assetClass='crypto',webhook=null){return new Executor({backtestMode:false,paperTrading:false,executionMode:'live',backtestFast:true,candleTimeframe:'1m',orderRouter:router,webhookAdapter:webhook,
  config:{brokerId:assetClass==='crypto'?'kraken':'alpaca',accountId:(assetClass==='crypto'?'kraken':'alpaca')+':synthetic',accountIdSource:'synthetic',assetClass,executionMode:'live',timeframe:'1m',evalTraceEnabled:false},
  evalRuleEngine:new Eval({config:C.get('evalRules')})});}
async function entry(executor,symbol='BTC-USD',action='BUY',conf=100,mult=2.5,price=10000){return executor.executeTrade({action,confidence:conf},{},price,{rsi:25,volatility:.1},[],null,{winnerStrategy:'RSI',sizingMultiplier:mult,exitContract:contract,marketCondition:'ranging',confluence:{count:4,strategies:['RSI']}},symbol,'1m',{priceHistory:history});}
async function main(){
 const adapter=new Kraken({apiKey:'synthetic',apiSecret:'c3ludGhldGlj',symbols:['BTC-USD']});
 adapter.accountId='kraken:synthetic';adapter.accountIdSource='synthetic';
 const pair=adapter.kraken.convertToKrakenSymbol('BTC-USD');
 adapter.kraken.assetPairs.set(pair,{lot_decimals:8,ordermin:'0.0001',costmin:'0.5',leverage_sell:[2,3],pair_decimals:1});
 const router=new Router();router.registerBroker(adapter,['BTC-USD']);
 const calls=[];let request=null, fillPrice=10000, brokerFee=1.25, rejectSell=true;
 adapter.kraken.makePrivateRequest=async(endpoint,body)=>{
  calls.push({endpoint,body});
  if(endpoint.endsWith('/AddOrder')){request=body;return rejectSell && body.type==='sell'?{error:['EOrder:Insufficient funds']}:{error:[],result:{txid:['SYNTHETIC-ORDER']}};}
  if(endpoint.endsWith('/QueryOrders')){return {error:[],result:{'SYNTHETIC-ORDER':{cl_ord_id:request.cl_ord_id,status:'closed',vol:request.volume,vol_exec:request.volume,cost:String(Number(request.volume)*fillPrice),price:String(fillPrice),fee:String(brokerFee),closetm:1796089400,descr:{pair:'XBT/USD',type:request.type}}}};}
  throw new Error('Unexpected synthetic transport request '+endpoint);
 };
 sm.initializeFreshState(10000);let executor=ex(router);
 const short=await entry(executor,'BTC-USD','SELL_SHORT');out('kraken_short_from_flat',{result:short,request,active:sm.get('activeTrades').size});
 sm.initializeFreshState(10000);executor=ex(router);rejectSell=false;
 const long=await entry(executor);const order=sm.getBrokerOrders()[0];
 out('kraken_fee',{result:long,request,brokerFee:order?.evidence?.brokerFee,appliedFee:order?.appliedFee,feeBasis:order?.receipts?.[0]?.trade?.brokerEntryExecution?.feeBasis,
  equity:sm.getEquity(10000),realized:sm.get('realizedPnL'),trades:Array.from(sm.get('activeTrades').values()).map(t=>({sizeUsd:t.sizeUsd,entryFee:t.entryFee,entryOrderQuantity:t.entryOrderQuantity,entryPrice:t.entryPrice,brokerEntryExecution:t.brokerEntryExecution}))});
 sm.initializeFreshState(10000);executor=ex(router);fillPrice=20000;
 const gap=await entry(executor);out('market_fill_exceeds_caps',{result:gap,plannedNotional:Number(request.volume)*10000,filledNotional:Number(request.volume)*fillPrice,absoluteCapAtPlan:750,maxPositionAtPlan:500,
  active:Array.from(sm.get('activeTrades').values()).map(t=>({sizeUsd:t.sizeUsd,entryPrice:t.entryPrice})),halted:sm.isSymbolHalted('BTC-USD'),transportCalls:calls.length});
 out('kraken_precision_minimum',{rounded:adapter.kraken.validateOrder({symbol:'BTC-USD',side:'buy',type:'market',quantity:0.000123456789}),underMinimum:adapter.kraken.validateOrder({symbol:'BTC-USD',side:'buy',type:'market',quantity:0.00001}),underCostMinimum:adapter.kraken.validateOrder({symbol:'BTC-USD',side:'buy',type:'limit',quantity:0.0001,price:1})});

 const alpaca=new Alpaca({apiKey:'synthetic',apiSecret:'synthetic',mode:'paper'});const axios=require('axios');let alpacaPayload;
 axios.post=async(url,payload)=>{alpacaPayload=payload;return {data:{id:'SYNTHETIC-ALPACA',client_order_id:payload.client_order_id,symbol:payload.symbol,side:payload.side,qty:payload.qty,filled_qty:'0',filled_avg_price:null,status:'accepted'}};};
 const alpacaAck=await alpaca.placeBuyOrder('TEST',2,null,{clientOrderId:'synthetic-client'});
 out('alpaca_market_payload',{payload:alpacaPayload,ack:alpacaAck});

 sm.initializeFreshState(10000);const webhook=new Webhook({enabled:true,dryRun:false,liveTrading:true,webhookUrl:'https://synthetic.invalid/hook',entryThrottleMs:30000,orderLogCap:10,timeout:1000});
 let attempts=0;webhook._post=async()=>{attempts++;throw new Error('synthetic response lost after possible remote acceptance');};
 const webex=ex(null,'stocks',webhook);const realNow=Date.now;let syntheticNow=realNow();Date.now=()=>syntheticNow;
 try{const first=await entry(webex,'TEST','BUY',75,1,10);syntheticNow+=31000;const second=await entry(webex,'TEST','BUY',75,1,10);out('webhook_ambiguous_retry',{first,second,attempts,active:sm.get('activeTrades').size,durableOrders:sm.getBrokerOrders().length,pendingEntries:webex.pendingEntries.size});}finally{Date.now=realNow;}
}
main().then(()=>process.exit(0)).catch(error=>{console.error(error.stack);process.exit(1);});
