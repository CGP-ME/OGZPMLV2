 'use strict';
const pin=require('./restore-source.cjs');
const path=require('path'), assert=require('assert/strict');
const root=process.cwd();
process.env.PROFILE='paper';
for(const name of ['WEBSOCKET_AUTH_TOKEN','ALPACA_API_KEY','ALPACA_API_SECRET','KRAKEN_API_KEY','KRAKEN_API_SECRET']) process.env[name]='independent-price-time-synthetic-not-a-credential';
process.env.BROKER_ACCOUNT_ID='independent-price-time-account';
const realNow=Date.now; let now=Date.parse('2026-12-22T15:05:01Z'); Date.now=()=>now;
const NativeDate=Date;global.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}};
const ConfigLoader=require(path.join(root,'foundation/ConfigLoader'));
ConfigLoader.load({loadDotenv:false,silent:true,role:'bot'});
const Bot=require(path.join(root,'run-empire-v2'));
// External dashboard transport is outside this diagnostic; all price/lifecycle methods remain real.
Bot.prototype.initializeDashboardWebSocket=function(){};
const bot=new Bot();
Object.defineProperty(bot,'trai',{value:null}); // Optional learning/provider owner excluded from this price diagnostic.
const state=bot.stateManager, router=bot.sessionRouter, broker=router.alpacaAdapter;
assert.ok(broker,'paper profile provides native stock adapter');
router.activeSession='stocks'; router.activeBroker=broker; router.transitionInProgress=false;
router.failedSafeMode=false; router.startupReady=true; /* Activated runtime state; startup networking is not under review. */ router._attachActiveOhlcCallback('stocks',broker,{epoch:7,transitionId:'review-epoch-7'});
bot.orderRouter.registerBroker(broker,router.stockSymbols);
bot.livenessWatchdogStartedAt=now-10000;
const symbol=bot.tradingPair, tf=bot.candleTimeframe, interval=bot.candleAggregator.getIntervalMs(tf);
const {subscribeTrace}=require(path.join(root,'core/TraceSpine')); const traces=[];subscribeTrace(t=>traces.push(t));
const records=[]; const emit=(name,data)=>{const r={name,variant:pin.variant,...data}; records.push(r); console.log('CASE '+JSON.stringify(r));};
const originalCycle=bot.runTradingCycle.bind(bot); let cycleCount=0;
bot.runTradingCycle=(...args)=>{cycleCount++;return originalCycle(...args);};
const scope=()=>bot.getCandleScopeEnvelope({timeframe:tf});
const contract=require(path.join(root,'core/ExitContractManager')).getInstance().createExitContract('TimeSeriesMomentum',{confidence:0.8},{volatility:1,timeframe:tf});
let seq=0;
async function open(direction){const quantity=1;return state.openPosition(100,100,{...scope(),symbol,orderId:'native-review-'+(++seq),direction,
 action:direction==='long'?'BUY':'SELL_SHORT',entryStrategy:'TimeSeriesMomentum',exitContract:contract,entryOrderQuantity:quantity,remainingOrderQuantity:quantity,
 entryOrderQuantityUnit:'shares',remainingOrderQuantityUnit:'shares',quantityUnit:'shares',entryTime:now,timestamp:now});}
function event(priceTimestamp,price=101,overrides={}){const start=Math.floor(now/interval)*interval;
 return {symbol,timeframe:tf,candleClosed:false,priceTimestamp,sourceEventTime:now,sourceEventKind:'review_native_observation',
 data:{symbol,t:start,etime:start+interval,o:100,h:Math.max(102,price),l:99,c:price,v:1000},...overrides};}
async function drain(){const outcomes=await bot._settleRuntimeOperations();assert.equal(outcomes.success,true,JSON.stringify(outcomes));return outcomes;}
function history(timeframe,onlyForming=false){const i=bot.candleAggregator.getIntervalMs(timeframe),start=Math.floor(now/i)*i;
 return (onlyForming?[0]:[-2,-1,0]).map((offset,index)=>({symbol,timeframe,t:start+offset*i,etime:start+(offset+1)*i,
 o:100,h:offset===0?1000:103,l:99,c:offset===0?999:101+index,v:1000}));}
let onlyForming=false,delayMs=0;
broker.getCandles=async(s,timeframe)=>{const rows=history(timeframe,onlyForming);now+=delayMs;return rows;};
broker.getPositions=async()=>[];broker.getOpenOrders=async()=>[];broker.getBalance=async()=>({USD:20000});
broker.getAccountIdentity=()=>({brokerId:'alpaca',accountId:bot.config.accountId,accountIdSource:'broker'});
function nativeAllFrames(){for(const timeframe of bot.observationTimeframes){const i=bot.candleAggregator.getIntervalMs(timeframe),start=Math.floor(now/i)*i;
 broker.emit('ohlc',{...event(now,103),timeframe,data:{symbol,t:start,etime:start+i,o:100,h:104,l:99,c:103,v:1000}});}}
async function main(){
 let tick;const realSetInterval=global.setInterval;global.setInterval=(callback)=>{tick=callback;return {unref(){}};};
 bot.startLivenessWatchdog();global.setInterval=realSetInterval;
 state.initializeFreshState(20000);assert.equal(typeof router.activeOhlcCallback,'function');nativeAllFrames();await drain();
 assert.equal(state.getLastPrice(symbol),103);
 assert.equal(bot.observationTimeframes.every(t=>bot.getSymbolTimeframeContext(symbol,t).lastNativeData),true);
 const before=Object.fromEntries(bot.observationTimeframes.map(timeframe=>[timeframe,structuredClone(bot.getSymbolTimeframeContext(symbol,timeframe).lastNativeData)]));
 now+=1000;broker.emit('ohlc',event(now+600000,500));await drain();
 emit('warm-native-fault',{halt:state._symbolHaltRecord(symbol),mark:state.getLastPriceObservation(symbol),silentFrames:bot._getSilentNativeFrames(symbol,true),before});
 
 tick();await drain();
 const after=Object.fromEntries(bot.observationTimeframes.map(timeframe=>[timeframe,structuredClone(bot.getSymbolTimeframeContext(symbol,timeframe).lastNativeData)]));
 emit('watchdog-without-new-native',{halt:state._symbolHaltRecord(symbol),mark:state.getLastPriceObservation(symbol),before,after,
  events:traces.filter(t=>/NATIVE_FEED_RECOVERY|NATIVE_FEED_SYMBOL|LAST_PRICE_INFLUENCE/.test(t.event))});
 const p=state.getLastPrice(symbol);const rows=Array.from({length:40},(_,i)=>({...scope(),symbol,t:now-(40-i)*interval,etime:now-(39-i)*interval,o:p,h:p+1,l:p-1,c:p,v:1000}));
 const winner={winnerStrategy:'TimeSeriesMomentum',direction:'buy',confidence:80,sizingMultiplier:1,marketCondition:'ranging',exitContract:contract};
 const entry=await bot.orderExecutor.executeTrade({action:'BUY',confidence:80},{totalConfidence:80},p,{atr:0.1,volatility:1},[],null,winner,symbol,tf,
  {priceHistory:rows,marketData:rows.at(-1),executionEventTimeMs:now,executionPriceEvidence:state.getLastPriceObservation(symbol)});
 emit('entry-after-premature-recovery',{entry,halt:state._symbolHaltRecord(symbol),trades:state.getTradesBySymbol(symbol)});
 const from=traces.length;broker.emit('ohlc',event(now+600000,500));await drain();
 emit('repeated-invalid-native',{halt:state._symbolHaltRecord(symbol),trades:state.getTradesBySymbol(symbol),closed:state.get('closedTrades'),
  events:traces.slice(from).filter(t=>t.event==='NATIVE_FEED_SYMBOL_HALT')});
 console.log('RESULT_JSON '+JSON.stringify({variant:pin.variant,records}));
}
main().then(()=>{Date.now=realNow;process.exit(0)},e=>{console.error(e.stack);process.exit(1)});
