'use strict';
// Synthetic, bounded inspection. Run only through scripts/test-isolated.py.
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs');
const fs = require('fs');
const ConfigLoader = require(root + '/foundation/ConfigLoader');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = '/tmp/decision-fixture.env';
fs.writeFileSync(process.env.DOTENV_CONFIG_PATH, 'ALPACA_API_KEY=synthetic-fixture-key\nALPACA_API_SECRET=synthetic-fixture-secret\nKRAKEN_API_KEY=synthetic-fixture-key\nKRAKEN_API_SECRET=synthetic-fixture-secret\nWEBSOCKET_AUTH_TOKEN=synthetic-fixture-dashboard-token\n');
const loaded = ConfigLoader.load({ silent: true });
function emit(name, result) { console.log('OBSERVATION ' + JSON.stringify({name, result})); }
function run(name, fn) { try { emit(name, fn()); } catch (error) { emit(name, {error: error.stack}); process.exitCode = 1; } }
run('resolved_paper_configuration', () => {
  const c=loaded.config;
  return {fingerprint:loaded.fingerprint, revisions:loaded.revisions, mode:c.mode,
    pipeline:c.pipeline, confidence:c.confidence, orchestrator:c.orchestrator,
    candleStore:c.internals.candleStore, strategyBehavior:c.strategyBehavior,
    strategies:c.strategies, exitContracts:c.exitContracts, entrySizing:loaded.entrySizing,
    pid:c.pid, patternRecognition:c.patternRecognition, patternMemory:c.patternMemory};
});
const {StrategyOrchestrator} = require(root + '/core/StrategyOrchestrator');
const {RegimeDetector} = require(root + '/core/RegimeDetector');
const SmartMoneySweep = require(root + '/modules/SmartMoneySweep');
const OpeningRangeBreakout = require(root + '/modules/OpeningRangeBreakout');
const OgzTpoExport = require(root + '/core/OgzTpoIntegration');
const candles = Array.from({length:250}, (_,i)=>({t:Date.UTC(2026,10,20,14,30)+i*900000,etime:Date.UTC(2026,10,20,14,45)+i*900000,o:99.9+i*.01,h:101+i*.01,l:99+i*.01,c:100+i*.01,v:1000,symbol:'SYNTH',timeframe:'15m',brokerId:'synthetic',accountId:'synthetic',accountIdSource:'fixture',assetClass:'stocks',executionMode:'paper'}));
const extras = {price:100,symbol:'SYNTH',timeframe:'15m'};
const indicators = {atr:1,volatility:1,trend:'uptrend',rsi:50};
function select(defs) {
  const orch = new StrategyOrchestrator({mtfBaseTimeframe:'1m'});
  // Inject candidate signals at the documented strategy/evaluate boundary;
  // ranking, qualification, confluence, exit construction and output remain production code.
  orch.strategies = defs.map(d=>({name:d.name,evaluate:()=>({...d.signal})}));
  orch.registeredStrategies = orch.strategies;
  return orch.evaluate(indicators, [], null, candles, {...extras, mtf:orch.captureDecisionMtf('SYNTH',candles.at(-1))});
}
run('tied_direction_candidates', () => {
  const defs=[{name:'EMASMACrossover',signal:{direction:'sell',confidence:.7,reason:'synthetic equal score'}},{name:'MADynamicSR',signal:{direction:'buy',confidence:.7,reason:'synthetic equal score'}},{name:'CandlePattern',signal:{direction:'buy',confidence:.7,reason:'synthetic equal score'}}];
  const a=select(defs), b=select([defs[1],defs[2],defs[0]]);
  return [a,b].map(r=>({winner:r.winnerStrategy,direction:r.direction,confidence:r.confidence,confluence:r.confluence,ranking:r.allResults.map(v=>({name:v.strategyName,confidence:v.confidence,rankingScore:v.rankingScore,attribution:v.decisionAttribution}))}));
});
run('canonical_regime_reaches_builtin', () => {
  const orch = new StrategyOrchestrator({mtfBaseTimeframe:'1m'});
  const detector = new RegimeDetector(ConfigLoader.get('regimeDetection'));
  const detected = detector.detect(indicators,candles.map((v,i)=>({...v,o:100+i*.2,h:100.4+i*.2,l:99.8+i*.2,c:100.2+i*.2})));
  const wrapper = orch.registeredStrategies.find(s=>s.name==='MarketRegime');
  const ctx={indicators:{trend:'uptrend'},regime:{currentRegime:detected.regime,confidence:detected.confidence}};
  return {detected, canonical:wrapper.evaluate(ctx), legacy:wrapper.evaluate({...ctx,regime:{currentRegime:'uptrend',confidence:1}})};
});
run('orb_producer_and_selection_output', () => {
  const orb = new OpeningRangeBreakout(()=>ConfigLoader.get('strategies.OpeningRangeBreakout'),()=>ConfigLoader.get('exitContracts.OpeningRangeBreakout'));
  orb.openingRange={high:100,low:99};
  const raw=orb._generateSignal({direction:'bullish',gapHigh:100.5,gapLow:100,midpoint:100.25,gapPercent:.5,firstCandleHigh:100,firstCandleLow:99},candles.at(-1));
  const result=select([{name:'OpeningRangeBreakout',signal:{direction:raw.direction,confidence:raw.confidence,reason:raw.reason,signalData:raw,exitContractHint:raw.exitContractHint,orderTypeHint:raw.orderType,limitPrice:raw.limitPrice}}]);
  return {raw, final:{action:result.action,winner:result.winnerStrategy,orderTypeHint:result.orderTypeHint??null,limitPrice:result.limitPrice??null,allResults:result.allResults,exitContract:result.exitContract}};
});
run('sms_session_clock', () => {
  const sms=new SmartMoneySweep(()=>ConfigLoader.get('strategies.SmartMoneySweep'));
  const dates=['2026-03-02T13:45:00Z','2026-03-02T20:30:00Z','2026-11-20T13:45:00Z','2026-11-20T20:30:00Z','2026-12-01T14:45:00Z'];
  return dates.map(s=>{const date=new Date(s);return {utc:s,eastern:new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',hour12:false}).format(date),inCash:sms._inCashSession(date),inValid:sms._inValidSession(date)};});
});
run('tpo_history_bound', () => {
  const Tpo=typeof OgzTpoExport==='function'?OgzTpoExport:OgzTpoExport.OgzTpoIntegration;
  const tpo=new Tpo(()=>ConfigLoader.get('strategies.OGZTPO'));
  for(let i=0;i<300;i++) tpo.update({...candles[i%candles.length],t:Date.UTC(2026,0,1)+i*900000,c:100+Math.sin(i/5),h:102,l:98},false);
  const lengths={};
  for(const [k,v] of Object.entries(tpo)){if(Array.isArray(v)) lengths[k]=v.length;else if(v&&typeof v==='object'){const a=Object.fromEntries(Object.entries(v).filter(([,x])=>Array.isArray(x)).map(([n,x])=>[n,x.length]));if(Object.keys(a).length)lengths[k]=a;}}
  return {maxHistory:tpo.config.maxHistory,lengths};
});
