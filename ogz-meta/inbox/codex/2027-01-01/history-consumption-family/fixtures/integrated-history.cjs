'use strict';
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const Module = require('module');
const root = process.cwd();
const eventOnly = process.argv[2] === 'event-only';
// Keep incidental signal creation times identical across the two executions.
Date.now = () => Date.UTC(2027, 0, 1);
Object.assign(process.env, {
  PROFILE: 'paper', WEBSOCKET_AUTH_TOKEN: 'synthetic-fixture',
  ALPACA_API_KEY: 'synthetic-fixture', ALPACA_API_SECRET: 'synthetic-fixture',
  KRAKEN_API_KEY: 'synthetic-fixture', KRAKEN_API_SECRET: 'synthetic-fixture'
});
if(eventOnly){
  const settingsFile=root+'/config/settings.json';
  const settings=JSON.parse(fs.readFileSync(settingsFile,'utf8'));
  settings.launchProfiles.paper.strategyBehavior.emaCrossover.entryEventsOnly=true;
  fs.writeFileSync(settingsFile,JSON.stringify(settings));
}
const ConfigLoader = require(root + '/foundation/ConfigLoader');
ConfigLoader.load({ loadDotenv: false, silent: true });
const { StrategyOrchestrator } = require(root + '/core/StrategyOrchestrator');
const { IndicatorCalculator } = require(root + '/core/IndicatorCalculator');
const scope = Object.freeze({symbol: 'SYNTH', brokerId: 'alpaca', accountId: 'synthetic-history',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper'});
const clone = value => JSON.parse(JSON.stringify(value));
const sha = value => crypto.createHash('sha256').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex');
const start = Date.UTC(2026, 11, 28, 14, 30);
const ms = {'1m': 60000, '15m': 900000, '1d': 86400000};
function bar(time, o, h, l, c, timeframe='15m', volume=1000) {
  return {...scope, timeframe, t: time, etime: time + ms[timeframe], historyComplete: true, o, h, l, c, v: volume};
}
function simple(time, close, timeframe='15m') { return bar(time, close-.1, close+.5, close-.5, close, timeframe); }
function flat(count, timeframe='15m', end=start, price=100) {
  return Array.from({length:count}, (_,i)=>simple(end-(count-i)*ms[timeframe],price,timeframe));
}
const daily = Array.from({length:55},(_,i)=>bar(Date.UTC(2026,11,28)-(55-i)*ms['1d'],100,105.6,95.6,100,'1d'));
function context(history, entriesEnabled, nativeHistory=history, strategyHistory=history) {
  const latest=history.at(-1), cutoff=latest.etime;
  const frames={ [latest.timeframe]: nativeHistory.filter(x=>x.etime<=cutoff),
    '1d': daily.filter(x=>x.etime<=cutoff) };
  const atr=IndicatorCalculator.calculateATR(history,14);
  return {priceHistory:history, indicators:{atr},patterns:[],regime:null, entriesEnabled,
    historyReadiness:[], extras:{...scope,timeframe:latest.timeframe,price:latest.c,
      strategyHistory:{...scope,timeframe:latest.timeframe,source:'synthetic-native-history',cutoff,
        candles:strategyHistory.filter(x=>x.etime<=cutoff)},
      mtf:{...scope,baseTimeframe:latest.timeframe,candleEndTime:cutoff,candles:frames,
        indicators:{},confluence:null}}};
}
function instanceState(orch, name, timeframe) {
  const mod=name==='NoWickImbalance'?orch.noWickModule:
    orch.symbolStrategyModules.get(name)?.get(scope.symbol)?.get(timeframe);
  if(!mod) return null;
  if(name==='EMASMACrossover') {
    // Actual API-call count differs when prior observations arrive in one call.
    // Compare computation/vote diagnostics, not the number of API invocations.
    const { updates, ...diag } = mod.diagCounters;
    return clone({crossoverState:mod.crossoverState,barIndex:mod.barIndex,
      divergenceHistory:mod.divergenceHistory,diag});
  }
  if(name==='MADynamicSR') return clone({swings:mod.swings,srLevels:mod.srLevels,
    wasExtended:mod._wasExtended,firstTouch:mod._firstTouchAfterExtension,barCount:mod.barCount});
  if(name==='LiquiditySweep') return clone({state:mod.state,interval:mod._candleIntervalMin,
    nativeDailyCount:mod._nativeDailyHistory.length});
  if(name==='BreakRetest') return clone({activeBreak:mod.activeBreak,battleZone:mod.battleZone,
    keyLevels:mod.keyLevels,barCount:mod.barCount,recentCount:mod.recentCandles.length,lastCandleTime:mod.lastCandleTime});
  if(name==='OpeningRangeBreakout') return clone({...mod.getState(),fvgScanCount:mod.fvgScanCandles.length,
    recentCount:mod.recentCandles.length});
  if(name==='NoWickImbalance') return clone(Object.fromEntries(mod.scopedState));
  if(name==='SmartMoneySweep') return clone({historyStatus:mod.historyStatus,ivbHigh:mod.ivbHigh,
    ivbLow:mod.ivbLow,ivbDirection:mod.ivbDirection,ivbLocked:mod.ivbLocked,ivbCoverage:mod.ivbCoverage,
    consumedLong:[...mod.consumedLongSweeps],consumedShort:[...mod.consumedShortSweeps]});
  return null;
}
function run(name,history,sequential,nativeHistory=history,strategyHistory=history) {
  const orch=new StrategyOrchestrator({mtfBaseTimeframe:history.at(-1).timeframe});
  const registration=orch.registeredStrategies.find(x=>x.name===name);
  if(!registration)throw new Error('Missing registered owner '+name);
  let priorCandidateReturns=0;
  if(sequential)for(let n=1;n<history.length;n++) {
    const input=context(history.slice(0,n),false,nativeHistory,strategyHistory);
    const prior=registration.evaluate(input);
    if(prior?.direction)priorCandidateReturns++;
  }
  const before=instanceState(orch,name,history.at(-1).timeframe);
  const input=context(history,true,nativeHistory,strategyHistory);
  const output=registration.evaluate(input);
  return {mode:sequential?'prior_registered_observe_then_final_registered_entry':'first_registered_entry_with_all_history',
    priorCallCount:sequential?history.length-1:0,priorCandidateReturns,before,output:clone(output),
    state:instanceState(orch,name,history.at(-1).timeframe),historyReadiness:input.historyReadiness};
}
function compare(name,id,history,extra={}) {
  history.forEach((row,i)=>{
    if(!(row.l<=Math.min(row.o,row.c)&&row.h>=Math.max(row.o,row.c)&&row.h>=row.l
      &&row.historyComplete&&row.etime-row.t===ms[row.timeframe]))throw new Error(id+' invalid native OHLC '+i);
    if(i&&row.t<=history[i-1].t)throw new Error(id+' non-increasing input');
  });
  return {name,id,scope:{...scope,timeframe:history.at(-1).timeframe},historyCount:history.length,
    inputHash:sha(history),input:history,first:run(name,history,false,extra.nativeHistory,extra.strategyHistory),
    sequential:run(name,history,true,extra.nativeHistory,extra.strategyHistory)};
}
function mirrored(history,center=200) {
  return history.map(x=>({...x,o:center-x.o,h:center-x.l,l:center-x.h,c:center-x.c}));
}
function scenarios() {
  if(eventOnly){
    const control=flat(249);control.push(simple(start,100));
    const cross=Array.from({length:249},(_,i)=>simple(start-(249-i)*ms['15m'],120-i*.05));
    cross.push(bar(start,107.6,120.5,107.4,120));
    return [compare('EMASMACrossover','ordinary_flat',control),compare('EMASMACrossover','current_cross_after_decline',cross)];
  }
  const cases=[];
  for(const name of ['EMASMACrossover','MADynamicSR','LiquiditySweep','BreakRetest','OpeningRangeBreakout','NoWickImbalance']) {
    const history=flat(250);history.push(simple(start,100));
    cases.push(compare(name,'ordinary_flat',history));
  }
  const liq=flat(30,'15m');
  liq.push(bar(start,104,106,100,104.5));
  liq.push(bar(start+ms['15m'],106,107.2,105.9,107));
  liq.push(bar(start+2*ms['15m'],107,110,106.4,106.8));
  cases.push(compare('LiquiditySweep','validated_open_exit_reversal',liq));
  const orb=flat(40,'15m');
  orb.push(bar(start,100,101,99,100));
  orb.push(bar(start+ms['15m'],100.8,102,100.7,101.8));
  orb.push(bar(start+2*ms['15m'],101.8,104,101.7,103.8));
  orb.push(bar(start+3*ms['15m'],103.8,104.5,102.5,104));
  cases.push(compare('OpeningRangeBreakout','opening_break_three_bar_fvg',orb));
  cases.push(compare('OpeningRangeBreakout','mirrored_opening_break_three_bar_fvg',mirrored(orb)));
  const br=flat(100,'15m',start,99);
  br.push(bar(start,99,101,98.8,100.5));
  br.push(bar(start+ms['15m'],99.7,100.1,99.4,99.8));
  br.push(bar(start+2*ms['15m'],99.8,100,99.3,99.7));
  br.push(bar(start+3*ms['15m'],99.7,101,99.4,100.8));
  cases.push(compare('BreakRetest','break_retest_battle_confirmation',br));
  cases.push(compare('BreakRetest','mirrored_break_retest_battle_confirmation',mirrored(br)));
  const nw=Array.from({length:38},(_,i)=>{
    const close=90+i*.25+Math.sin(i*Math.PI/2)*.7;
    return simple(start-(38-i)*ms['15m'],close);
  });
  nw.push(bar(start,100.1,100.9,100.1,100.8));
  nw.push(bar(start+ms['15m'],100.6,100.9,100,100.7));
  cases.push(compare('NoWickImbalance','historical_formation_current_rejection',nw));
  cases.push(compare('NoWickImbalance','mirrored_historical_formation_current_rejection',mirrored(nw)));
  const ema=Array.from({length:249},(_,i)=>simple(start-(249-i)*ms['15m'],120-i*.05));
  ema.push(bar(start,107.6,120.5,107.4,120));
  cases.push(compare('EMASMACrossover','current_cross_after_decline',ema));
  const ma=Array.from({length:249},(_,i)=>simple(start-(249-i)*ms['15m'],90+i*.04+Math.sin(i*Math.PI/5)*.6));
  ma[ma.length-1]=simple(start-ms['15m'],100.2);
  ma.push(bar(start,99.5,100.2,99.2,99.9));
  cases.push(compare('MADynamicSR','historical_swings_current_ma_touch',ma));
  const sms=[];
  for(const day of [17,18,21,22,23])for(let n=0;n<26;n++){
    const time=Date.UTC(2026,11,day,14,30)+n*ms['15m'];
    sms.push(bar(time,100,101,99,100));
  }
  sms.push(bar(start,100,101,99,100));
  sms.push(bar(start+ms['15m'],100,101,99,100));
  sms.push(bar(start+2*ms['15m'],100.2,102.2,100.1,102));
  sms.push(bar(start+3*ms['15m'],99.8,100.2,98.8,100));
  sms.push(bar(start+4*ms['15m'],100.2,100.8,100.1,100.5));
  cases.push(compare('SmartMoneySweep','native_profile_ivb_first_break_then_current_sweep',sms));
  const smsFlat=sms.map(x=>({...x,o:100,h:101,l:99,c:100}));
  cases.push(compare('SmartMoneySweep','ordinary_native_profile_complete',smsFlat));
  return cases;
}
const cases=scenarios();
const registrations=new StrategyOrchestrator({mtfBaseTimeframe:'15m'}).registeredStrategies.map(x=>x.name);
assert.equal(registrations.length,16);
for(const item of cases)assert.equal(item.sequential.priorCandidateReturns,0,item.id+' historical candidate returned');
for (const item of cases) {
  assert.deepEqual(item.first.output, item.sequential.output, item.name + '/' + item.id + ' current DTO');
  assert.deepEqual(item.first.state, item.sequential.state, item.name + '/' + item.id + ' observed state');
}
const report={source:'actual-integrated-working-source',scope,registrations,
  fixtureConfigurationVariant:eventOnly?'Existing supported paper entryEventsOnly=true, disposable snapshot only':'Unchanged paper launch profile',
  configuration:{fingerprint:ConfigLoader.load().fingerprint,
    strategyBehavior:ConfigLoader.get('strategyBehavior'),strategies:ConfigLoader.get('strategies'),
    minimumConfidence:ConfigLoader.get('confidence.minStrategyConfidence')},
  fixtureClock: 'Date.now fixed to 2027-01-01T00:00:00Z for equal receipt timestamps',
  comparisonLimits: 'EMA API-call diagnostic count excluded; NoWick Map/Set metadata has separate independent custody proof; current signal DTO and native timing fields remain exact',
  fixtureHash:sha(fs.readFileSync(__filename,'utf8')),
  dependencyHashes:Object.fromEntries(Object.keys(require.cache).filter(file=>file.startsWith(root+'/')&&!file.includes('/node_modules/')&&!file.includes('/ogz-meta/'))
    .map(file=>[path.relative(root,file),sha(fs.readFileSync(file,'utf8'))])),
  configurationFileHashes:Object.fromEntries(['config/settings.json','config/internals.json'].map(file=>[file,sha(fs.readFileSync(root+'/'+file,'utf8'))])),
  assertions:'Current DTO and selected owner state match chronological observation for all retained family scenarios; no historical candidate returns',cases};
console.log('HISTORY_CONSUMPTION_RESULT '+JSON.stringify(report));
