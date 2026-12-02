'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
require(path.join(process.cwd(), 'test/helpers/require-isolation.cjs'))();
const { boot, inspect, reopen } = require('./browser-harness.cjs');
const source = process.argv[2] === 'before' ? path.join(__dirname, 'before.html') : 'public/command-center.html';
const html = fs.readFileSync(source, 'utf8');
const script = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
const native = JSON.parse(fs.readFileSync(path.join(__dirname, 'native-input.json'), 'utf8'));
const browser = boot(script);
const call = expression => new vm.Script(expression).runInContext(browser.context);
browser.context.input = native;
const parsed = call('parseCSV(input)');
const first = JSON.parse(JSON.stringify(parsed.rows[0]));
const matrix = { strategy:'CandlePattern', confidence:'0.5', netpnl:'0', trades:'1', winrate:'0', maxdrawdown:'0', profitfactor:'', expectancy:'0', avgwin:'0', avgloss:'0', fees:'0', elapsed:'1' };
const observations=[];
function observe(name, row, kind) {
 browser.context.rows = [row];
 const r = call(kind === 'matrix' ? 'processMatrixSweep(rows)' : 'processOGZPrime(rows)');
 observations.push({name, importError:r?.importError || null, net:r?.summary?.netPnL, fees:r?.summary?.totalFees, finalBalance:r?.summary?.finalBalance});
 return r;
}
const zero = observe('native-real-zero-not-alias', {...first, net_pnl_dollars:'0', pnl:'123'}, 'native');
const badNative = observe('native-malformed-net', {...first, net_pnl_dollars:'not-money'}, 'native');
const infNative = observe('native-infinite-fees', {...first, fees_dollars:'Infinity'}, 'native');
const missingNative = observe('native-missing-fee', {...first, fees_dollars:''}, 'native');
const zeroBalance = observe('native-valid-zero-balance', {...first, balance_after:'0'}, 'native');
const badMatrix = observe('matrix-malformed-net', {...matrix, netpnl:'bad'}, 'matrix');
const infMatrix = observe('matrix-infinite-fees', {...matrix, fees:'Infinity'}, 'matrix');
const zeroMatrix = observe('matrix-valid-zero', matrix, 'matrix');
const emptyMatrix = observe('matrix-valid-no-trades-with-unavailable-fields', {...matrix,trades:'0',maxdrawdown:'',fees:'',avgwin:'',avgloss:'',expectancy:''}, 'matrix');
browser.context.file = {name:'actual-native.csv',csv:native};call('handleFile(file)');
const imported=inspect(browser);const key=[...browser.values.keys()].find(k=>k.startsWith('run:'));
const restored=reopen(script,[...browser.values.entries()],key);
assert.equal(imported.data.trades.length,38);assert.equal(restored.data.summary.netPnL,imported.data.summary.netPnL);
assert(Math.abs(imported.data.summary.netPnL-39.12416000000109)<1e-8);
assert.equal(imported.data.summary.totalFees,0);
if(process.argv[2] !== 'before') {
 assert.equal(zero.summary.netPnL,0); assert.equal(zeroBalance.summary.finalBalance,0);
 for(const r of [badNative,infNative,missingNative,badMatrix,infMatrix])assert(r.importError);
 assert.equal(zeroMatrix.summary.netPnL,0); assert.equal(emptyMatrix.summary.totalTrades,0); assert.equal(emptyMatrix.summary.totalFees,null); assert.equal(emptyMatrix.summary.maxDrawdownPct,null);
 const missingConfidence = observe('native-missing-confidence', {...first,confidence:''},'native');
 assert.equal(missingConfidence.trades[0].confidence,null);
 browser.context.unavailableTrades = missingConfidence.trades;
 const analysis = call('renderAnalysis(unavailableTrades)');
 assert(analysis.includes('Unavailable'));
 const low = analysis.slice(analysis.indexOf('Low (0-40%)'),analysis.indexOf('Mid (40-70%)'));
 const unavailable = analysis.slice(analysis.indexOf('Unavailable'));
 assert(low.includes('>0</span>')); assert(unavailable.includes('>1</span>'));
 const workerCsv = 'id,confidence,atrMinPercent,stopLoss,status,totalTrades,totalPnL,totalFeesPaid,maxDrawdownPercent,winRate,windowEndPositions,failure\ncase,0.5,0.1,0.8,failed,,,,,,,sandbox_no_unique_receipt';
 browser.context.workerCsv = workerCsv;
 const workerResult = call('processData(parseCSV(workerCsv))');
 assert(workerResult.importError.includes('worker-run summaries')); assert.equal(workerResult.trades,undefined);
 observations.push({name:'python-worker-matrix-not-treated-as-trades',importError:workerResult.importError});
 // The existing file handler must retain the accepted result and saved catalog
 // when the subsequent external file has malformed money.
 const stored=[...browser.values.entries()];
 const bad=parsed.rows.map((r,i)=>({...r,...(i===0?{net_pnl_dollars:'bad'}:{})}));
 const csv=[parsed.headers.join(','),...bad.map(r=>parsed.headers.map(h=>r[h]).join(','))].join('\n');
 browser.context.file={name:'bad.csv',csv};call('handleFile(file)');
 assert.deepEqual([...browser.values.entries()],stored);
 assert(browser.get('format-info').textContent.includes('net_pnl_dollars'));
}
const matrices = JSON.parse(fs.readFileSync(path.join(__dirname,'matrix-inputs.json'),'utf8'));
const actualMatrix=[];
for (const [name,csv] of Object.entries(matrices)) {
 const b=boot(script);b.context.file={name:name+'.csv',csv};new vm.Script('handleFile(file)').runInContext(b.context);
 const shown=inspect(b);assert(shown.data?.isMatrix);
 const selectedKey=[...b.values.keys()].find(k=>k.startsWith('run:'));
 const reloaded=reopen(script,[...b.values.entries()],selectedKey);
 assert.equal(JSON.stringify(reloaded.data.summary),JSON.stringify(shown.data.summary));
 const expectedFee=name==='commissions'?106.5:0;
 assert.equal(shown.data.configs[0].fees,expectedFee);
 if(process.argv[2]!=='before')assert.equal(shown.data.summary.totalFees,expectedFee);
 actualMatrix.push({name,summary:shown.data.summary,configuration:shown.data.configs[0],reopenMatches:true});
}
const commissions=JSON.parse(fs.readFileSync(path.join(__dirname,'commission-input.json'),'utf8'));
const cb=boot(script);cb.context.file={name:'commissions.csv',csv:commissions};new vm.Script('handleFile(file)').runInContext(cb.context);
const cs=inspect(cb).data.summary;assert.equal(cs.totalTrades,71);assert.equal(cs.totalFees,106.5);assert(Math.abs(cs.netPnL+105.0711399999985)<1e-8);
process.stdout.write(JSON.stringify({stage:process.argv[2],observations,actualMatrix,commissionSummary:cs,actualNative:{rows:imported.data.trades.length,summary:imported.data.summary,reopenedSummary:restored.data.summary},scope:'Actual page script; synthetic DOM and localStorage, not an installed browser.'})+'\n');
