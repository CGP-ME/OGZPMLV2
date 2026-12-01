'use strict';
// Bounded construction/execution observation, not a parity or profitability test.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = process.cwd();
const Runtime = require(path.join(root, 'pine-transpiler/core/PineRuntime'));
const Scanner = require(path.join(root, 'pine-transpiler/core/PineFeatureScanner'));
const rows = JSON.parse(fs.readFileSync(path.join(__dirname, 'corpus-source-v1.json'), 'utf8'));
const barCount = 550;
const candles = Array.from({length:barCount}, (_, i) => {
  const close = 100 + Math.sin(i / 9) * 8 + Math.cos(i / 23) * 3 + i / 100;
  const open = close + Math.cos(i / 3) * 1.2;
  return {timestamp: Date.UTC(2026, 0, 2, 14, 30) + i * 60000,
    open, high:Math.max(open,close)+2, low:Math.min(open,close)-2, close, volume:1000 + i % 40};
});
console.log(JSON.stringify({kind:'scope',scripts:rows.length,barCount,
  feed:'synthetic continuous 1-minute full-field OHLCV; includes overnight; no real market data',
  hostContext:{symbol:'SYNTH',tickerid:'TEST:SYNTH',timeframe:'1m',mintick:0.01},stubs:[]}));
function err(e) {return {name:e.name,code:e.code || null,message:e.message,unsupported:e.unsupported || null};}
for (const row of rows) {
  const actual = crypto.createHash('sha256').update(row.source).digest('hex');
  if(actual!==row.sha256) throw new Error('Fixture identity mismatch');
  const result = {path:row.path,sha256:actual};
  try {result.scanner = new Scanner().assertImportable(row.source);} catch(e) {result.scannerError=err(e);}
  let runtime;
  try { runtime=new Runtime(row.source,{symbol:'SYNTH',tickerid:'TEST:SYNTH',timeframe:'1m',mintick:0.01});result.load='accepted'; }
  catch(e) {result.load='refused-or-error';result.loadError=err(e);console.log(JSON.stringify(result));continue;}
  result.evaluated=0; result.directionCounts={};result.unavailable=0;result.firstDirections=[];
  for (let i=0;i<candles.length;i++) {
    try {
      const signal=runtime.evaluate(candles[i]);result.evaluated++;
      if(signal?.status==='unavailable') result.unavailable++;
      if(signal?.direction){result.directionCounts[signal.direction]=(result.directionCounts[signal.direction]||0)+1;
        if(result.firstDirections.length<8) result.firstDirections.push({i,signal});}
    } catch(e){ result.firstEvaluationError={i,...err(e)};break; }
  }
  result.finalState=Object.fromEntries(Object.entries(runtime.state).filter(([k,v])=>
    typeof v==='number'||typeof v==='boolean'||v===null||v===undefined));
  result.finalBridge={positionSize:runtime.bridge?.positionSize,positionAvgPrice:runtime.bridge?.positionAvgPrice};
  console.log(JSON.stringify(result,(_,v)=>typeof v==='number'&&!Number.isFinite(v)?String(v):v));
}
try { require(path.join(root,'pine-transpiler/modules/SmartMoneySweep-v4.js'));console.log(JSON.stringify({generatedModule:'loaded'})); }
catch(e){console.log(JSON.stringify({generatedModule:'failed',error:err(e)}));}
