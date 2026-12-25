"use strict";
// Read-only legacy page observation. Does not create missing UI or inject data.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),dotenv=require('dotenv');
const {chromium}=require('/home/linuxuser/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const packet=path.resolve(__dirname,'..'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{
 const r={startedAt:new Date().toISOString(),pageErrors:[],sourceOverride:false,fabricatedFrames:false,settingsChanged:false};
 const browser=await chromium.launch({headless:true}),page=await browser.newPage({viewport:{width:1600,height:1000}}),pending=[];
 try{
  page.on('pageerror',e=>r.pageErrors.push(e.message));
  page.on('response',response=>{if(new URL(response.url()).pathname==='/js/panels/bot-intelligence.js')pending.push(response.body().then(b=>{r.servedSha256=hash(b);}));});
  await page.goto('https://ogzprime.com/control-panel.html',{waitUntil:'domcontentloaded'});
  await page.locator('#cpSignIn').waitFor({state:'visible'});await page.locator('#cpToken').fill(dotenv.parse(fs.readFileSync('.env')).WEBSOCKET_AUTH_TOKEN);await page.locator('#cpSubmit').click();
  await page.waitForFunction(()=>document.querySelector('select[aria-label="Settings bot owner"]')?.options.length>1);
  const response=await page.goto('https://ogzprime.com/unified-dashboard.html',{waitUntil:'domcontentloaded'});r.httpStatus=response.status();r.cacheControl=response.headers()['cache-control'];
  await page.waitForFunction(()=>window.OGZ?.get('Socket')?.isConnected());
  await page.evaluate(()=>{
   window.__legacyRows=[];
   window.OGZ.get('Socket').registerHandler('bot_thinking',frame=>{window.__legacyRows.push({symbol:frame.symbol,timeframe:frame.timeframe,stack:frame.strategy_stack,connected:window.OGZ.get('Socket').isConnected(),displayPresent:!!document.getElementById('thoughtDisplay'),rows:[...document.querySelectorAll('#thoughtDisplay .strat-row')].map(e=>({text:e.textContent.trim(),title:e.title}))});});
  });
  try{await page.waitForFunction(()=>window.__legacyRows.length>0,null,{timeout:70000});}catch(e){r.observationFailure=e.message;}
  r.observations=await page.evaluate(()=>window.__legacyRows);
  r.displayPresent=await page.locator('#thoughtDisplay').count()===1;
  r.consumerLoaded=await page.evaluate(()=>typeof window.OGZ.get('Intelligence')?.updateWinnerHUD==='function');
  if(r.displayPresent){await page.locator('#thoughtDisplay').screenshot({path:path.join(packet,'private','legacy-display.png')});r.screenshotSha256=hash(fs.readFileSync(path.join(packet,'private','legacy-display.png')));}
  await Promise.all(pending);r.exactSourceServed=r.servedSha256===hash(fs.readFileSync('public/js/panels/bot-intelligence.js'));
  r.renderedNonCandidate=!!r.observations?.some(o=>o.rows.some(row=>row.text.includes('NO CANDIDATE')));
  r.limit='Legacy HUD rendering is claimed only if an actual received frame produced visible rows. No element recreation or synthetic handler call. The existing narrator handler can remove thoughtDisplay; this helper does not change that ownership.';
 }catch(e){r.failure=e.message;process.exitCode=1;}
 finally{r.finishedAt=new Date().toISOString();fs.writeFileSync(path.join(packet,'browser-legacy.json'),JSON.stringify(r,null,2)+'\n');await browser.close();console.log(JSON.stringify({httpStatus:r.httpStatus,exactSourceServed:r.exactSourceServed,renderedNonCandidate:r.renderedNonCandidate,displayPresent:r.displayPresent,frames:r.observations?.length,failure:r.failure,pageErrors:r.pageErrors},null,2));}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
