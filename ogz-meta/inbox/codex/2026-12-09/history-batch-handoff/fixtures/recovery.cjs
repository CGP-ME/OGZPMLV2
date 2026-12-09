'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { make, candle, input, digest, phase, baseline, hash, now } = require('./handoff.cjs');
const owner = make('1m', true);
const rows = Array.from({length:5001}, (_,i) => ({...candle(i,'1m'),
  historyOrigin:'broker_native', historyObservedAt:now-1000}));
for (const row of rows) owner.processor.processNewCandle(row,{persist:false});
const before = owner.context.indicatorEngine.getSnapshot();
const rootBefore = owner.ctx.indicatorEngine.getSnapshot();
const prefix = owner.context.indicatorEngine._previousCandleCheckpoint;
const prefixTime = prefix.candles.at(-1).t;
const active = new Set(owner.context.priceHistory.map(c=>c.t));
const oldNative = owner.context.retainedHistory.filter(c=>!active.has(c.t) && c.historyOnly===false);
const beforeCheckpoint = oldNative.filter(c=>c.t<=prefixTime);
assert.ok(beforeCheckpoint.length>0,'actual native ingress retains strategy rows older than the indicator checkpoint');
let signalCalls=0;
const ingest=owner.ctx.strategyOrchestrator.ingestMarketCandle;
owner.ctx.strategyOrchestrator.ingestMarketCandle=(...args)=>{signalCalls++;return ingest(...args);};
const history=rows.map((c,i)=>({...c,historyOrigin:'broker_rest',historyObservedAt:now,
  historyOnly:i<rows.length-250}));
const result=owner.processor.processHistoricalCandles(history,{persist:false,source:'fixture_recovery'});
const indicatorsUnchanged=digest(before)===digest(owner.context.indicatorEngine.getSnapshot());
const rootUnchanged=digest(rootBefore)===digest(owner.ctx.indicatorEngine.getSnapshot());
const acceptedAsNew=result.filter(r=>r.acceptedAsNew).length;
if (phase==='candidate1') {
  assert.equal(indicatorsUnchanged,false,'independent finding reproduced on rejected tree');
  assert.ok(signalCalls>250);
  assert.ok(acceptedAsNew>0);
} else {
  assert.equal(indicatorsUnchanged,true);
  assert.equal(rootUnchanged,true);
  assert.equal(signalCalls,250);
  assert.equal(acceptedAsNew,0);
  assert.deepEqual(owner.context.priceHistory.map(input),rows.slice(-250).map(input));
  const expected=owner.context.indicatorEngine.getSnapshot();
  owner.processor.processHistoricalCandles(history,{persist:false,source:'fixture_repeat_recovery'});
  assert.deepEqual(owner.context.indicatorEngine.getSnapshot(),expected);
}
console.log('HISTORY_RECOVERY_RESULT '+JSON.stringify({phase,nativeRows:rows.length,
  indicatorCapacity:owner.context.indicatorEngine.config.maxCandles,retainedOldNative:oldNative.length,
  retainedBeforeCheckpoint:beforeCheckpoint.length,signalCalls,acceptedAsNew,indicatorsUnchanged,rootUnchanged,
  source:Object.fromEntries(Object.keys(baseline).map(f=>[f,hash(fs.readFileSync(f))])),
  limits:'Real native processor, strategy retention, indicator checkpoints and historical handoff; synthetic candles and account, no orders or broker calls.'}));
