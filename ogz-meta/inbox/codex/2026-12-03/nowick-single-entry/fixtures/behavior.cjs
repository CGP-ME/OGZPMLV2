'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
require(path.resolve('test/helpers/require-isolation.cjs'))();
const variant = process.argv[2];
const fixtureEnv = path.join(__dirname, 'synthetic-credentials.env');
fs.writeFileSync(fixtureEnv, 'ALPACA_API_KEY=isolated-synthetic-key\nALPACA_API_SECRET=isolated-synthetic-secret\nKRAKEN_API_KEY=isolated-synthetic-key\nKRAKEN_API_SECRET=isolated-synthetic-secret\nWEBSOCKET_AUTH_TOKEN=isolated-synthetic-token\n');
process.env.DOTENV_CONFIG_PATH = fixtureEnv;
process.env.PROFILE = 'paper';
const ConfigLoader = require(path.resolve('foundation/ConfigLoader'));
const loaded = ConfigLoader.load({ silent: true });
const NoWick = require(path.resolve('modules/NoWickImbalance'));
const entryConfig = ConfigLoader.get('strategies.NoWickImbalance');
const exitConfig = ConfigLoader.get('exitContracts.NoWickImbalance');
function candles(direction, count) {
  const values = Array.from({ length: 20 }, (_, i) => {
    const center = 100 + i * 0.4 + Math.sin(i * Math.PI / 2) * 2;
    return { o: center - 0.1, h: center + 0.5, l: center - 0.5, c: center + 0.1 };
  });
  for (let i = 0; i < count; i++) values.push({ o: 109 + i, l: 109 + i, c: 110 + i, h: 110.3 + i });
  values.push({ o: 110 + count, h: 111 + count, l: 108.5, c: 110.2 + count });
  return values.map((c, i) => {
    const v = direction === 'long' ? c : { o: 220-c.o, h: 220-c.l, l: 220-c.h, c: 220-c.c };
    const t = Date.UTC(2025,0,2,14,30)+i*900000;
    return { ...v, open:v.o, high:v.h, low:v.l, close:v.c, v:1000, volume:1000,
      t, time:t, timestamp:t, etime:t+900000, symbol:'TSLA', timeframe:'15m' };
  });
}
const input = (series) => ({ priceHistory:series, indicators:{atr:1}, extras:{symbol:'TSLA',timeframe:'15m'} });
const producerCases=[];
for (const entryMode of ['tap','rejection']) for (const direction of ['long','short']) for (const count of [1,2,3]) {
  const config={...entryConfig,entryMode};
  const strategy=new NoWick(config,()=>config.confidence,()=>config,()=>exitConfig);
  const series=candles(direction,count);let signal;const emissions=[];
  for(let i=19;i<series.length;i++) {signal=strategy.evaluate(input(series.slice(0,i+1)));if(signal)emissions.push(signal);}
  assert.equal(emissions.length,1);assert.equal(signal.direction,direction==='long'?'buy':'sell');
  const requests=signal.entryFanout?.length?signal.entryFanout:[signal];
  assert.equal(requests.length,variant==='base'?count:1);
  const state=strategy.scopedState.get('TSLA:15M');
  assert.equal(state.pendingLevels.length,variant==='base'?0:count-1);
  const expectedLevel=direction==='long'?108+count:220-(108+count);
  assert.equal(signal.signalData.level,expectedLevel);
  const {twinSplit,...signalDataWithoutTwin}=signal.signalData;
  const remainingAfterSelection=JSON.parse(JSON.stringify(state.pendingLevels));
  const nextEmissions=[];
  if(variant==='candidate') {
    for(let i=1;i<count;i++) {
      const prior=series.at(-1);series.push({...prior,t:prior.t+900000,time:prior.time+900000,timestamp:prior.timestamp+900000,etime:prior.etime+900000});
      const next=strategy.evaluate(input(series));assert(next);nextEmissions.push(next.signalData.level);
    }
    assert.equal(state.pendingLevels.length,0);
  }
  producerCases.push({entryMode,direction,formations:count,entryRequestCount:requests.length,
    multipliers:requests.map(x=>x.sizingMultiplier??null),confidence:signal.confidence,
    selectedLevel:signal.signalData.level,overrideLevels:signal.overrideLevels,signalDataWithoutTwin,
    remainingAfterSelection,nextEmissions,inputCandles:candles(direction,count)});
}
const helperHashes={};for(const name of ['_detectNoWick','_detectTrend','_expireState','_isSwingExtremeFormation','_getTouchState','_isAlmostTouch','_invalidatePendingLevel','_computeStructuralExit'])helperHashes[name]=crypto.createHash('sha256').update(NoWick.prototype[name].toString()).digest('hex');
const {StrategyOrchestrator}=require(path.resolve('core/StrategyOrchestrator'));
const TradingLoop=require(path.resolve('core/TradingLoop'));
const OrderExecutor=require(path.resolve('core/OrderExecutor'));
const state=require(path.resolve('core/StateManager')).getInstance();
const pipelineCases=[];
async function pipeline(direction,count) {
  state.set('balance',100000);state.set('initialBalance',100000);state.set('activeTrades',new Map());
  const orch=new StrategyOrchestrator({minConfluenceCount:1,mtfBaseTimeframe:'15m'});
  const registered=orch.registeredStrategies.find(x=>x.name==='NoWickImbalance');assert(registered);
  orch.registeredStrategies=[registered];orch.strategies=[registered];
  const series=candles(direction,count);const handoffs=[];const symCtx={timeframe:'15m',fibonacciDetector:null};
  const ctx={strategyOrchestrator:orch,backtestMode:false,backtestFast:true,paperTrading:true,
    config:{brokerId:'alpaca',accountId:'isolated-synthetic-account',accountIdSource:'fixture',assetClass:'stocks',timeframe:'15m',executionMode:'paper',enableBacktestMode:false,evalTraceEnabled:false,traceEventMaxBufferedBytes:1048576},
    getSymbolTimeframeContext:()=>symCtx,
    patternChecker:{analyzePatterns:()=>[]},broadcastPatternAnalysis:()=>{},
    regimeDetection:ConfigLoader.get('regimeDetection')};
  const executor=new OrderExecutor(ctx);const baseBudgetUsd=100000*ConfigLoader.get('positionSizing.basePositionSize');
  ctx.executeTrade=async(decision,confidenceData,price,indicators,patterns,unused,result,symbol,timeframe,decisionInput)=>{
    const plan=executor._buildEntryPlan({decision,symbol,timeframe,price,priceHistory:decisionInput.priceHistory,
      positionSize:baseBudgetUsd,currentBalance:100000,currentEquity:100000,tradeConfidence:decision.confidence/100,
      confidenceMultiplier:1,orchResult:result,entryVolatility:indicators.atr,forceWholeShares:true});
    assert(plan);assert(Number.isFinite(plan.orderQuantity)&&plan.orderQuantity>0);
    handoffs.push({decision,result,plan,price,confidenceData});
    return {success:false,reason:'fixture_plan_capture_only',orderAccepted:false,stateMutationSucceeded:false};
  };
  const loop=new TradingLoop(ctx);
  for(let i=19;i<series.length;i++) {
    const history=series.slice(0,i+1);const latest=history.at(-1);state.set('lastPrices',new Map([['TSLA',latest.c]]));
    const indicators={atr:1,rsi:direction==='long'?55:45,macd:0.1,macdSignal:0.05,adx:25,ema20:latest.c,ema50:latest.c,
      superTrendDirection:direction==='long'?'bullish':'bearish'};
    const marketData={symbol:'TSLA',price:latest.c,volume:1000,timestamp:latest.t,etime:latest.etime};ctx.marketData=marketData;symCtx.marketData=marketData;
    await loop._analyze('TSLA',`${variant}_${direction}_${count}_${i}`,'15m',{
      priceHistory:history,marketData,indicators,structure:{supports:[],resistances:[]},executionEventTimeMs:latest.etime,
      emaCrossoverSignal:null,maDynamicSRSignal:null,liquiditySweepSignal:null,volumeProfile:null,mtf:null});
  }
  assert.equal(handoffs.length,variant==='base'?count:1);
  const normalSizingMultiplier=orch.lastEvaluation.sizingMultiplier;
  for(const item of handoffs)assert.equal(item.plan.sizingMultiplier,normalSizingMultiplier*(variant==='base'&&count>1?0.5:1));
  assert.equal(state.getTradesBySymbol('TSLA').length,0);
  return {direction,formations:count,baseBudgetUsd,normalSizingMultiplier,handoffs,
    remainingLevels:orch.noWickModule.scopedState.get('TSLA:15M').pendingLevels,
    actualFills:0,optionalDependencyInputs:{patternMemory:'empty fixture result; no learned bank',fibonacciDetector:null,indicators:'declared synthetic captured readings',selection:'existing registered NoWick wrapper only'}};
}
(async()=>{
 for(const direction of ['long','short'])for(const count of [1,2,3])pipelineCases.push(await pipeline(direction,count));
 await new Promise(resolve => process.stdout.write('NOWICK_RECEIPT='+JSON.stringify({variant,configuration:ConfigLoader.getReceipt(),entryConfig,exitConfig,
   producerCases,pipelineCases,helperHashes,scope:'actual production methods with synthetic market/indicator and optional context inputs; executeTrade boundary captures actual entry plans and explicitly returns unsuccessful, no broker or fills'})+'\n',resolve));
 process.exit(0);
})().catch(error=>{console.error(error.stack);process.exit(1);});
