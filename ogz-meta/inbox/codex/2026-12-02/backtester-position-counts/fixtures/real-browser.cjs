'use strict';
// Real browser verification inside the mandatory disposable/network namespace.
const fs=require('fs'),path=require('path'),http=require('http'),crypto=require('crypto');
const {spawn}=require('child_process'); const assert=require('assert/strict'); const WebSocket=require('ws');
require(path.join(process.cwd(),'test/helpers/require-isolation.cjs'))();
const html=fs.readFileSync('public/command-center.html');
const chrome='/usr/local/share/ogz-backtester-browser-20261202/opt/google/chrome/chrome';
const inputs={partials:JSON.parse(fs.readFileSync(path.join(__dirname,'partial-input.json'),'utf8')),native:JSON.parse(fs.readFileSync(path.join(__dirname,'native-input.json'),'utf8')),
 commissions:JSON.parse(fs.readFileSync(path.join(__dirname,'commission-input.json'),'utf8')),
 matrix:JSON.parse(fs.readFileSync(path.join(__dirname,'matrix-inputs.json'),'utf8')).commissions};
const report={sourceSha256:crypto.createHash('sha256').update(html).digest('hex'),browser:null,observations:[],exceptions:[],screenshots:{},isolation:'scripts/test-isolated.py'};
let child,server,ws;
(async()=>{
 server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  const resource=path.resolve('public','.'+pathname);
  if(!resource.startsWith(path.resolve('public')+path.sep)||!fs.existsSync(resource)||!fs.statSync(resource).isFile()){res.writeHead(404);res.end();return;}
  const type=resource.endsWith('.js')?'application/javascript':resource.endsWith('.css')?'text/css':resource.endsWith('.html')?'text/html':'application/octet-stream';
  res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store'});res.end(resource.endsWith('/command-center.html')?html:fs.readFileSync(resource));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 child=spawn(chrome,['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir=/tmp/ogz-csv-browser','about:blank'],{stdio:['ignore','pipe','pipe'],env:{...process.env,LD_LIBRARY_PATH:'/usr/local/share/ogz-backtester-browser-20261202/usr/lib/x86_64-linux-gnu'}});
 const endpoint=await new Promise((resolve,reject)=>{
  let err='';child.stderr.on('data',b=>{err+=b;const match=err.match(/DevTools listening on (ws:\/\/[^\s]+)/);if(match)resolve(match[1]);});
  child.once('exit',code=>reject(new Error('Browser exited '+code+': '+err)));
 });
 ws=new WebSocket(endpoint);await new Promise((r,j)=>{ws.once('open',r);ws.once('error',j);});
 let serial=0;const pending=new Map(),listeners=[];
 ws.on('message',raw=>{const message=JSON.parse(raw);if(message.id){const task=pending.get(message.id);pending.delete(message.id);if(message.error)task.reject(message.error);else task.resolve(message.result);}else{if(message.method==='Runtime.exceptionThrown')report.exceptions.push(message.params.exceptionDetails);for(const listener of [...listeners])listener(message);}});
 const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const id=++serial;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});
 report.browser=await send('Browser.getVersion');
 const target=await send('Target.createTarget',{url:'about:blank'});
 const {sessionId}=await send('Target.attachToTarget',{targetId:target.targetId,flatten:true});
 const cmd=(method,params)=>send(method,params,sessionId);
 const loaded=()=>new Promise(resolve=>{const callback=m=>{if(m.sessionId===sessionId&&m.method==='Page.loadEventFired'){listeners.splice(listeners.indexOf(callback),1);resolve();}};listeners.push(callback);});
 const evaluate=async expression=>{const r=await cmd('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
 let load=loaded();await cmd('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/command-center.html'});await load;
 const importFile=async(name,csv)=>{
  const result=await evaluate(`new Promise((resolve,reject)=>{const prior=state.data;handleFile(new File([${JSON.stringify(csv)}],${JSON.stringify(name+'.csv')},{type:'text/csv'}));let count=0;const timer=setInterval(()=>{if(state.data!==prior){clearInterval(timer);resolve({summary:state.data.summary,configs:state.data.configs||null,storageStatus:document.getElementById('storage-status').textContent,keys:Object.keys(localStorage).filter(k=>k.startsWith('run:'))});}else if(++count===100){clearInterval(timer);reject(new Error(document.getElementById('format-info').textContent));}},20);})`);
  return result;
 };
 for(const name of ['native','commissions','matrix','partials']){
  const observed=await importFile(name,inputs[name]);
  if(name==='partials'){assert.equal(observed.summary.totalTrades,4);assert.equal(observed.summary.totalExitEvents,8);assert.equal(observed.summary.winners,1);assert.equal(observed.summary.losers,2);assert.equal(observed.summary.winRate,25);assert(Math.abs(observed.summary.totalFees-7.5)<1e-9);assert(Math.abs(observed.summary.netPnL-13.5)<1e-9);}
  if(name==='native'){assert.equal(observed.summary.totalTrades,38);assert.equal(observed.summary.totalFees,0);assert(Math.abs(observed.summary.netPnL-39.12416000000109)<1e-8);}
  if(name==='commissions'){assert.equal(observed.summary.totalTrades,71);assert.equal(observed.summary.totalFees,106.5);assert(Math.abs(observed.summary.netPnL+105.0711399999985)<1e-8);}
  if(name==='matrix'){assert.equal(observed.configs.length,1);assert.equal(observed.configs[0].netPnl,-105.07);assert.equal(observed.configs[0].fees,106.5);}
  assert(observed.storageStatus.includes('saved in this browser'));
  // Use the actual rendered catalog identity; no storage-key convention assumed.
  const key=await evaluate(`Array.from(document.querySelectorAll('.run-item')).map(e=>e.dataset.key).at(-1)`);
  load=loaded();await cmd('Page.reload');await load;
  await evaluate(`document.querySelector('[data-key="'+${JSON.stringify(key)}+'"]').click()`);
  const reopened=await evaluate('state.data.summary');assert.deepEqual(reopened,observed.summary);
  report.observations.push({name,...observed,reopenedSummary:reopened});
  report.screenshots[name]=(await cmd('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})).data;
 }
 const rejected=await evaluate(`new Promise(resolve=>{const previous=state.data;const stored=JSON.stringify(localStorage);const rows=parseCSV(${JSON.stringify(inputs.native)});rows.rows[0].net_pnl_dollars='bad';const csv=[rows.headers.join(','),...rows.rows.map(r=>rows.headers.map(h=>r[h]).join(','))].join('\\n');handleFile(new File([csv],'invalid.csv',{type:'text/csv'}));setTimeout(()=>resolve({message:document.getElementById('format-info').textContent,sameData:state.data===previous,sameStorage:JSON.stringify(localStorage)===stored}),150);})`);
 assert(rejected.message.includes('net_pnl_dollars'));assert(rejected.sameData&&rejected.sameStorage);report.rejectedImport=rejected;
 assert.equal(report.exceptions.length,0);
 process.stdout.write(JSON.stringify(report)+'\n');
})().catch(error=>{console.error(error);report.failure=String(error);process.stdout.write(JSON.stringify(report)+'\n');process.exitCode=1;}).finally(()=>{if(ws)ws.close();if(child)child.kill('SIGTERM');if(server)server.close();});
