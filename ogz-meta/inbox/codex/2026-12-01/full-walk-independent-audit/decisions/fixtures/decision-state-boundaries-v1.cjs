'use strict';
// Synthetic production-method observations; only run with test-isolated.py.
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs');
const fs = require('fs');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = '/tmp/decision-state-fixture.env';
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH, 'ALPACA_API_KEY=synthetic-key\nALPACA_API_SECRET=synthetic-secret\nKRAKEN_API_KEY=synthetic-key\nKRAKEN_API_SECRET=synthetic-secret\nWEBSOCKET_AUTH_TOKEN=synthetic-token\n');
const Config = require(root + '/foundation/ConfigLoader');
const loaded = Config.load({silent:true});
const SMS = require(root + '/modules/SmartMoneySweep');
const BR = require(root + '/modules/BreakAndRetest');
const {StrategyOrchestrator} = require(root + '/core/StrategyOrchestrator');
const UMExport = require(root + '/core/UnifiedPatternMemory');
const IndicatorEngine = require(root + '/core/indicators/IndicatorEngine');
function run(name, f) { try { console.log('OBSERVATION '+JSON.stringify({name,result:f()})); } catch(e) { console.log('OBSERVATION '+JSON.stringify({name,error:e.stack})); process.exitCode=1; } }
function history(tf,n=250) { return Array.from({length:n},(_,i)=>({t:Date.UTC(2026,11,1,14,30)-(n-1-i)*tf*60000,o:100,h:101,l:99,c:100.1,v:1000})); }
run('sms_history_and_timeframe',()=>[1,5,15,60,240].map(tf=>{
 const sms=new SMS(()=>Config.get('strategies.SmartMoneySweep')); const bars=history(tf); let calls=0;
 const original=sms._computeVolumeProfile.bind(sms); sms._computeVolumeProfile=(...a)=>{calls++;return original(...a);};
 const signal=sms.update(bars.at(-1),bars); const detected=sms._detectTimeframe(bars);
 const gapBars=bars.map(x=>({...x})); gapBars.at(-1).t+=17*3600000;
 return {configuredTfMinutes:tf,availableBars:bars.length,detectedTfMinutes:detected,requiredVpBars:sms.vpDays*Math.round(390/detected),volumeProfileCalls:calls,signal,detectedAfterOvernightGap:sms._detectTimeframe(gapBars)};
}));
run('sms_rolling_sweep_identity',()=>{
 const sms=new SMS(()=>Config.get('strategies.SmartMoneySweep')); const bars=history(15);
 // Hold detector/scoring boundary outputs constant; exercise real freshness and consumption.
 sms._detectSweeps=()=>({1:{long:true,short:false}});
 sms._scoreLong=()=>({conditionsMet:7,rawConfidence:100,details:['synthetic detector boundary']});
 const first=sms.update(bars.at(-1),bars); const firstId=sms.lastLongSweepBar;
 const next=bars.slice(1).concat({...bars.at(-1),t:bars.at(-1).t+900000});
 const second=sms.update(next.at(-1),next);
 return {firstDirection:first?.direction??null,firstConsumedId:firstId,firstActualSweepTime:bars.at(-2).t,secondDirection:second?.direction??null,secondActualSweepTime:next.at(-2).t,retainedIndex:sms.barIndex,secondConsumedId:sms.lastLongSweepBar};
});
run('battle_zone_distinct_candles',()=>{
 const br=new BR(()=>Config.get('strategies.BreakAndRetest'),()=>Config.get('exitContracts.BreakAndRetest'));
 const bars=history(15); const retest={...bars.at(-1),o:100.2,h:100.8,l:99.95,c:100.4};
 // Seed a previously detected break, then use the actual update path.
 br.activeBreak={direction:'bullish',level:100,breakoutHigh:102,bar:0,levelTests:2};
 const signal=br.update(retest,bars.slice(0,-1).concat(retest));
 const bz=br.battleZone;
 return {signal,battleCount:bz?.candles.length,distinctTimes:bz?new Set(bz.candles.map(x=>x.t)).size:0,times:bz?.candles.map(x=>x.t),minBattleCandles:Config.get('strategies.BreakAndRetest').minBattleCandles};
});
run('pattern_neutral_candidate_precedence',()=>{
 const orch=new StrategyOrchestrator({mtfBaseTimeframe:'1m'}); const wrapper=orch.registeredStrategies.find(x=>x.name==='CandlePattern');
 const executable={name:'synthetic bullish',direction:'bullish',confidence:.8};
 return {alone:wrapper.evaluate({patterns:[executable]}),withHigherNeutral:wrapper.evaluate({patterns:[executable,{name:'synthetic neutral',direction:'neutral',confidence:.9}]})};
});
run('learned_short_wins_direction',()=>{
 const UM=typeof UMExport==='function'?UMExport:UMExport.UnifiedPatternMemory;
 const mem=new UM(); clearInterval(mem._saveTimer);
 const features=[.4,-.2,-1,.01,.1,.2,.3,-.8,0];
 const scope={symbol:'SYNTH',brokerId:'synthetic',accountId:'fixture',accountIdSource:'fixture',assetClass:'stocks',executionMode:'paper',timeframe:'15m'};
 const before=Object.keys(mem.patterns).length;
 for(let i=0;i<10;i++) mem.recordOutcome(features,{...scope,pnl:1,pnlPercent:1,holdTimeMs:60000,exitReason:'take_profit',strategy:'SyntheticShortStrategy',direction:'short'});
 return {startingPatternCount:before,query:mem.evaluatePattern(features,scope),stored:Object.values(mem.patterns).map(p=>({scopeKey:p.scopeKey,wins:p.wins,losses:p.losses,outcome:p.outcomes[0]}))};
});
run('engine_supertrend_reversal',()=>{
 const config={...Config.get('indicators.engine'),symbol:'SYNTH',tf:'15m'};const e=new IndicatorEngine(config);
 const closes=[...Array.from({length:40},(_,i)=>100+i*.5),...Array(10).fill(110)];const rows=[];
 closes.forEach((c,i)=>{e.updateCandle({t:Date.UTC(2026,0,1)+i*900000,o:c,h:c+.2,l:c-.2,c,v:1000});if(i>=39)rows.push({i,c,...e.state.superTrend});});
 return {rows};
});
run('engine_pivots_after_retention',()=>{
 const config={...Config.get('indicators.engine'),symbol:'SYNTH',tf:'15m',maxCandles:32};const e=new IndicatorEngine(config);
 for(let i=0;i<80;i++){const c=100+Math.sin(i*Math.PI/4)*5+i*.1;e.updateCandle({t:Date.UTC(2026,0,1)+i*900000,o:c,h:c+.2,l:c-.2,c,v:1000});}
 return {syntheticRetention:32,lastCandle:e.candles.at(-1).t,pivots:e.pivots};
});
