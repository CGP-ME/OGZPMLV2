"use strict";
// Authorized read-only public page observation. No trading imports, Save, source override or injected frames.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require('/home/linuxuser/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const dotenv=require('dotenv');
const packet=path.resolve(__dirname,'..'), phase=process.argv[2];
assert.ok(['before','after'].includes(phase));
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
async function main(){
 const receipt={phase,startedAt:new Date().toISOString(),sourceOverride:false,fabricatedFrames:false,settingsChanged:false,pageErrors:[]};
 const preserved=Object.fromEntries(['config/settings.json','config/internals.json','.env'].map(p=>[p,hash(fs.readFileSync(p))]));
 const browser=await chromium.launch({headless:true}), context=await browser.newContext({viewport:{width:1920,height:1080}}), page=await context.newPage();
 const pending=[];receipt.servedSource={};
 try{
  page.on('pageerror',e=>receipt.pageErrors.push(e.message));
  page.on('response',r=>{const p=new URL(r.url()).pathname;if(p==='/js/panels/confidence-heatbar.js')pending.push(r.body().then(b=>{receipt.servedSource['public'+p]=hash(b);}));});
  receipt.browserVersion=browser.version();
  await page.goto('https://ogzprime.com/control-panel.html',{waitUntil:'domcontentloaded'});
  await page.locator('#cpSignIn').waitFor({state:'visible'});
  await page.locator('#cpToken').fill(dotenv.parse(fs.readFileSync('.env')).WEBSOCKET_AUTH_TOKEN);
  await page.locator('#cpSubmit').click();
  await page.waitForFunction(()=>document.querySelector('select[aria-label="Settings bot owner"]')?.options.length>1);
  const response=await page.goto('https://ogzprime.com/unified-dashboard-v2.html',{waitUntil:'domcontentloaded'});
  receipt.httpStatus=response.status();receipt.cacheControl=response.headers()['cache-control'];
  await page.waitForFunction(()=>window.OGZ?.get('Socket')?.isConnected() && document.querySelector('#confidenceHeatbar'));
  await page.evaluate(()=>{
   window.__nonFiringObservations=[];
   for(const type of ['signal_analysis','bot_thinking'])window.OGZ.get('Socket').registerHandler(type,frame=>{
    const non=frame.signal?.nonCandidateResults||[];
    const stack=frame.strategy_stack||[];
    window.__nonFiringObservations.push({observedAt:new Date().toISOString(),frame:structuredClone(frame),timestamp:frame.timestamp,type,symbol:frame.symbol,timeframe:frame.timeframe,
     connected:window.OGZ.get('Socket').isConnected(),nonCandidateResults:non,strategyStack:stack,
     signalReasons:frame.signal?.reasons||null,message:frame.message||null,
     displayed:[...document.querySelectorAll('#confidenceHeatbar .hb-segment')].map(e=>({text:e.textContent,title:e.title,name:e.querySelector('.hb-name')?.textContent,score:e.querySelector('.hb-conf')?.textContent}))});
   });
  });
  let timedOut=false;
  try{await page.waitForFunction(p=>window.__nonFiringObservations.some(r=>r.type==='bot_thinking') &&
   (p==='before'||window.__nonFiringObservations.some(r=>r.nonCandidateResults.length && r.displayed.some(e=>/NO CANDIDATE|strategy_confidence_threshold/.test(e.title)))),phase,{timeout:110000});}
  catch(e){if(e.name!=='TimeoutError')throw e;timedOut=true;}
  const rawRows=await page.evaluate(()=>window.__nonFiringObservations);
  fs.writeFileSync(path.join(packet,'private',`browser-frames-${phase}.json`),JSON.stringify(rawRows,null,2)+'\n',{mode:0o600});
  receipt.observations=rawRows.map(({frame,...row})=>({...row,rawFrameSha256:hash(JSON.stringify(frame))}));
  receipt.ownerDisplayJoins=receipt.observations.filter(r=>r.type==='bot_thinking').flatMap(row=>row.strategyStack.filter(s=>s.status==='no_signal'||s.status==='rejected').map(s=>{
   const rows=row.displayed.filter(e=>e.name===s.name),display=rows[0];
   const expectedScore=s.status==='no_signal'?'NO CANDIDATE':`${(s.confidence*100).toFixed(0)}% · REJECTED`;
   const expectedReason=s.rejectReason||s.reason||(s.status==='no_signal'?'Strategy did not supply a reason':null);
   return {timestamp:row.timestamp,symbol:row.symbol,timeframe:row.timeframe,strategyId:s.id,publicLabel:s.name,confidence:s.confidence,status:s.status,expectedScore,expectedReason,display,
    matches:rows.length===1&&display.score===expectedScore&&(!expectedReason||display.title.includes(expectedReason)),rawFrameSha256:row.rawFrameSha256};
  }));
  receipt.observationTimedOut=timedOut;
  const heatbar=page.locator('#confidenceHeatbar');await heatbar.scrollIntoViewIfNeeded();
  receipt.heatbarVisible=await heatbar.isVisible();
  await heatbar.screenshot({path:path.join(packet,'private',`heatbar-${phase}.png`)});
  receipt.screenshotSha256=hash(fs.readFileSync(path.join(packet,'private',`heatbar-${phase}.png`)));
  receipt.finalDisplayed=await page.locator('#confidenceHeatbar .hb-segment').evaluateAll(es=>es.map(e=>({text:e.textContent,title:e.title,name:e.querySelector('.hb-name')?.textContent,score:e.querySelector('.hb-conf')?.textContent})));
  await Promise.all(pending);
  assert.equal(receipt.servedSource['public/js/panels/confidence-heatbar.js'],hash(fs.readFileSync('public/js/panels/confidence-heatbar.js')));
  assert.equal(receipt.httpStatus,200);assert.match(receipt.cacheControl,/no-store/);assert.deepEqual(receipt.pageErrors,[]);
  assert.ok(receipt.heatbarVisible && receipt.observations.length>0 && receipt.observations.every(r=>r.connected));
  if(phase==='after')assert.ok(receipt.ownerDisplayJoins.length>0&&receipt.ownerDisplayJoins.every(j=>j.matches),'Owner, score or reason did not join to rendered row');
  if(phase==='after')assert.ok(receipt.observations.some(r=>r.nonCandidateResults.length && r.displayed.some(e=>/NO CANDIDATE|strategy_confidence_threshold/.test(e.title))),'No natural non-candidate presentation observed');
  for(const [p,h]of Object.entries(preserved))assert.equal(hash(fs.readFileSync(p)),h,p);
  receipt.configurationAndCredentialsPreserved=true;receipt.completed=true;
 }catch(e){receipt.failure=e.message;process.exitCode=1;}
 finally{
  receipt.finishedAt=new Date().toISOString();receipt.limits='Natural paper frames on the actual served customer page. No forced threshold, synthetic frame, Save, native broker fill or complete strategy acceptance.';
  fs.writeFileSync(path.join(packet,`browser-${phase}.json`),JSON.stringify(receipt,null,2)+'\n');
  await context.close();await browser.close();
  console.log(JSON.stringify({phase,completed:receipt.completed,failure:receipt.failure,observations:receipt.observations?.length,finalDisplayed:receipt.finalDisplayed,pageErrors:receipt.pageErrors},null,2));
 }
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
