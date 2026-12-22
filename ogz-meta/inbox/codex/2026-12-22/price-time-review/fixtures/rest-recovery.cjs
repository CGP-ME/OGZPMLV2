 'use strict';
const pin=require('./restore-source.cjs');
const path=require('path'), assert=require('assert/strict');
const root=process.cwd();
process.env.PROFILE='paper';
for(const name of ['WEBSOCKET_AUTH_TOKEN','ALPACA_API_KEY','ALPACA_API_SECRET','KRAKEN_API_KEY','KRAKEN_API_SECRET']) process.env[name]='independent-price-time-synthetic-not-a-credential';
process.env.BROKER_ACCOUNT_ID='independent-price-time-account';
const realNow=Date.now; let now=Date.parse('2026-12-22T15:05:01Z'); Date.now=()=>now;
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
router.failedSafeMode=false; router._attachActiveOhlcCallback('stocks',broker,{epoch:7,transitionId:'review-epoch-7'});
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
 state.initializeFreshState(20000);
 let from=traces.length;const initial=await bot.hydrateActiveTimeframeFromRest([symbol]);
 emit('rest-boot-completed-vs-forming',{result:initial,mark:state.getLastPriceObservation(symbol),influence:traces.slice(from).filter(t=>t.event==='LAST_PRICE_INFLUENCE')});
 state.initializeFreshState(20000);onlyForming=true;from=traces.length;
 const forming=await bot.hydrateActiveTimeframeFromRest([symbol]);
 emit('rest-boot-forming-only',{result:forming,mark:state.getLastPriceObservation(symbol),influence:traces.slice(from).filter(t=>t.event==='LAST_PRICE_INFLUENCE')});
 state.initializeFreshState(20000);onlyForming=false;delayMs=120000;from=traces.length;
 const backfill=await bot._attemptLivenessBackfill(symbol,'1m');
 emit('rest-delayed-response',{result:backfill,mark:state.getLastPriceObservation(symbol),influence:traces.slice(from).filter(t=>t.event==='LAST_PRICE_INFLUENCE')});delayMs=0;
 state.initializeFreshState(20000); const opened=await open('long'); assert.equal(opened.success,true,JSON.stringify(opened));
 from=traces.length;broker.emit('ohlc',event(now+600000,500));await drain();
 emit('native-invalid-without-current-mark',{mark:state.getLastPriceObservation(symbol),trades:state.getTradesBySymbol(symbol),halt:state._symbolHaltRecord(symbol),
  trace:traces.slice(from).filter(t=>t.event==='NATIVE_FEED_SYMBOL_HALT')});
 const pending=await bot.hydrateActiveTimeframeFromRest([symbol]);
 emit('recovery-rest-before-native',{result:pending,mark:state.getLastPriceObservation(symbol),halt:state._symbolHaltRecord(symbol),trades:state.getTradesBySymbol(symbol)});
 nativeAllFrames();await drain();
 const recovery=await bot.hydrateActiveTimeframeFromRest([symbol]);
 emit('recovery-after-native',{result:recovery,mark:state.getLastPriceObservation(symbol),halt:state._symbolHaltRecord(symbol),trades:state.getTradesBySymbol(symbol),closed:state.get('closedTrades')});
 console.log('RESULT_JSON '+JSON.stringify({variant:pin.variant,records}));
}
main().then(()=>{Date.now=realNow;process.exit(0)},e=>{console.error(e.stack);process.exit(1)});
