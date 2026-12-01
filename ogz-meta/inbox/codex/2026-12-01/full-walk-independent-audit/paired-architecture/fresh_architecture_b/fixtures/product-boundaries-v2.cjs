'use strict';
// Research fixture v2; fixes the fixture parser-to-processor call. Run only through scripts/test-isolated.py.
// Actual production source is evaluated unchanged; dependencies below are explicit fakes.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert/strict');
const crypto = require('crypto');
const { createRequire } = require('module');
const root = process.cwd();
const scratch = fs.mkdtempSync('/tmp/architecture-b-');
const observations = [];
function source(file) {
  const text = fs.readFileSync(path.join(root, file), 'utf8');
  console.log(JSON.stringify({ source: file, sha256: crypto.createHash('sha256').update(text).digest('hex') }));
  return text;
}
function evaluateModule(file, mocks) {
  const actualRequire = createRequire(path.join(root, file));
  const module = { exports: {} };
  const sandbox = { module, exports: module.exports, require: id => {
    if (Object.hasOwn(mocks, id)) return mocks[id];
    return actualRequire(id);
  }, console, process, Buffer, setInterval, clearInterval, setTimeout, clearTimeout, structuredClone, __dirname: path.dirname(path.join(root,file)) };
  vm.runInNewContext(source(file), sandbox, { filename: file });
  return module.exports;
}
async function patternBankRead() {
  // Fake ConfigLoader supplies canonical numeric policy plus synthetic runtime identity/path.
  // PatternScope and all UnifiedPatternMemory methods are actual source; disk is sandbox-only.
  const settings = JSON.parse(fs.readFileSync('config/settings.json','utf8'));
  const internals = JSON.parse(fs.readFileSync('config/internals.json','utf8'));
  const policy = settings.patternMemory;
  const lookup = (obj, key) => key.split('.').reduce((v,k) => v?.[k],obj);
  const config = { getSection: key => settings[key], load: () => ({ config: {
    mode: { execution: 'backtest' }, execution: { tradingPair: 'TSLA', assetClass: 'stocks' }, paths: { dataDir: scratch }
  }}), get: key => key === 'mode.backtest' ? true : key.startsWith('internals.') ? lookup(internals,key.slice(10)) : lookup(settings,key) };
  const { UnifiedPatternMemory } = evaluateModule('core/UnifiedPatternMemory.js', { '../foundation/ConfigLoader': config });
  const scope = { symbol: 'TSLA', brokerId: 'alpaca', accountId: 'backtest', accountIdSource: 'backtest', assetClass: 'stocks', executionMode: 'backtest', timeframe: '15m' };
  const features = [0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9];
  const first = new UnifiedPatternMemory();
  assert.equal(first.config.persistToDisk,false);
  assert.equal(first.getConfidence(features,scope),null);
  for (let i=0;i<policy.minSamples;i++) assert.equal(first.recordOutcome(features,{ ...scope, pnl: 10, pnlPercent: 1, holdTimeMs: 60000, exitReason:'fixture',strategy:'synthetic' }),true);
  // A prior harvested bank, constructed solely from synthetic outcomes, is placed in reuse directory.
  fs.writeFileSync(first.storagePath,JSON.stringify({version:2,patterns:first.patterns,stats:first.stats}));
  const second = new UnifiedPatternMemory();
  const learned = second.getConfidence(features,scope);
  assert.equal(second.config.persistToDisk,false);
  assert.equal(learned.source,'learned_success');
  observations.push({ check:'backtest_bank_read', persistenceEnabled:false, source:learned.source,confidence:learned.confidence, loadedPatterns:Object.keys(second.patterns).length, syntheticOutcomeCount:policy.minSamples });
  await first.cleanup(); await second.cleanup();
}
function relayControl() {
  // Evaluate the complete actual message handler, without starting HTTP/WS/provider services.
  const text = source('ogzprime-ssl-server.js');
  const start=text.indexOf("  ws.on('message', (message) => {");
  const end=text.indexOf('  // Handle disconnection',start);
  assert(start>=0 && end>start);
  let handler;
  const replies=[]; const sent=[]; const errors=[];
  const ws={authenticated:true,clientType:'dashboard',readyState:1,on:(event,fn)=>{assert.equal(event,'message');handler=fn;},send:x=>replies.push(JSON.parse(x))};
  const bot={authenticated:true,botAuthenticated:true,clientType:'bot',readyState:1,connectionId:'synthetic-owner',send:x=>sent.push(JSON.parse(x))};
  const sandbox={ws,wss:{clients:new Set([ws,bot])},WebSocket:{OPEN:1},connectionId:'synthetic-dashboard',console:{log(){},error:(...a)=>errors.push(a.join(' '))},Date,JSON,Buffer};
  vm.runInNewContext(text.slice(start,end),sandbox,{filename:'ogzprime-ssl-server.js:1886-2225'});
  handler(Buffer.from(JSON.stringify({type:'command',command:'pause_trading'})));
  handler(Buffer.from(JSON.stringify({type:'command',command:'resume_trading'})));
  assert.equal(sent.length,0); assert.equal(errors.length,0);
  const controlCount=sent.length;
  handler(Buffer.from(JSON.stringify({type:'get_settings',requestId:'fixture-control'})));
  assert.equal(sent.length,1); assert.equal(sent[0].type,'get_settings'); assert.equal(errors.length,0);
  observations.push({check:'relay_pause_resume',commandMessagesForwarded:controlCount,settingsPositiveControlForwarded:sent.length,commandReplies:replies.length,errors});
}
function csvInput() {
  // All parser/normalizer/metric functions are actual browser code; no DOM/server is started.
  const text=source('public/command-center.html');
  const start=text.indexOf('    function detectFormat(');
  const end=text.indexOf('    // Render functions',start);
  assert(start>=0 && end>start);
  const sandbox={C:{green:'green',red:'red',gold:'gold',textDim:'gray'}};
  vm.runInNewContext(text.slice(start,end),sandbox,{filename:'public/command-center.html:167-390'});
  const csv='timestamp,open,high,low,close,volume\n2026-01-02T14:30:00Z,100,112,98,110,500\n2026-01-02T14:45:00Z,110,122,108,120,600';
  const result=sandbox.processData(sandbox.parseCSV(csv));
  assert.equal(result.summary.totalTrades,2); assert.equal(result.summary.netPnL,0); assert.equal(result.summary.startBalance,10000);
  observations.push({check:'ohlcv_csv',source:result.source,summary:result.summary,trades:result.trades});
}
async function terminalBacktest() {
  // Actual BacktestRunner class and control flow. Fake one already-open scoped position;
  // fake StateManager.closePosition returns confirmed success and tracks synthetic PnL.
  // Fake ingestion/strategy/recorder/provider/trace/output-path dependencies are deliberate.
  const trade={orderId:'synthetic-trade',direction:'long',entryPrice:100,sizeUsd:100,remainingOrderQuantity:1,entryOrderQuantity:1,entryOrderQuantityUnit:'shares',remainingOrderQuantityUnit:'shares',entryTime:1798871400000,strategy:'synthetic',entryStrategy:'synthetic',symbol:'TSLA',brokerId:'alpaca',accountId:'backtest',accountIdSource:'backtest',assetClass:'stocks',executionMode:'backtest',timeframe:'15m',scopeKey:'backtest:alpaca:backtest:stocks:TSLA:15m',scopeKeyVersion:2};
  const dataFile=path.join(scratch,'TSLA-15m.json');
  fs.writeFileSync(dataFile,JSON.stringify([{timestamp:1798871400000,open:100,high:112,low:98,close:110,volume:500}]));
  const closed=[]; let syntheticRealized=0; let report;
  const state={getAllTrades:()=>[trade],closePosition:async(price,flag,size,options)=>{closed.push({price,options});syntheticRealized+=price-trade.entryPrice;return {success:true};}};
  const config={'backtest.candleDataFile':dataFile,'misc.subscriptionTier':'pro','pipeline.directionFilter':'both'};
  const Runner=evaluateModule('core/BacktestRunner.js',{
    './StateManager':{getInstance:()=>state},
    '../foundation/ConfigLoader':{get:key=>config[key],getReceipt:()=>({synthetic:true})},
    './TraceSpine':{createTraceId:()=> 'synthetic-trace',emitTrace(){},subscribeTrace:()=>()=>{}},
    '../foundation/ohlc-normalize':{toTimestampMs:value=>Number(value)},
    './BacktestRecorder':{validateTradeScope(){}},
    './DataFileInstrument':{resolveInstrumentFromDataFile:()=>({tradingPair:'TSLA',candleTimeframe:'15m'}),deriveReportAssetSlugFromDataFile:()=> 'tsla'},
    './AssetRegistry':{normalizeAssetSymbol:value=>value},
    './DecisionLedgerLogger':{flush(){}},
    './OutputPaths':{getRunDir:()=>scratch},
    './AtomicWrite':{writeJsonAtomic:(filename,value)=>{report=JSON.parse(JSON.stringify(value));}}
  });
  const recorder={trades:[],startingBalance:10000,getSummary:()=>({totalTrades:0}),printSummary(){},exportCSV(){}};
  const ctx={symbol:'TSLA',timeframe:'15m',runtimeConfig:{execution:{broker:'alpaca',assetClass:'stocks'},mode:{execution:'backtest'},paths:{backtestOutputDir:scratch},backtest:{reportTag:'synthetic',candleDataFile:dataFile}},handleMarketData:()=>({acceptedAsNew:true}),runTradingCycle:async()=>{},backtestRecorder:recorder,__dirname:root};
  const result=await new Runner(ctx).loadHistoricalDataAndBacktest();
  assert.equal(result.success,true); assert.equal(closed.length,1); assert.equal(syntheticRealized,10);
  assert.equal(report.windowEndPositions.length,1); assert.equal(report.metrics.totalTrades,0); assert.equal(report.summary.totalPnL,0);
  observations.push({check:'terminal_backtest_close',result,closeCalls:closed,syntheticRealized,summary:report.summary,metrics:report.metrics,windowEndPositions:report.windowEndPositions});
}
(async()=>{
  await patternBankRead(); relayControl(); csvInput(); await terminalBacktest();
  console.log('FIXTURE_OBSERVATIONS_BEGIN');
  console.log(JSON.stringify({fixture:'product-boundaries-v2',observations},null,2));
  console.log('FIXTURE_OBSERVATIONS_END');
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
