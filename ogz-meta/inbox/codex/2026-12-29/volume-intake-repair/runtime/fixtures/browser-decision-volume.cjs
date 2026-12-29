'use strict';
// Authorized actual customer-page observation; no trading imports or injected frames.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require('/home/linuxuser/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const packet=path.resolve(__dirname,'..'),phase=process.argv[2];
assert(phase === 'decision');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
(async()=>{
 const receipt={phase,waitsForNaturalDecision:true,startedAt:new Date().toISOString(),sourceOverride:false,fabricatedFrames:false,settingsChanged:false,pageErrors:[],servedSource:{}};
 const preserved=Object.fromEntries(['config/settings.json','config/internals.json','.env'].map(p=>[p,hash(fs.readFileSync(p))]));
 const browser=await chromium.launch({headless:true}),context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();
 page.setDefaultTimeout(30000);
 const pending=[];
 try{
  page.on('pageerror',e=>receipt.pageErrors.push(e.message));
  page.on('response',r=>{const p=new URL(r.url()).pathname;if(['/js/panels/chart-panel.js','/js/panels/confidence-heatbar.js'].includes(p))pending.push(r.body().then(b=>{receipt.servedSource['public'+p]=hash(b);}));});
  receipt.browserVersion=browser.version();
  await page.goto('https://ogzprime.com/control-panel.html',{waitUntil:'domcontentloaded'});
  await page.locator('#cpSignIn').waitFor({state:'visible'});
  await page.locator('#cpToken').fill(require('dotenv').parse(fs.readFileSync('.env')).WEBSOCKET_AUTH_TOKEN);
  await page.locator('#cpSubmit').click();
  await page.waitForFunction(()=>document.querySelector('select[aria-label="Settings bot owner"]')?.options.length>1);
  const response=await page.goto('https://ogzprime.com/unified-dashboard-v2.html',{waitUntil:'domcontentloaded'});
  receipt.httpStatus=response.status();receipt.cacheControl=response.headers()['cache-control'];
  await page.waitForFunction(()=>window.OGZ?.get('Socket')?.isConnected()&&window.OGZ?.get('ChartPanel')?.getSeries().volume);
  await page.evaluate(()=>{
   window.__volumeObservations={prices:[],decisions:[]};
   const socket=window.OGZ.get('Socket');
   socket.registerHandler('price',frame=>{
    if(!frame.candle||window.__volumeObservations.prices.length>=30)return;
    const chart=window.OGZ.get('ChartPanel');
    if(!chart.isSelectedAssetPayload(frame)||frame.timeframe!==document.querySelector('#cp-timeframeSelector')?.value)return;
    const stamp=frame.candle.timestamp??frame.candle.t;
    const time=Math.floor(stamp>1e12?stamp/1000:stamp);
    const stored=chart.getCandlesAroundTime(stamp,3).find(c=>c.time===time);
    const series=chart.getSeries().volume;
    const rendered=typeof series.data==='function'?series.data().find(c=>c.time===time):null;
    window.__volumeObservations.prices.push({observedAt:new Date().toISOString(),symbol:frame.symbol,timeframe:frame.timeframe,
      timestamp:stamp,measuredVolume:frame.candle.volume,storedVolume:stored?.volume,renderedVolume:rendered?.value,
      candle:structuredClone(frame.candle),matches:stored?.volume===frame.candle.volume&&rendered?.value===frame.candle.volume});
   });
   for(const type of ['signal_analysis','bot_thinking'])socket.registerHandler(type,frame=>{
    if(window.__volumeObservations.decisions.length<12)window.__volumeObservations.decisions.push({type,frame:structuredClone(frame),
      displayed:[...document.querySelectorAll('#confidenceHeatbar .hb-segment')].map(e=>({name:e.querySelector('.hb-name')?.textContent,score:e.querySelector('.hb-conf')?.textContent,title:e.title}))});
   });
  });
  // Select the currently active paper market through normal customer controls.
  await page.locator('#cp-timeframeSelector').selectOption('1m');
  await page.locator('#cp-assetSelector').selectOption('BTC-USD');
  receipt.view={symbol:'BTC-USD',timeframe:'1m',method:'ordinary customer selectors'};
  await page.waitForFunction(()=>window.__volumeObservations.prices.length>=3&&window.__volumeObservations.decisions.length>0,{},{timeout:110000});
  const raw=await page.evaluate(()=>window.__volumeObservations);
  fs.writeFileSync(path.join(packet,'private',`browser-${phase}-raw.json`),JSON.stringify(raw,null,2)+'\n',{mode:0o600});
  receipt.prices=raw.prices;receipt.naturalDecisionFrames=raw.decisions.length;
  receipt.decisionFrameHashes=raw.decisions.map(r=>({type:r.type,sha256:hash(JSON.stringify(r.frame))}));
  receipt.rawSha256=hash(fs.readFileSync(path.join(packet,'private',`browser-${phase}-raw.json`)));
  receipt.oscillatorPanes=await page.evaluate(()=>window.OGZ.get('ChartPanel').getActiveOscPanes());
  await page.locator('#chartPanel').screenshot({path:path.join(packet,'private',`chart-${phase}.png`)});
  receipt.screenshotSha256=hash(fs.readFileSync(path.join(packet,'private',`chart-${phase}.png`)));
  await Promise.all(pending);
  for(const [p,digest]of Object.entries(receipt.servedSource))assert.equal(digest,hash(fs.readFileSync(p)),p);
  assert.equal(Object.keys(receipt.servedSource).length,2);assert.equal(receipt.httpStatus,200);assert.match(receipt.cacheControl,/no-store/);
  assert.deepEqual(receipt.pageErrors,[]);assert(receipt.prices.every(r=>Number.isFinite(r.measuredVolume)&&r.measuredVolume>=0&&r.matches));
  for(const [p,digest]of Object.entries(preserved))assert.equal(hash(fs.readFileSync(p)),digest,p);
  receipt.configurationAndCredentialsPreserved=true;receipt.completed=true;
 }catch(e){receipt.failure=e.message;process.exitCode=1;}
 finally{
  receipt.finishedAt=new Date().toISOString();receipt.limits='Natural paper candle volume joined to the actual chart store and histogram series. Natural decision frames are retained privately with hashes; no synthetic missing/zero fault, forced strategy, live broker fill or dedicated volume-profile panel.';
  fs.writeFileSync(path.join(packet,`browser-${phase}.json`),JSON.stringify(receipt,null,2)+'\n');
  await context.close();await browser.close();console.log(JSON.stringify({phase,completed:receipt.completed,failure:receipt.failure,prices:receipt.prices?.length,naturalDecisionFrames:receipt.naturalDecisionFrames,pageErrors:receipt.pageErrors}));
 }
})().catch(e=>{console.error(e.message);process.exitCode=1;});
