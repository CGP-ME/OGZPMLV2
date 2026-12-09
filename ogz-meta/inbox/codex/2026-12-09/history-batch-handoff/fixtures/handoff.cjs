'use strict';
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const phase = process.argv[2];
const baseline = JSON.parse(fs.readFileSync(0, 'utf8'));
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
for (const [file, blob] of Object.entries(baseline)) {
  assert.equal(hash(blob.source), blob.sha256);
  fs.writeFileSync(file, blob.source);
}
const env = path.join(__dirname, 'synthetic.env');
fs.writeFileSync(env, 'ALPACA_API_KEY=fixture\nALPACA_API_SECRET=fixture\nKRAKEN_API_KEY=fixture\nKRAKEN_API_SECRET=fixture\nWEBSOCKET_AUTH_TOKEN=fixture\n');
process.env.PROFILE = 'paper';
process.env.DOTENV_CONFIG_PATH = env;
const Config = require(process.cwd() + '/foundation/ConfigLoader');
Config.load({ role: 'bot', silent: true });
const { CandleStore } = require(process.cwd() + '/core/CandleStore');
const IndicatorEngine = require(process.cwd() + '/core/indicators/IndicatorEngine');
const CandleProcessor = require(process.cwd() + '/core/CandleProcessor');
const { SymbolTradingContext } = require(process.cwd() + '/core/SymbolTradingContext');
const Mtf = require(process.cwd() + '/modules/MultiTimeframeAdapter');
const SmartMoneySweep = require(process.cwd() + '/modules/SmartMoneySweep');
const LiquiditySweepDetector = require(process.cwd() + '/modules/LiquiditySweepDetector');
const now = Date.parse('2026-12-08T18:55:00Z');
Date.now = () => now;
const engineConfig = tf => ({ ...Config.get('indicators.engine'),
  ...Config.get('internals.indicators.engine'), symbol: 'TSLA', tf });
const scope = { symbol: 'TSLA', timeframe: '5m', brokerId: 'alpaca', accountId: 'synthetic-paper',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper' };
function candle(i, tf = '5m', change = 0) {
  const interval = tf === '1m' ? 60000 : 300000;
  const t = now - (9000 - i) * interval;
  const c = 100 + Math.sin(i / 7) * 2 + i / 1000 + change;
  return { ...scope, timeframe: tf, t, etime: t + interval, o: c - 0.1, h: c + 0.3,
    l: c - 0.4, c, v: 1000 + i, historyOrigin: 'broker_rest', historyObservedAt: now - 1000,
    historyComplete: true, traceId: 'fixture-' + tf + '-' + i };
}
function input(c) { return { t:c.t, o:c.o, h:c.h, l:c.l, c:c.c, v:c.v }; }
function canonical(x) {
  if (typeof x === 'function') return '[function]';
  if (x instanceof Map) return [...x].map(([k,v]) => [canonical(k), canonical(v)]);
  if (x instanceof Set) return [...x].map(canonical);
  if (Array.isArray(x)) return x.map(canonical);
  if (x && typeof x === 'object') return Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]));
  return x;
}
const digest = x => hash(JSON.stringify(canonical(x)));
let count = null;
for (const [klass, method, key] of [[IndicatorEngine,'_applyCandle','indicatorApplications'],
  [IndicatorEngine,'_replayRetainedCandles','indicatorReplays'], [CandleStore,'_selectRetained','retentionSelections']]) {
  const original = klass.prototype[method];
  klass.prototype[method] = function(...args) {
    if (count) count[key]++;
    return original.apply(this,args);
  };
}
function make(tf = '5m', extended = false) {
  const sms = new SmartMoneySweep(() => Config.get('strategies.SmartMoneySweep'));
  const store = new CandleStore({ maxCandles: 250,
    historyRequirements: extended ? frame => [sms.getHistoryRequirement(frame)] : () => [] });
  const contextOptions = {
    timeframe: tf, indicatorConfig: engineConfig(tf),
    emaCrossoverConfigProvider: () => ({ ...Config.get('strategies.EMASMACrossover'), ...Config.get('strategyBehavior.emaCrossover') }),
    maDynamicSRConfig: Config.get('strategies.MADynamicSR'),
    maDynamicSRConfigProvider: () => Config.get('strategies.MADynamicSR'),
    volumeProfileConfigProvider: () => Config.get('strategies.VolumeProfile'),
  };
  const context = new SymbolTradingContext('TSLA', store, contextOptions);
  const root = new SymbolTradingContext('TSLA', store, contextOptions);
  const liquidityConfig = () => ({ ...Config.get('strategies.LiquiditySweep'),
    verbose: Config.get('internals.observability.backtestVerbose') === true });
  const mtf = new Mtf({ baseTimeframe: '1m', activeTimeframes: Config.get('orchestrator.mtfTimeframes'),
    ...Config.get('orchestrator.mtfConfluenceService'), maxCandlesByTimeframe: Config.get('internals.multiTimeframe.maxCandlesByTimeframe') });
  const ctx = { tradingPair:'TSLA', candleTimeframe:tf, priceHistory:[], _candleStore:store,
    indicatorEngine: root.indicatorEngine, emaCrossover:root.emaCrossover, maDynamicSR:root.maDynamicSR,
    volumeProfile:root.volumeProfile,
    liquiditySweep:new LiquiditySweepDetector(liquidityConfig(),liquidityConfig,tf==='1m'?60000:300000),
    candleSaveCounter:0,
    getSymbolTimeframeContext: (symbol, frame) => { assert.equal(symbol,'TSLA');assert.equal(frame,tf);return context; },
    strategyOrchestrator: { ingestMarketCandle: (symbol,c) => { assert.equal(symbol,'TSLA'); mtf.ingestCandle(c,c.timeframe); } },
    config: { dataFeed: Config.get('dataFeed') }, saveCandleHistory: () => { ctx.saves++; }, saves:0 };
  return {ctx, context, mtf, store, processor:new CandleProcessor(ctx), sms};
}
function publish(owner, rows, options = {}) {
  if (phase === 'before') return rows.map(c => ({candle:c,
    acceptedAsNew:owner.processor.processNewCandle({...c},{persist:false,...options,retainOnly:options.retainOnly===true||c.historyOnly===true})}));
  return owner.processor.processHistoricalCandles(rows.map(c=>({...c})),{persist:false,...options});
}
function state(owner) {
  return {
    working: owner.context.priceHistory.map(input), retained:owner.context.retainedHistory.map(c=>({...input(c),historyOnly:c.historyOnly})),
    frame:owner.context.indicatorEngine.getSnapshot(), root:owner.ctx.indicatorEngine.getSnapshot(),
    render:owner.context.indicatorEngine.getRenderPacket({maxPoints:250}),
    emaSignal:owner.context.emaCrossoverSignal, maSignal:owner.context.maDynamicSRSignal,
    volumeProfile:owner.context.volumeProfile.getProfile(),
    rootEmaSignal:owner.ctx.emaCrossoverSignal,rootMaSignal:owner.ctx.maDynamicSRSignal,
    rootVolumeProfile:owner.ctx.volumeProfile.getProfile(),rootLiquiditySignal:owner.ctx.liquiditySweepSignal,
    mtfCandles:[...owner.mtf.candles].map(([tf,rows])=>[tf,rows.map(input)]), mtfIndicators:[...owner.mtf.indicators],
  };
}
async function main() {
  const results=[];
  for (const [name,tf,size,natives,extended] of [
    ['cold','5m',250,0,false], ['two_native_then_history','5m',250,2,false],
    ['native_tail_outside_history','5m',250,2,false],
    ['extended_native_history','1m',8640,2,true],
  ]) {
    const owner=make(tf,extended);
    const rows=Array.from({length:size},(_,i)=>({...candle(i,tf),historyOnly:i<size-250}));
    const nativeRows = name === 'native_tail_outside_history' ? [candle(size,tf),candle(size+1,tf)]
      : natives ? rows.slice(-natives) : [];
    for (const c of nativeRows) owner.processor.processNewCandle({...c,historyOrigin:'broker_native',historyObservedAt:now-1000},{persist:false});
    count={indicatorApplications:0,indicatorReplays:0,retentionSelections:0};
    const begin=performance.now(); let callbackDelayMs;
    const callback=new Promise(resolve=>setImmediate(()=>{callbackDelayMs=performance.now()-begin;resolve();}));
    const applied=publish(owner,rows,{source:'fixture_history'});
    const elapsedMs=performance.now()-begin; const work={...count}; count=null;await callback;
    const snapshot=state(owner);
    const reference=new IndicatorEngine(engineConfig(tf));
    const expectedRows = [...new Map([...rows.slice(-250),...nativeRows].map(c=>[c.t,c])).values()].sort((a,b)=>a.t-b.t);
    expectedRows.forEach(c=>reference.updateCandle(input(c)));
    assert.deepEqual(owner.context.indicatorEngine.getSnapshot(),reference.getSnapshot(),name+' chronological indicator state');
    assert.equal(owner.context.priceHistory.length,250);
    const after=[];
    const next = name === 'native_tail_outside_history' ? size+2 : size;
    for(const c of [candle(next-1,tf,0.2),candle(next,tf),candle(next,tf,0.4)]) {
      owner.processor.processNewCandle(c,{persist:false});reference.updateCandle(input(c));
      assert.deepEqual(owner.context.indicatorEngine.getSnapshot(),reference.getSnapshot(),name+' subsequent native');
      after.push(state(owner));
    }
    results.push({name,rows:size,natives,elapsedMs,callbackDelayMs,work,newRows:applied.filter(r=>r.acceptedAsNew).length,
      outputHashes:Object.fromEntries(Object.entries(snapshot).map(([k,v])=>[k,digest(v)])),
      subsequentHashes:after.map(s=>Object.fromEntries(Object.entries(s).map(([k,v])=>[k,digest(v)]))),
      chronologicalIndicatorEquality:true});
  }
  // Recovery must preserve accumulators that precede the current retained chunk.
  const engine=new IndicatorEngine({...engineConfig('5m'),maxCandles:32});
  const sequential=new IndicatorEngine({...engineConfig('5m'),maxCandles:32});
  const all=Array.from({length:120},(_,i)=>input(candle(i)));
  for(let i=0;i<all.length;i++) if(i!==110&&i!==111) {engine.updateCandle(all[i]);sequential.updateCandle(all[i]);}
  const repair=[all[110],all[111],{...all[118],c:all[118].c+0.05}];
  if(phase==='before')repair.forEach(c=>engine.updateCandle(c));else engine.updateCandles(repair);
  repair.forEach(c=>sequential.updateCandle(c));
  assert.deepEqual(engine.getSnapshot(),sequential.getSnapshot(),'retained checkpoint recovery');
  for(const c of [input(candle(120)),input(candle(120,'5m',0.1)),input(candle(121))]) {
    engine.updateCandle(c);sequential.updateCandle(c);assert.deepEqual(engine.getSnapshot(),sequential.getSnapshot());
  }
  results.push({name:'populated_checkpoint_recovery',capacity:32,initialRows:118,repairedRows:3,subsequentRows:3,equal:true});
  // The source handoff must keep a later native observation from a pending REST snapshot.
  const owner=make();const rows=Array.from({length:250},(_,i)=>candle(i));
  const native={...candle(249,'5m',1),historyOrigin:'broker_native',historyObservedAt:now};
  owner.processor.processNewCandle(native,{persist:false});
  const applied=publish(owner,rows,{source:'fixture_pending_rest'});
  const stored=owner.context.priceHistory.at(-1);
  if(phase!=='before') {
    assert.equal(stored.c,native.c);assert.equal(stored.historyOrigin,'broker_native');
    assert.equal(applied.at(-1).disposition,'newer_observation_retained');
    const reference=new IndicatorEngine(engineConfig('5m'));
    [...rows.slice(0,-1),native].forEach(c=>reference.updateCandle(input(c)));
    assert.deepEqual(owner.context.indicatorEngine.getSnapshot(),reference.getSnapshot());
    const beforeRepeat=owner.context.indicatorEngine.getSnapshot();
    publish(owner,rows,{source:'fixture_repeat_history'});
    assert.deepEqual(owner.context.indicatorEngine.getSnapshot(),beforeRepeat);
    assert.equal(owner.context.priceHistory.at(-1).c,native.c);
  }
  results.push({name:'newer_native_observation',expectedClose:native.c,actualClose:stored.c,
    preserved:stored.c===native.c,disposition:applied.at(-1).disposition||null});
  console.log('HISTORY_HANDOFF_RESULT '+JSON.stringify({phase,source:Object.fromEntries(Object.keys(baseline).map(f=>[f,hash(fs.readFileSync(f))])),results,
    limits:'Actual store, processor, engines, per-frame EMA/MA/volume and MTF modules with synthetic candles; runner, broker, orders, native transport and live activation are separate verification.'}));
}
module.exports = { make, candle, input, state, digest, Config, IndicatorEngine, phase, baseline, hash, now };
if (require.main === module) main().catch(error=>{console.error(error.stack);process.exitCode=1;});
