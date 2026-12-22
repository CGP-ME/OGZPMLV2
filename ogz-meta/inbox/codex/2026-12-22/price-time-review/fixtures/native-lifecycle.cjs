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
async function main(){
 emit('setup',{symbol,tf,observationFrames:bot.observationTimeframes,scope:scope(),source:pin.variant});
 for(const direction of ['long','short']){
  state.initializeFreshState(20000); const opened=await open(direction); assert.equal(opened.success,true,JSON.stringify(opened)); state.updateLastPrice(symbol,100,now,now);
  const before=traces.length;const candlesBefore=bot.getSymbolTimeframeContext(symbol,tf).priceHistory.length;
  broker.emit('ohlc',event(now+600000,500)); await drain();
  emit('invalid-native-'+direction,{mark:state.getLastPriceObservation(symbol),halt:state._symbolHaltRecord(symbol),
   trades:state.getTradesBySymbol(symbol),closed:state.get('closedTrades'),cycles:cycleCount,
   candlesBefore,candlesAfter:bot.getSymbolTimeframeContext(symbol,tf).priceHistory.length,
   traces:traces.slice(before).filter(t=>/LAST_PRICE|NATIVE_|SESSION_SOURCE_EXIT|ORDER_RESULT|TRADE_CLOSED/.test(t.event))});
 }
 state.initializeFreshState(20000); state.updateLastPrice(symbol,100,now,now);
 const before=traces.length; broker.emit('ohlc',event(null,500)); await drain();
 emit('missing-native-time',{mark:state.getLastPriceObservation(symbol),halt:state._symbolHaltRecord(symbol),traces:traces.slice(before)});
 state.initializeFreshState(20000);now+=1000;
 broker.emit('ohlc',event(now,101));await drain();
 emit('ordinary-forming-native',{mark:state.getLastPriceObservation(symbol),halt:state._symbolHaltRecord(symbol),
  candle:bot.getSymbolTimeframeContext(symbol,tf).priceHistory.at(-1),native:bot.getSymbolTimeframeContext(symbol,tf).lastNativeData});
 state.initializeFreshState(20000);state.updateLastPrice(symbol,100,now,now);
 const beforeEpoch=traces.length;broker.emit('ohlc',event(now+600000,500));router.activeCallbackEpoch=8;await drain();
 emit('superseded-invalid-native',{mark:state.getLastPriceObservation(symbol),halt:state._symbolHaltRecord(symbol),traces:traces.slice(beforeEpoch)});
 router.activeCallbackEpoch=7;
 console.log('RESULT_JSON '+JSON.stringify({variant:pin.variant,records}));
}
main().then(()=>{Date.now=realNow;process.exit(0)},e=>{console.error(e.stack);process.exit(1)});
