'use strict';
// Explicit synthetic exit fills through the real Recorder and result consumers.
const fs = require('fs'), path = require('path'), vm = require('vm');
const assert = require('assert/strict'), Module = require('module');
require(path.resolve('test/helpers/require-isolation.cjs'))();
const {boot, inspect, reopen} = require('./browser-harness.cjs');
const before = process.argv[2] === 'before';
const scratch = fs.mkdtempSync('/tmp/position-counts-');
let Recorder;
if (before) {
  const filename = path.resolve('core/BacktestRecorder.js');
  const old = new Module(filename, module); old.filename = filename;
  old.paths = Module._nodeModulePaths(path.dirname(filename));
  old._compile(fs.readFileSync(path.join(__dirname,'before-recorder.cjs'),'utf8'),filename);
  Recorder = old.exports;
} else Recorder = require(path.resolve('core/BacktestRecorder.js'));
const recorder = new Recorder({startingBalance:10000});
const cases = [
  {id:'long-partials',direction:'long',legs:[[6,110],[2,105],[2,90]],fee:0.75},
  {id:'short-partials',direction:'short',legs:[[6,110],[2,95],[2,90]],fee:0.75},
  {id:'gross-win-net-loss',direction:'long',legs:[[10,100.1]],fee:0.75},
  {id:'breakeven',direction:'long',legs:[[10,100]],fee:0},
];
const scope = {symbol:'TEST',brokerId:'alpaca',accountId:'synthetic-account',assetClass:'stocks',
  executionMode:'paper',timeframe:'1m',scopeKey:'paper:alpaca:synthetic-account:stocks:TEST:1m'};
let serial=0;
for(const c of cases){
  let remaining=10;
  const entryTime=Date.UTC(2025,0,2,15,serial++);
  for(const [quantity,price] of c.legs){
    recorder.recordTrade({...scope,tradeId:c.id,direction:c.direction,
      action:c.direction==='long'?'SELL':'COVER',entryPrice:100,exitPrice:price,
      entryOrderQuantity:10,remainingOrderQuantityBeforeExit:remaining,exitOrderQuantity:quantity,
      closedOrderQuantity:quantity,quantityUnit:'shares',entryOrderQuantityUnit:'shares',
      remainingOrderQuantityUnit:'shares',exitOrderQuantityUnit:'shares',
      entryOrderFeeDollars:c.fee,exitFeeDollars:c.fee,isPartialClose:quantity<remaining,
      entryTime,exitTime:entryTime+60000*serial++,holdTimeMinutes:serial,
      confidence:0.5,strategyName:'CandlePattern',exitReason:quantity<remaining?'profit_tier':'manual_close'});
    remaining-=quantity;
  }
}
const summary=recorder.getSummary();
assert.equal(recorder.trades.length,8);
assert(Math.abs(summary.netPnlDollars-13.5)<1e-9);
assert(Math.abs(summary.totalFeesPaid-7.5)<1e-9);
recorder.exportCSV(path.join(scratch,'partials.csv'));
const csv=fs.readFileSync(path.join(scratch,'partials.csv'),'utf8');
const html=fs.readFileSync(before?path.join(__dirname,'before.html'):'public/command-center.html','utf8');
const inline=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
const script=(before?'':fs.readFileSync('public/js/position-results.js','utf8')+'\n')+inline;
const browser=boot(script);
browser.context.file={name:'partials.csv',csv};
new vm.Script('handleFile(file)').runInContext(browser.context);
const shown=inspect(browser), key=[...browser.values.keys()].find(k=>k.startsWith('run:'));
assert(shown.data,shown.formatInfoText);
const restored=reopen(script,[...browser.values.entries()],key);
assert.equal(JSON.stringify(shown.data.summary),JSON.stringify(restored.data.summary));
const evidence={source:before?'ca0ac40a':'working-source',summary,csv,
  browser:{summary:shown.data.summary,exitRows:shown.data.trades.length,
    metricsHtml:shown.metricsHtml,analysisHtml:shown.analysisHtml,reopenMatches:true},checks:[]};
if(before){
  assert.equal(summary.totalTrades,8);assert.equal(summary.winners,4);
  assert.equal(shown.data.summary.totalTrades,8);
}else{
  const {collectPositionResults}=require(path.resolve('public/js/position-results'));
  const {validatePositionResults}=require(path.resolve('tools/campaign-integrity'));
  const {tryReadReport}=require(path.resolve('tools/matrix-sweep'));
  const {summarizeTrades}=require(path.resolve('tools/strategy-lab'));
  const {harvest,harvestAcceptedReports}=require(path.resolve('tools/harvest-pattern-pack'));
  assert.equal(summary.totalTrades,4);assert.equal(summary.totalExitEvents,8);
  assert.equal(summary.winners,1);assert.equal(summary.losers,2);assert.equal(summary.breakeven,1);
  assert.equal(Number(summary.winRate),25);
  assert.equal(shown.data.summary.totalTrades,4);assert.equal(shown.data.summary.totalExitEvents,8);
  assert.equal(shown.data.summary.winners,1);assert.equal(shown.data.summary.losers,2);
  assert.equal(shown.data.summary.breakeven,1);assert.equal(shown.data.summary.winRate,25);
  assert.equal(shown.data.positionTrades.length,4);assert.equal(shown.data.trades.length,8);
  assert(Math.abs(shown.data.summary.totalFees-7.5)<1e-9);assert(Math.abs(shown.data.summary.netPnL-13.5)<1e-9);
  const positions=collectPositionResults(recorder.trades);
  assert.equal(positions.errors.length,0);assert.equal(positions.pending.length,0);
  for(const [i,net] of [47,-33,-0.5,0].entries())assert(Math.abs(positions.completed[i].netPnlDollars-net)<1e-9);
  evidence.checks.push('four completed positions from eight preserved exit events; fees/net/counts agree across Recorder and actual page');
  const report={summary:{...summary,initialBalance:10000,totalPnL:summary.netPnlDollars,executionComplete:true},
    metrics:{totalTrades:4,totalExitEvents:8,winRate:0.25},trades:recorder.trades};
  const reportDir=path.join(scratch,'reports');fs.mkdirSync(reportDir);
  const reportPath=path.join(reportDir,'report-counts.json');
  fs.writeFileSync(reportPath,JSON.stringify(report));
  assert.equal(validatePositionResults(report).ok,true);
  assert.equal(validatePositionResults({...report,summary:{...report.summary,totalTrades:8}}).ok,false);
  const parsed=tryReadReport(scratch,'counts',reportDir);
  assert.equal(parsed.error,undefined);assert.equal(parsed.trades,4);assert.equal(parsed.winRate,25);
  assert.equal(parsed.dimensionAgg.reduce((n,s)=>n+s.count,0),4);
  assert.equal(parsed.dimensionAgg.reduce((n,s)=>n+s.wins,0),1);
  const lab=summarizeTrades(positions.completed);
  assert.equal(lab.totalTrades,4);assert.equal(lab.wins,1);assert.equal(lab.losses,2);
  assert(Math.abs(lab.fees-7.5)<1e-9);assert(Math.abs(lab.netPnl-13.5)<1e-9);
  const options={minTrades:1,boostThreshold:0.55,penaltyThreshold:0.4};
  const harvested=harvest(reportDir,path.join(scratch,'manual','pack.json'),options);
  assert.equal(harvested.status,'completed');assert.equal(harvested.totalTrades,4);
  const accepted=harvestAcceptedReports([{...parsed,reportPath}],path.join(scratch,'accepted','pack.json'),options);
  assert.equal(accepted.totalTrades,4);
  evidence.consumers={matrix:{trades:parsed.trades,winRate:parsed.winRate,dimensionAgg:parsed.dimensionAgg},lab,harvested,accepted};
  evidence.checks.push('campaign admission, Matrix dimensions, Strategy Lab statistics, manual and accepted-report harvest agree');
  const partials=recorder.trades.slice(0,2);
  const pending=collectPositionResults(partials);assert.equal(pending.completed.length,0);assert.equal(pending.pending.length,1);
  const partialRecorder=new Recorder({startingBalance:10000});partialRecorder.trades=partials;
  assert.equal(partialRecorder.getSummary().totalTrades,0);
  assert.equal(partialRecorder.getSummary().positionResults.pending.length,1);
  assert.equal(validatePositionResults({...report,trades:partials,summary:{totalTrades:0},metrics:{totalTrades:0}}).ok,false);
  for(const [name,rows] of [
    ['missing first partial',[...recorder.trades.slice(1)]],
    ['duplicate final',[...recorder.trades,recorder.trades.at(-1)]],
    ['missing identity',[{...recorder.trades[0],tradeId:null},...recorder.trades.slice(1)]]
  ]){
    assert(collectPositionResults(rows).errors.length,name);
    const damaged=new Recorder({startingBalance:10000});damaged.trades=rows;
    assert.equal(damaged.getSummary().totalTrades,null,name);
  }
  const damagedDir=path.join(scratch,'damaged');fs.mkdirSync(damagedDir);
  fs.writeFileSync(path.join(damagedDir,'report.json'),JSON.stringify({...report,trades:partials}));
  const preserved=path.join(scratch,'preserved','pack.json');fs.mkdirSync(path.dirname(preserved));fs.writeFileSync(preserved,'existing-pack');
  const refused=harvest(damagedDir,preserved,options);
  assert.equal(refused.status,'incomplete_position_results');assert.equal(refused.outputPath,null);
  assert.equal(fs.readFileSync(preserved,'utf8'),'existing-pack');
  assert.equal(new Recorder({startingBalance:10000}).getSummary().totalTrades,0);
  evidence.checks.push('partial-only, missing-leg, duplicate-final and missing-identity results are explicit; incomplete harvest preserves existing pack; empty run counts zero');
  // Exercise the actual Python helper used by both its worker and parent admission.
  const py=require('child_process').spawnSync('python3',['-c',
    'import runpy,json,sys; m=runpy.run_path("tools/backtest-matrix.py"); r=json.load(open(sys.argv[1])); assert m["position_counts_match"](r); r["summary"]["totalTrades"]=8; assert not m["position_counts_match"](r); print("completed-position count accepted; exit-row count rejected")',reportPath],{encoding:'utf8'});
  assert.equal(py.status,0,py.stderr);evidence.python=py.stdout.trim();
  evidence.report=report;
}
process.stdout.write('POSITION_COUNT_RECEIPT '+JSON.stringify(evidence)+'\n');
