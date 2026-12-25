 'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {C,scope,wave,evaluate,seed,reload,UnifiedPatternMemory}=require('./learned-mechanism-current.cjs');
const StateManager=require(path.join(process.cwd(),'core/StateManager')).getInstance();
const OrderExecutor=require(path.join(process.cwd(),'core/OrderExecutor'));
const OrderRouter=require(path.join(process.cwd(),'core/OrderRouter'));
const AlpacaAdapter=require(path.join(process.cwd(),'brokers/AlpacaAdapter'));
const TradingLoop=require(path.join(process.cwd(),'core/TradingLoop'));
const {TradeJournalBridge,TradeJournal}=require(path.join(process.cwd(),'core/TradeJournalBridge'));
const {EnhancedPatternChecker}=require(path.join(process.cwd(),'core/EnhancedPatternRecognition'));
const {subscribeTrace}=require(path.join(process.cwd(),'core/TraceSpine'));
const traces=[];subscribeTrace(event=>traces.push(event));
const router=new OrderRouter();router.registerBroker(new AlpacaAdapter({apiKey:'synthetic',apiSecret:'synthetic',mode:'paper',accountId:scope.accountId}),['TSLA','AAPL']);
const initial=C.get('startingBalance');
const loop=Object.create(TradingLoop.prototype);
async function execute(name,evaluation,memory){
 StateManager.initializeFreshState(initial,{source:'isolated-learned-sizing'});
 const {row,history,indicators,patterns}=evaluation;
 const price=history.at(-1).c,time=Date.now();
 assert(StateManager.updateLastPrice(scope.symbol,price,time,time));
 const journalConfig={...C.getInternalsFileValue('journal'),journalRoot:path.join(__dirname,'output',name,'journals'),startingBalance:initial};
 const bridge=new TradeJournalBridge({readDashboardSocket:()=>null,readRuntimeScope:()=>scope,readState:()=>StateManager.getState(),readReplayHistory:()=>({ok:true,source:'synthetic-native-fixture',priceHistory:history}),emitTrace:(event,data)=>traces.push({event,...data})},journalConfig);
 const checker=new EnhancedPatternChecker();checker.memory=memory;
 const executor=new OrderExecutor({config:{...scope,enableBacktestMode:false,tradingMode:'PAPER'},backtestMode:false,paperTrading:true,backtestFast:true,candleTimeframe:'15m',orderRouter:router,runner:{journalBridge:bridge},patternChecker:checker,performanceAnalyzer:{processTrade(){}},logTrade(){}});
 const all=row.allResults,winner=all.findIndex(x=>x.strategyName===row.winnerStrategy),action=row.direction==='buy'?'BUY':'SELL_SHORT';
 const ledger={decisionConfiguration:C.getReceipt(),candleTimestamp:time,...scope,traceId:name,signalId:name,
  strategySignals:all.map((r,i)=>loop._ledgerStrategySignal(r,i,indicators)),
  orchestratorDecision:{winnerStrategy:row.winnerStrategy,finalConfidence:row.confidence/100,reason:'actual selected strategy',
   learningSnapshot:loop._ledgerLearningSnapshot(all[winner],'winner'),competingStrategies:all.map((r,i)=>loop._ledgerCompetingStrategy(r,i,winner))},
  confluence:{count:row.confluence.count,agreeingStrategies:row.confluence.strategies,sizingMultiplier:row.sizingMultiplier,sizingContributors:row.sizingContributors},exitContract:row.exitContract};
 const result=await executor.executeTrade({action,confidence:row.confidence,traceId:name,signalId:name,decisionId:name,ledgerData:ledger}, {totalConfidence:row.confidence},price,indicators,patterns,null,row,scope.symbol,scope.timeframe,
 {priceHistory:history,marketData:{symbol:scope.symbol,price},executionEventTimeMs:time,executionPriceEvidence:{symbol:scope.symbol,price,eventTimeMs:time,source:'synthetic-provider-trade'}});
 assert(result.success,JSON.stringify(result));const trade=StateManager.getTradesBySymbol(scope.symbol)[0];assert(trade);
 const bundle=bridge._getJournalBundleForEntry(trade);
 const journal=new TradeJournal({...journalConfig,dataDir:bundle.journal.paths.dir,scope:bundle.scope});const saved=journal.openTrades.get(trade.orderId);assert(saved);
 const sizing=trade.decisionLedger.positionSizing;
  const budget=sizing.sizingBudget;
  assert(budget);
  assert.equal(budget.requestedSizeUsd,budget.baseSizeUsd*row.sizingMultiplier);
  assert.equal(budget.limitedSizeUsd,Math.min(budget.requestedSizeUsd,...Object.values(budget.limits)));
  assert.equal(budget.plannedSizeUsd,budget.orderQuantity*budget.budgetPrice);
  assert.equal(budget.plannedSizeUsd,trade.sizeUsd);
  assert(budget.plannedSizeUsd<=budget.limitedSizeUsd+1e-9);
  assert.deepEqual(saved.positionSizing.sizingBudget,budget);
 assert.deepEqual(sizing.sizingContributors,row.sizingContributors);
 assert.deepEqual(saved.positionSizing.sizingContributors,row.sizingContributors);
 assert.deepEqual(trade.decisionLedger.orchestratorDecision.learningSnapshot.sizingQualification,row.learningSnapshot.sizingQualification);
 const disk=JSON.parse(fs.readFileSync(C.get('paths.stateFile')));
 const serialized=JSON.stringify(disk);assert(serialized.includes('retained_completed_position_outcomes'));
 const entry={strategy:trade.strategy,direction:trade.direction,entryPrice:trade.entryPrice,quantity:trade.entryOrderQuantity,sizeUsd:trade.sizeUsd,sizing:sizing,savedSizing:saved.positionSizing,learningSnapshot:trade.decisionLedger.orchestratorDecision.learningSnapshot};
 const exitTime=Date.now(),exitPrice=price*(action==='BUY'?1.001:.999);
 StateManager.updateLastPrice(scope.symbol,exitPrice,exitTime,exitTime);
 const closed=await executor.executeTrade({action:action==='BUY'?'SELL':'COVER',confidence:row.confidence,tradeId:trade.orderId,exitFraction:1,exitReason:'sizing_fixture',traceId:name+'-exit',signalId:name+'-exit'},
 {totalConfidence:row.confidence},exitPrice,indicators,[],null,null,scope.symbol,scope.timeframe,{priceHistory:history,executionEventTimeMs:exitTime,executionPriceEvidence:{symbol:scope.symbol,price:exitPrice,eventTimeMs:exitTime,source:'synthetic-provider-trade'}});
 assert(closed.success,JSON.stringify(closed));assert.equal(StateManager.getTradesBySymbol(scope.symbol).length,0);
 return entry;
}
async function main(){const cases=[];
 for(const short of [false,true]){
  const direction=short?'short':'long',history=evaluate(wave(short),null).history;
  reload({enabled:false});const baselineMemory=new UnifiedPatternMemory();const disabled=evaluate(history,baselineMemory,(m,f,t)=>seed(m,f,t,9,direction));
  assert.equal(disabled.row.learningSnapshot.sizingQualification.evidence.sampleCount,10);
  const base=await execute(direction+'-disabled',disabled,baselineMemory);
  reload({enabled:true});const qualifiedMemory=new UnifiedPatternMemory();const qualified=evaluate(history,qualifiedMemory,(m,f,t)=>seed(m,f,t,9,direction));
  assert.equal(qualified.row.learningSnapshot.sizingQualification.evidence.sampleCount,10);assert.equal(qualified.row.sizingContributors.learningMultiplier,2);
  assert.equal(qualified.row.confidence,disabled.row.confidence);assert.equal(qualified.row.direction,disabled.row.direction);
  const boosted=await execute(direction+'-boosted',qualified,qualifiedMemory);
  assert(boosted.sizeUsd>base.sizeUsd,JSON.stringify({base:base.sizeUsd,boosted:boosted.sizeUsd}));
  assert(boosted.sizing.finalPercent<=C.get('positionSizing.maxPositionSize')+1e-9);
  reload({tiers:{1:{minimumSuccessRate:.7,multiplier:20},2:{minimumSuccessRate:.8,multiplier:20},3:{minimumSuccessRate:.9,multiplier:20}}});
  const cappedMemory=new UnifiedPatternMemory(),cappedEvaluation=evaluate(history,cappedMemory,(m,f,t)=>seed(m,f,t,9,direction));
  const capped=await execute(direction+'-capped',cappedEvaluation,cappedMemory);
  assert.equal(capped.sizing.sizingContributors.learningMultiplier,20);assert(capped.sizing.finalPercent<=C.get('positionSizing.maxPositionSize')+1e-9);assert(capped.sizeUsd<base.sizeUsd*20);
  cases.push({direction,base,boosted,capped});
  reload({tiers:{1:{minimumSuccessRate:.7,multiplier:1.2},2:{minimumSuccessRate:.8,multiplier:1.6},3:{minimumSuccessRate:.9,multiplier:2}}});
 }
 console.log('RESULT '+JSON.stringify({cases,limits:['Actual registered EMA candidate and Orchestrator, actual TradingLoop receipt methods, Executor, StateManager and journal; no full live runner or broker fill','Synthetic historical completed outcomes exercise configurable sizing only; no profitability evidence']}));
}
main().then(()=>process.exit(0),e=>{console.error(e.stack);process.exit(1);});
