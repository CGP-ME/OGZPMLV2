'use strict';
const pin = require('./restore-source.cjs');
const path = require('path');
const assert = require('assert/strict');
const root = process.cwd();
process.env.PROFILE = 'paper';
for (const key of ['WEBSOCKET_AUTH_TOKEN', 'ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET']) {
  process.env[key] = 'liquidity-review-synthetic-not-a-credential';
}
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
const loaded = ConfigLoader.load({ loadDotenv: false, silent: true });
const { StrategyOrchestrator } = require(path.join(root, 'core/StrategyOrchestrator'));
const TradingLoop = require(path.join(root, 'core/TradingLoop'));
const OrderExecutor = require(path.join(root, 'core/OrderExecutor'));
const OrderRouter = require(path.join(root, 'core/OrderRouter'));
const AlpacaAdapter = require(path.join(root, 'brokers/AlpacaAdapter'));
const { TradeJournalBridge, TradeJournal } = require(path.join(root, 'core/TradeJournalBridge'));
const fs = require('fs');
const StopLossChecker = require(path.join(root,'core/exit/StopLossChecker'));
const stopChecker = new StopLossChecker();
const state = require(path.join(root, 'core/StateManager')).getInstance();
const { subscribeTrace } = require(path.join(root, 'core/TraceSpine'));
const records = [];
const traces = [];
subscribeTrace(event => traces.push(event));
const realNow = Date.now;
let now = Date.parse('2026-12-18T14:00:00Z');
Date.now = () => now;
const emit = (name, data) => {
  const record = { name, ...data }; records.push(record);
  console.log('CASE ' + JSON.stringify(record));
};
const minute = 60000;
const day = 86400000;
const openTime = Date.parse('2026-12-18T14:30:00Z');
const candle = (time, open, high, low, close, timeframe = '1m') => ({
  t: time, etime: time + (timeframe === '1d' ? day : minute), o: open, h: high, l: low, c: close, v: 10000,
  symbol: 'TSLA', brokerId: 'alpaca', accountId: 'review-account', accountIdSource: 'broker',
  assetClass: 'stocks', executionMode: 'paper', timeframe, historyComplete: true,
});
function scenario(pattern, direction) {
  const before = Array.from({ length: 80 }, (_, i) => candle(openTime - (80 - i) * minute, 99.5, 99.8, 99.2, 99.5));
  const opening = Array.from({ length: 15 }, (_, i) => candle(openTime + i * minute, 99.5, 100.1, 98.9, 99.6));
  const exit = candle(openTime + 15 * minute, 98.7, 98.75, 98.2, 98.4);
  const signal = pattern === 'engulfing'
    ? candle(openTime + 16 * minute, 98.35, 98.85, 98.3, 98.8)
    : candle(openTime + 16 * minute, 98.6, 98.72, 98.0, 98.7);
  let rows = [...before, ...opening, exit, signal];
  if (direction === 'short') rows = rows.map(row => ({ ...row,
    o: 199 - row.o, h: 199 - row.l, l: 199 - row.h, c: 199 - row.c }));
  const daily = Array.from({ length: 60 }, (_, i) => candle(openTime - (61 - i) * day, 99.5, 100, 99, 99.5, '1d'));
  const next = direction === 'long'
    ? candle(signal.etime, 99.3, 99.5, 99.0, 99.2)
    : candle(signal.etime, 99.7, 100, 99.5, 99.8);
  return { rows, daily, next };
}
function makeOrchestrator() {
  const instance = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
  const strategy = instance.registeredStrategies.find(item => item.name === 'LiquiditySweep');
  assert(strategy, 'real LiquiditySweep registration missing');
  // Isolate one genuine registered strategy; no production implementation or
  // configured value is replaced. Competing-strategy selection is a named gap.
  instance.registeredStrategies = [strategy];
  instance.strategies = [strategy];
  instance.builtinStrategies = new Set([strategy]);
  return instance;
}
function evaluate(orch, rows, daily) {
  const latest = rows.at(-1); now = latest.etime;
  return orch.evaluate({ atr: 1, volatility: 1, rsi: 50, adx: 25 }, [], null, rows, {
    symbol: 'TSLA', timeframe: '1m', price: latest.c,
    mtf: { symbol: 'TSLA', timeframe: '1m', candleEndTime: latest.etime,
      indicators: {}, candles: { '1d': daily }, confluence: null },
  });
}
function resetState() {
  state.initializeFreshState(20000, { source: 'independent_liquidity_review' });
  state.state.brokerOrders = {};
  state.state.lastPrices = new Map(); state.state.lastPriceTimes = new Map();
}
function select(pattern, direction, geometry = 'ordinary') {
  const data = scenario(pattern, direction);
  if (geometry === 'wide') {
    const low = candle(openTime + 15 * minute, 98.0, 98.05, 97.0, 97.4);
    const engulf = candle(openTime + 16 * minute, 97.35, 98.85, 97.3, 98.8);
    const mirror = row => ({ ...row, o: 199-row.o, h:199-row.l, l:199-row.h, c:199-row.c });
    data.rows.splice(-2, 2, ...(direction === 'long' ? [low, engulf] : [low, engulf].map(mirror)));
  }
  if (geometry === 'subcent') {
    const previous = data.rows.at(-2);
    if (direction === 'long') previous.h = 98.755;
    else previous.l = 100.245;
  }
  const orch = makeOrchestrator(); let winner;
  for (let i=19; i<data.rows.length; i++) winner=evaluate(orch,data.rows.slice(0,i+1),data.daily);
  assert.equal(winner.winnerStrategy,'LiquiditySweep');
  const produced=winner.allResults.find(x=>x.strategyName==='LiquiditySweep').signalData;
  return {data,orch,winner,produced};
}
let driverSequence=0;
function driver(rows, mode='paper') {
  const plans=[]; const journalCalls=[]; const wire=[];
  const adapter=new AlpacaAdapter({apiKey:'synthetic',apiSecret:'synthetic',mode:mode==='live'?'live':'paper',accountId:'review-account'});
  const router=new OrderRouter(); router.registerBroker(adapter,['TSLA']);
  const bridge=new TradeJournalBridge({readState:()=>state.getState(),readRuntimeScope:()=>rows.at(-1),
    readReplayHistory:()=>({ok:true,priceHistory:rows}),readDashboardSocket:()=>null,
    emitTrace:(event,fields)=>traces.push({event,...fields})},
    {...loaded.config.internals.journal,journalRoot:path.join(root,'review-fixture-output','journal-'+(++driverSequence)),startingBalance:20000});
  const originalRecord=bridge.recordEntry.bind(bridge);
  bridge.recordEntry=trade=>{const result=originalRecord(trade);journalCalls.push({orderId:trade.orderId,result});return result;};
  let brokerStatus='open';
  const place=async(symbol,amount,price,options)=>{
    wire.push({symbol,amount,price,options:{...options,signal:undefined}});
    return {success:true,orderId:'BROKER_'+options.clientOrderId};
  };
  adapter.placeBuyOrder=place; adapter.placeSellOrder=place;
  adapter.getOrderStatus=async(id,{clientOrderId})=>{
    const order=state.getBrokerOrders().find(x=>x.clientOrderId===clientOrderId);
    const quantity=brokerStatus==='filled'?order.requestedQuantity:brokerStatus==='partial'?1:0;
    const price=order.context.entryPlan.limitPrice ?? order.context.price;
    return {available:true,orderId:id,clientOrderId,symbol:order.symbol,side:order.side,
      orderQuantity:order.requestedQuantity,filledAmount:quantity,filledNotional:quantity*price,
      status:brokerStatus==='partial'?'partially_filled':brokerStatus,terminal:brokerStatus==='filled',
      eventTimeMs:now,observedAtMs:now,evidenceSource:'independent_synthetic_broker_receipt'};
  };
  const ex=new OrderExecutor({config:{...loaded.config,brokerId:'alpaca',accountId:'review-account',accountIdSource:'broker',
      assetClass:'stocks',executionMode:mode,timeframe:'1m',enableBacktestMode:mode==='backtest'},
    executionMode:mode,backtestMode:mode==='backtest',paperTrading:mode==='paper',backtestFast:true,
    orderRouter:router,runner:{journalBridge:bridge},performanceAnalyzer:{processTrade:()=>{}},logTrade:()=>{}});
  const original=ex._buildEntryPlan.bind(ex);
  ex._buildEntryPlan=args=>{const plan=original(args);plans.push(structuredClone(plan));return plan;};
  return {ex,plans,bridge,journalCalls,router,adapter,wire,setBrokerStatus:value=>{brokerStatus=value;}};
}
async function submit(d,winner,rows,price=rows.at(-1).c) {
  const latest=rows.at(-1);now=latest.etime;
  const loop=new TradingLoop({config:loaded.config,regimeDetection:ConfigLoader.get('regimeDetection')});
  const decision=loop._checkRiskAndBuildDecision(winner.direction,winner,ConfigLoader.get('confidence.minStrategyConfidence'),winner.confidence/100);
  state.updateLastPrice('TSLA',price,now);
  return d.ex.executeTrade(decision,{totalConfidence:winner.confidence},price,{atr:1,volatility:1},[],null,winner,'TSLA','1m',
    {priceHistory:rows,marketData:latest,executionEventTimeMs:now,executionPriceEvidence:state.getLastPriceObservation('TSLA')});
}
const tradeSummary=trade=>({orderId:trade.orderId,direction:trade.direction,entryPrice:trade.entryPrice,entryTime:trade.entryTime,
  entryOrderQuantity:trade.entryOrderQuantity,remainingOrderQuantity:trade.remainingOrderQuantity,
  initialStop:trade.initialStop,exitContract:{stopLossPercent:trade.exitContract.stopLossPercent,takeProfitPercent:trade.exitContract.takeProfitPercent},
  entryInstructions:trade.entryInstructions,brokerExecution:trade.brokerExecution});
function custody(d,trade,name) {
  const bundle=[...d.bridge._journalBundles.values()].find(x=>x.journal.openTrades.has(trade.orderId));
  assert(bundle,'real journal bundle did not record entry');
  const entry=bundle.journal.openTrades.get(trade.orderId);
  const payload=d.ex._dashboardTradePayload({symbol:trade.symbol,orderId:trade.orderId},trade);
  const expected=d.plans[0].entryInstructions;
  assert.deepEqual(trade.entryInstructions,expected);
  assert.deepEqual(entry.entryInstructions,expected);
  assert.deepEqual(payload.entryInstructions,expected);
  const reloaded=new TradeJournal({...bundle.journal.config,dataDir:bundle.journal.paths.dir,scope:bundle.scope});
  assert.deepEqual(reloaded.openTrades.get(trade.orderId).entryInstructions,expected);
  const pendingReplay=bundle.replay.pendingEntries.get(trade.orderId);
  emit(name,{trade:tradeSummary(trade),journalEntry:entry,payloadInstructions:payload.entryInstructions,
    reloadedInstructions:reloaded.openTrades.get(trade.orderId).entryInstructions,
    replayInstructions:pendingReplay?.entry?.entryInstructions??null,journalCalls:d.journalCalls});
  return bundle;
}
async function close(d,winner,trade,rows,name) {
  const latest=candle(now,trade.entryPrice,trade.entryPrice+1,trade.entryPrice-1,trade.entryPrice);
  now=latest.etime; state.updateLastPrice('TSLA',latest.c,now);
  const decision={action:trade.direction==='long'?'SELL':'COVER',tradeId:trade.orderId,confidence:100,exitReason:'independent_review_close'};
  const result=await d.ex.executeTrade(decision,{totalConfidence:100},latest.c,{atr:1,volatility:1},[],null,winner,'TSLA','1m',
    {priceHistory:[...rows,latest],marketData:latest,executionEventTimeMs:now,executionPriceEvidence:state.getLastPriceObservation('TSLA')});
  const bundle=[...d.bridge._journalBundles.values()][0];
  const exits=bundle.journal.trades.filter(x=>x.orderId===trade.orderId);
  emit(name,{result,activeTrades:state.get('activeTrades').size,exits,
    ledger:fs.readFileSync(bundle.journal.paths.ledger,'utf8').trim().split('\n').map(JSON.parse)});
  assert.equal(result.success,true); assert.equal(state.get('activeTrades').size,0); assert.equal(exits.length,1);
  assert.deepEqual(exits[0].entryInstructions,trade.entryInstructions);
}
async function limitLifecycle(direction,mode,geometry='ordinary') {
  resetState(); const selected=select('engulfing',direction,geometry); const {data,winner,produced}=selected;
  const d=driver(data.rows,mode); const first=await submit(d,winner,data.rows);
  const plan=d.plans[0];
  emit(`${mode}_${geometry}_${direction}_submission`,{produced,selectedType:winner.orderTypeHint,selectedLimit:winner.limitPrice,first,
    plan:{orderType:plan.orderType,limitPrice:plan.limitPrice,orderQuantity:plan.orderQuantity,entryInstructions:plan.entryInstructions,
      exitContract:{stopLossPercent:plan.exitContract.stopLossPercent,takeProfitPercent:plan.exitContract.takeProfitPercent}},
    activeTrades:state.get('activeTrades').size,orders:state.getBrokerOrders()});
  assert.equal(first.pending,true);assert.equal(first.success,false);assert.equal(state.get('activeTrades').size,0);
  assert.equal(plan.orderType,'limit');assert.equal(plan.entryInstructions.requestedLimitPrice,produced.entry);
  assert(direction==='long'?plan.limitPrice<=produced.entry:plan.limitPrice>=produced.entry);
  // A signal candle overlaps time before submission; a different symbol is no fill evidence.
  await d.ex.reconcileBrokerOrders({symbol:'TSLA',candle:data.rows.at(-1)});
  await d.ex.reconcileBrokerOrders({symbol:'TSLA',candle:{...data.next,symbol:'AAPL',l:1,h:200}});
  now=data.next.etime;
  const notTouched=await d.ex.reconcileBrokerOrders({symbol:'TSLA',candle:data.next});
  assert.equal(state.get('activeTrades').size,0);
  emit(`${mode}_${geometry}_${direction}_not_touched`,{notTouched,occupied:[...d.ex.getOccupiedEntrySymbols()],orders:state.getBrokerOrders().map(x=>({status:x.status,settled:x.settled}))});
  const limit=plan.limitPrice;
  const fill=direction==='long'?candle(data.next.etime,limit+0.1,limit+0.2,limit-0.1,limit+0.05)
    :candle(data.next.etime,limit-0.1,limit+0.1,limit-0.2,limit-0.05);
  now=fill.etime;
  const filled=await d.ex.reconcileBrokerOrders({symbol:'TSLA',candle:fill});
  const trade=[...state.get('activeTrades').values()][0];assert(trade);assert.equal(trade.entryPrice,limit);
  const bundle=custody(d,trade,`${mode}_${geometry}_${direction}_custody`);
  const expectedStopPercent=-Math.abs((produced.stopLoss-produced.entry)/produced.entry*100);
  const expectedTargetPercent=Math.abs((produced.takeProfit-produced.entry)/produced.entry*100);
  assert(Math.abs(trade.exitContract.stopLossPercent-expectedStopPercent)<1e-10,'stop percentage is not based on requested entry');
  assert(Math.abs(trade.exitContract.takeProfitPercent-expectedTargetPercent)<1e-10,'target percentage is not based on requested entry');
  const before=state.getState().balance;
  await d.ex.reconcileBrokerOrders({symbol:'TSLA',candle:fill});
  assert.equal(state.get('activeTrades').size,1);assert.equal(state.getState().balance,before);
  emit(`${mode}_${geometry}_${direction}_geometry`,{requestedStop:produced.stopLoss,requestedTarget:produced.takeProfit,
    signalClose:data.rows.at(-1).c,requestedEntry:produced.entry,filledPrice:trade.entryPrice,initialStop:trade.initialStop,
    targetFromContract:trade.entryPrice*(1+(direction==='long'?1:-1)*trade.exitContract.takeProfitPercent/100),
    requestedRiskPerShare:Math.abs(produced.entry-produced.stopLoss),actualRiskPerShare:Math.abs(trade.entryPrice-trade.initialStop),
    filled,ledgerEntries:bundle.journal.openTrades.size,
    stopConsumerAtNamedLevel:stopChecker.check(trade,produced.stopLoss+(direction==='long'?-0.01:0.01),
      (direction==='long'?1:-1)*(produced.stopLoss+(direction==='long'?-0.01:0.01)-trade.entryPrice)/trade.entryPrice*100),
    stopConsumerAtActualBoundary:stopChecker.check(trade,trade.initialStop+(direction==='long'?-0.01:0.01),
      (direction==='long'?1:-1)*(trade.initialStop+(direction==='long'?-0.01:0.01)-trade.entryPrice)/trade.entryPrice*100)});
  if(geometry==='ordinary') await close(d,winner,trade,[...data.rows,data.next,fill],`${mode}_${direction}_close`);
}
async function variants(direction) {
  // Ordinary existing no-hint MARKET behavior uses the same genuine hammer producer.
  resetState(); const hammer=select('hammer',direction);const h=driver(hammer.data.rows);
  const market=await submit(h,hammer.winner,hammer.data.rows);
  assert.equal(market.success,true);assert.equal(h.plans[0].orderType,'market');
  const trade=[...state.get('activeTrades').values()][0];custody(h,trade,`hammer_${direction}_market_custody`);
  emit(`hammer_${direction}_timing_open`,{requested:hammer.produced.entryType,actualEntryTime:trade.entryTime,
    signalCandleEnd:hammer.data.rows.at(-1).etime,nextCandleNotDelivered:hammer.data.next,result:market});
  // A better current price makes a LIMIT immediately executable without a future candle.
  resetState();const q=select('engulfing',direction);const immediate=driver(q.data.rows);
  const current=direction==='long'?q.produced.entry-0.1:q.produced.entry+0.1;
  const instant=await submit(immediate,q.winner,q.data.rows,current);
  assert.equal(instant.success,true);const opened=[...state.get('activeTrades').values()][0];assert(Math.abs(opened.entryPrice-current)<1e-10);
  custody(immediate,opened,`marketable_${direction}_custody`);
  emit(`marketable_${direction}_fill`,{current,instant,order:state.getBrokerOrders()});
  // Expiry and cancellation release an unfilled instruction without opening a position.
  for(const disposition of ['cancel','expire']){
    resetState();const s=select('engulfing',direction);const d=driver(s.data.rows);await submit(d,s.winner,s.data.rows);
    now=Date.parse('2026-12-18T21:00:00Z');
    const last=candle(now-minute,direction==='long'?101:98,direction==='long'?102:98.5,direction==='long'?100:97,direction==='long'?101:98);
    const results=await d.ex.reconcileBrokerOrders(disposition==='cancel'?{symbol:'TSLA',cancelEntry:true}:{symbol:'TSLA',candle:last});
    emit(`${disposition}_${direction}`,{results,orders:state.getBrokerOrders(),active:state.get('activeTrades').size,occupied:[...d.ex.getOccupiedEntrySymbols()]});
    assert.equal(state.get('activeTrades').size,0);assert.equal(d.ex.getOccupiedEntrySymbols().size,0);
  }
}
async function brokerContrast(direction){
  resetState();const s=select('engulfing',direction);const d=driver(s.data.rows,'live');
  const initial=await submit(d,s.winner,s.data.rows);
  emit(`broker_${direction}_submission`,{initial,wire:d.wire,orders:state.getBrokerOrders()});
  assert.equal(initial.pending,true);assert.equal(d.wire.length,1);assert.equal(d.wire[0].price,String(d.plans[0].limitPrice));
  now+=minute;d.setBrokerStatus('partial');await d.ex.reconcileBrokerOrders({symbol:'TSLA'});
  let trade=[...state.get('activeTrades').values()][0];assert.equal(trade.remainingOrderQuantity,1);
  custody(d,trade,`broker_${direction}_partial_custody`);
  now+=minute;d.setBrokerStatus('filled');await d.ex.reconcileBrokerOrders({symbol:'TSLA'});
  trade=[...state.get('activeTrades').values()][0];assert.equal(trade.remainingOrderQuantity,d.plans[0].orderQuantity);
  custody(d,trade,`broker_${direction}_filled_custody`);
  emit(`broker_${direction}_complete`,{wire:d.wire,trade:tradeSummary(trade),orders:state.getBrokerOrders()});
}
async function orbSibling(direction){
  resetState();const data=scenario('engulfing',direction);const orch=new StrategyOrchestrator({mtfBaseTimeframe:'1m'});
  const row=orch.registeredStrategies.find(x=>x.name==='OpeningRangeBreakout');
  orch.registeredStrategies=[row];orch.strategies=[row];orch.builtinStrategies=new Set([row]);
  const orb=orch._getSymbolStrategyModule('OpeningRangeBreakout','TSLA','1m',orch.orbStrategy,()=>new (require(path.join(root,'modules/OpeningRangeBreakout')))(orch.openingRangeBreakoutEntryConfigProvider,orch.openingRangeBreakoutExitConfigProvider));
  const last=data.rows.at(-1);orb.currentSessionDate=orb._getSessionDate(new Date(last.t));orb.openingRange={low:98.9,high:100.1};
  const midpoint=direction==='long'?98.75:100.25;
  const fvg={direction:direction==='long'?'bullish':'bearish',gapLow:midpoint-0.1,gapHigh:midpoint+0.1,midpoint,
    gapPercent:0.2,firstCandleLow:midpoint-0.5,firstCandleHigh:midpoint+0.5};
  const signal=orb._generateSignal(fvg,last);assert(signal);orb.pendingSignal=signal;orb.state='SIGNAL_READY';
  const winner=evaluate(orch,data.rows,data.daily);
  emit(`orb_${direction}_selection`,{signal,winner});
  assert.equal(winner.winnerStrategy,'OpeningRangeBreakout');assert.equal(winner.orderTypeHint,'LIMIT');
  const d=driver(data.rows);const current=signal.limitPrice+(direction==='long'?0.2:-0.2);
  const result=await submit(d,winner,data.rows,current);
  emit(`orb_${direction}_limit`,{result,plan:d.plans[0]});assert.equal(d.plans[0].orderType,'limit');
  if(result.reason?.startsWith('stock_share_range_impossible:')){
    assert.equal(pin.variant,'working');assert.equal(state.get('activeTrades').size,0);assert.equal(state.getBrokerOrders().length,0);
    emit(`orb_${direction}_inherited_share_refusal`,{reason:result.reason,requestedSizeUsd:d.plans[0].requestedSizeUsd,stockShareRange:d.plans[0].stockShareRange});return;
  }
  assert.equal(result.pending,true);
  const limit=d.plans[0].limitPrice;const fill=candle(last.etime,limit+(direction==='long'?0.1:-0.1),limit+0.2,limit-0.2,limit);now=fill.etime;
  await d.ex.reconcileBrokerOrders({symbol:'TSLA',candle:fill});const trade=[...state.get('activeTrades').values()][0];assert(trade);
  custody(d,trade,`orb_${direction}_custody`);
  emit(`orb_${direction}_geometry`,{requestedEntry:signal.entry,requestedStop:signal.stop,requestedTarget:signal.target,actualFill:trade.entryPrice,actualStop:trade.initialStop,contract:trade.exitContract});
}
async function main(){
  emit('configuration',{receipt:ConfigLoader.getReceipt(),liquidity:ConfigLoader.get('strategies.LiquiditySweep'),slippage:ConfigLoader.get('fees.slippage')});
  for(const direction of ['long','short']){
    await limitLifecycle(direction,'paper');await limitLifecycle(direction,'backtest');
    await limitLifecycle(direction,'paper','subcent');await limitLifecycle(direction,'paper','wide');
    await variants(direction);await brokerContrast(direction);await orbSibling(direction);
  }
  console.log('REVIEW_COMPLETE '+JSON.stringify({head:pin.head,targetTree:pin.targetTree,variant:pin.variant,records:records.length,traceEvents:traces.length,
    limits:['synthetic candles and indicator context','one genuine strategy registration retained per selector','ORB input seeded at actual pending-signal boundary after real generator',
      'broker network replaced with explicit synthetic adapter order acknowledgments and cumulative receipts','no runtime activation or customer browser proof']}));
}
main().then(()=>{Date.now=realNow;process.exit(0);}).catch(error=>{console.error('REVIEW_DIAGNOSTIC_FAILURE',error.stack);Date.now=realNow;process.exit(1);});
