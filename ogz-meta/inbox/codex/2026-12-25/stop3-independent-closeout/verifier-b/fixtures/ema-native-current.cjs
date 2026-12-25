// Verifier B current-source adaptation; see adaptations.json.
'use strict';
const b=require('./ema-bootstrap.cjs');
const {fs,path,assert,ConfigLoader:C,originalSettings,configure,save,cfg}=b;
const direction=process.argv[3], slow=Number(process.argv[4]);
const settings=structuredClone(originalSettings);
settings.launchProfiles.paper.strategies.soloFilter=['EMASMACrossover'];
settings.launchProfiles.paper.sessionRouter.mode='static';settings.launchProfiles.paper.sessionRouter.staticSession='stocks';
settings.services.dashboard.enabled=false;settings.services.notifications.enabled=false;settings.trai.enabled=false;
configure(settings);
const saved=save({'strategies.EMASMACrossover.fastPeriod':9,'strategies.EMASMACrossover.slowPeriod':slow});
assert(saved.success,JSON.stringify(saved));
fs.writeFileSync('.env',['ALPACA_API_KEY','ALPACA_API_SECRET','KRAKEN_API_KEY','KRAKEN_API_SECRET','WEBSOCKET_AUTH_TOKEN'].map(key=>key+'=ema-controls-unused-isolated-fixture').join('\n')+'\n');
const Bot=require(path.join(process.cwd(),'run-empire-v2'));
const {StrategyOrchestrator}=require(path.join(process.cwd(),'core/StrategyOrchestrator'));
const {RegimeDetector}=require(path.join(process.cwd(),'core/RegimeDetector'));
const {ExitContractManager}=require(path.join(process.cwd(),'core/ExitContractManager'));
const EMA=require(path.join(process.cwd(),'modules/EMASMACrossoverSignal'));
const state=require(path.join(process.cwd(),'core/StateManager')).getInstance();
const bot=new Bot();bot.promoteBrokerAccountIdentity({accountId:'ema-native-synthetic'},{brokerId:'alpaca',source:'isolated-fixture'});
const scope=bot.orderExecutor._runtimeScope('TSLA',{timeframe:'15m'});
const end=Date.UTC(2026,11,22,16);let clock=end;Date.now=()=>clock;
const rows=Array.from({length:336},(_,i)=>{
 const level=i<220?100:i<250?100+(i-219)*0.005:100;
 const c=direction==='short'?200-level:level,etime=end+(i-249)*900000;
 return {...scope,symbol:'TSLA',timeframe:'15m',t:etime-900000,etime,o:c,h:c+0.5,l:c-0.5,c,v:10000,historyComplete:true,historyObservedAt:etime};
});
const moduleInstance=new EMA(cfg(),cfg),orch=new StrategyOrchestrator({mtfBaseTimeframe:'15m'}),manager=new ExitContractManager();
const result={variant:b.variant,mode:'native-owner',direction,requested:[9,slow],sourcePin:b.executedSourceHashes,capacity:bot._candleStore.config.maxCandles,cases:[]};
async function main(){
 await state.initializeFreshState(50000,{source:'isolated-ema-native-owner'});
 let selected,entryHistory,indicators;
 for(const n of [230,249,250]){
  clock=rows[n-1].etime;
  const ingress=bot.candleProcessor.processHistoricalCandles(rows.slice(0,n),{persist:false,source:'isolated-native-history'});
  const frame=bot.getSymbolTimeframeContext('TSLA','15m'),history=frame.priceHistory;indicators=frame.indicatorEngine.getSnapshot().indicators;
  const signal=moduleInstance.update(history.at(-1),history);
  history.forEach(c=>orch.ingestMarketCandle('TSLA',c));
  const mtf=orch.captureDecisionMtf('TSLA',history.at(-1));
  const detected=new RegimeDetector(C.get('regimeDetection')).detect(indicators,history,{timeframe:'15m',atrPeriod:frame.indicatorEngine.config.atrPeriod});
  const regime={currentRegime:detected.regime,confidence:detected.confidence,parameters:detected.details,input:detected.input};
  const decision=orch.evaluate(indicators,[],regime,history,{symbol:'TSLA',timeframe:'15m',price:history.at(-1).c,mtf,candle:history.at(-1)});
  result.cases.push({n,retained:history.length,ingressCount:ingress.length,signal,decision});
  if(b.variant==='working'&&n<slow){assert.equal(signal.direction,'neutral');assert.notEqual(decision.winnerStrategy,'EMASMACrossover');}
  if(n===250){selected=decision;entryHistory=history.slice();}
 }
 assert.equal(selected.winnerStrategy,'EMASMACrossover',JSON.stringify(selected));
 const action=selected.action==='SELL'?'SELL_SHORT':selected.action,price=entryHistory.at(-1).c;
 const decision={action,confidence:selected.confidence,ledgerData:{decisionConfiguration:C.getReceipt(),candleTimestamp:clock,strategySignals:[{name:selected.winnerStrategy,direction,baseConfidence:selected.confidence/100,reason:selected.reasons.join('; ')}],orchestratorDecision:{winnerStrategy:selected.winnerStrategy,finalConfidence:selected.confidence/100,reason:selected.reasons.join('; ')},exitContract:selected.exitContract}};
 state.updateLastPrice('TSLA',price,clock,clock);
 result.fill=await bot.orderExecutor.executeTrade(decision,{totalConfidence:selected.confidence},price,indicators,[],null,selected,'TSLA','15m',{priceHistory:entryHistory,executionEventTimeMs:clock,executionPriceEvidence:{...scope,symbol:'TSLA',price,eventTimeMs:clock,observedAtMs:clock,source:'native_trade'}});
 assert(result.fill.success,JSON.stringify(result.fill));
 const trade=state.getTradesBySymbol('TSLA')[0];assert(trade);result.savedOwner=structuredClone(trade);
 assert(state.save().success);state.load();const restored=state.getTradesBySymbol('TSLA')[0];assert.deepEqual(restored.frozenExitPolicy,trade.frozenExitPolicy);
 result.changedSettings=save({'strategies.EMASMACrossover.fastPeriod':5,'strategies.EMASMACrossover.slowPeriod':13});assert(result.changedSettings.success);
 assert.deepEqual(restored.frozenExitPolicy,trade.frozenExitPolicy);
 result.atEntry=manager.checkInvalidationConditions(restored.exitContract.invalidationConditions,restored,indicators,{timeframe:'15m',priceHistory:entryHistory,currentPrice:price,currentTime:clock});
 if(b.variant==='working'){
  clock=rows[263].etime;bot.candleProcessor.processHistoricalCandles(rows.slice(0,264),{persist:false,source:'isolated-native-history'});
  const earlyFrame=bot.getSymbolTimeframeContext('TSLA','15m'),earlyHistory=earlyFrame.priceHistory,exitPrice=earlyHistory.at(-1).c;
  const exitIndicators=earlyFrame.indicatorEngine.getSnapshot().indicators;state.updateLastPrice('TSLA',exitPrice,clock,clock);
  result.fullExitDecision=manager.checkExitConditions(restored,exitPrice,{timeframe:'15m',priceHistory:earlyHistory,currentTime:clock,accountBalance:50000,initialBalance:50000,indicators:exitIndicators});
  assert.equal(result.fullExitDecision.exitReason,'invalidation',JSON.stringify(result.fullExitDecision));
  result.exitFill=await bot.orderExecutor.executeTrade({action:direction==='long'?'SELL':'COVER',tradeId:restored.orderId,exitReason:result.fullExitDecision.exitReason,confidence:80},{totalConfidence:80},exitPrice,exitIndicators,[],null,null,'TSLA','15m',{priceHistory:earlyHistory,executionEventTimeMs:clock,executionPriceEvidence:{...scope,symbol:'TSLA',price:exitPrice,eventTimeMs:clock,observedAtMs:clock,source:'native_trade'}});
  assert(result.exitFill.success,JSON.stringify(result.exitFill));assert.equal(state.getTradesBySymbol('TSLA').length,0);result.completed=state.get('closedTrades');
 }
 clock=rows.at(-1).etime;bot.candleProcessor.processHistoricalCandles(rows,{persist:false,source:'isolated-native-history'});
 const frame=bot.getSymbolTimeframeContext('TSLA','15m'),history=frame.priceHistory;
 result.nativeRows={supplied:rows.length,working:history.length,store:bot._candleStore.getCandles('TSLA','15m').length,firstTime:history[0].etime,lastTime:history.at(-1).etime};
 assert.equal(history.length,250);assert.equal(new Set(history.map(c=>c.etime)).size,250);
 assert(history.every((c,i)=>i===0||c.etime>history[i-1].etime));
 result.later=manager.checkInvalidationConditions(restored.exitContract.invalidationConditions,restored,frame.indicatorEngine.getSnapshot().indicators,{timeframe:'15m',priceHistory:history,currentPrice:history.at(-1).c,currentTime:clock});
 if(b.variant==='working'){
  assert(Number.isFinite(restored.frozenExitPolicy.contract.emaCrossReversal.entry.slowValue));
  assert.equal(result.atEntry.emaCrossReversal.available,true);
  assert.equal(result.later.emaCrossReversal.available,true);assert.equal(result.later.triggered,true);
 }else if(slow>250){assert.equal(result.later.emaCrossReversal.reason,'missing_entry_ema_values');}
 result.loadedSourceHashes=b.loadedSourceHashes();await b.emit(result);process.exit(0);
}
main().catch(async error=>{result.error=error.stack;result.loadedSourceHashes=b.loadedSourceHashes();await b.emit(result);process.exit(1);});
