'use strict';
// Read-only actual public page measurement; no frame/source override, settings Save or trading imports.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require('/home/linuxuser/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const packet=path.resolve(__dirname,'..'),phase=process.argv[2];assert.ok(['before','after'].includes(phase));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{
 const receipt={phase,startedAt:new Date().toISOString(),sourceOverride:false,fabricatedFrames:false,settingsChanged:false,pageErrors:[],viewports:[]};
 const browser=await chromium.launch({headless:true}),context=await browser.newContext({viewport:{width:1920,height:1080}}),page=await context.newPage();
 const pending=[];
 try{
  page.on('pageerror',e=>receipt.pageErrors.push(e.message));
  page.on('response',r=>{if(new URL(r.url()).pathname==='/js/panels/confidence-heatbar.js')pending.push(r.body().then(b=>receipt.servedSha256=hash(b)));});
  await page.goto('https://ogzprime.com/control-panel.html',{waitUntil:'domcontentloaded'});
  await page.locator('#cpSignIn').waitFor({state:'visible'});
  await page.locator('#cpToken').fill(require('dotenv').parse(fs.readFileSync('.env')).WEBSOCKET_AUTH_TOKEN);
  await page.locator('#cpSubmit').click();
  await page.waitForFunction(()=>document.querySelector('select[aria-label="Settings bot owner"]')?.options.length>1);
  const response=await page.goto('https://ogzprime.com/unified-dashboard-v2.html',{waitUntil:'domcontentloaded'});
  receipt.httpStatus=response.status();receipt.cacheControl=response.headers()['cache-control'];
  await page.waitForFunction(()=>window.OGZ?.get('Socket')?.isConnected()&&document.querySelectorAll('#confidenceHeatbar .hb-segment').length>0,{},{timeout:110000});
  for(const width of [1920,1280,390]){
   await page.setViewportSize({width,height:1080});
   const measure=await page.evaluate(()=>{
    const root=document.querySelector('#confidenceHeatbar'),track=root.querySelector('.hb-track');
    const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
    const rows=[...track.querySelectorAll('.hb-segment')].map(e=>{
     const score=e.querySelector('.hb-conf'),name=e.querySelector('.hb-name'),range=document.createRange();range.selectNodeContents(score);
     const glyphs=[...range.getClientRects()].map(r=>({x:r.x,y:r.y,right:r.right,bottom:r.bottom,height:r.height}));
     const r=rect(e),cr=rect(score),nr=rect(name);
     return {name:name.textContent,score:score.textContent,title:e.title,row:r,nameRect:nr,scoreRect:cr,glyphs,
      scoreClipped:glyphs.some(g=>g.y<r.y||g.bottom>r.bottom||g.x<r.x||g.right>r.right),scoreWrapped:glyphs.length>1};
    });
    const initial=track.scrollLeft;track.scrollLeft=track.scrollWidth;
    const last=rect(track.lastElementChild),boundary=rect(track),lastReachable=last.right<=boundary.right+1;
    const end=track.scrollLeft;track.scrollLeft=initial;
    return {width:innerWidth,root:rect(root),track:rect(track),trackScrollWidth:track.scrollWidth,trackClientWidth:track.clientWidth,
     horizontalOverflow:getComputedStyle(track).overflowX,endScrollLeft:end,lastReachable,trackContained:boundary.x>=root.getBoundingClientRect().x&&boundary.right<=root.getBoundingClientRect().right&&boundary.right<=innerWidth,rows};
   });
   const image=path.join(packet,'private',`layout-${phase}-${width}.png`);
   await page.locator('#confidenceHeatbar').screenshot({path:image});measure.screenshotSha256=hash(fs.readFileSync(image));
   receipt.viewports.push(measure);
  }
  await Promise.all(pending);assert.equal(receipt.servedSha256,hash(fs.readFileSync('public/js/panels/confidence-heatbar.js')));
  assert.equal(receipt.httpStatus,200);assert.match(receipt.cacheControl,/no-store/);assert.deepEqual(receipt.pageErrors,[]);
  if(phase==='after')for(const v of receipt.viewports){assert.ok(v.rows.length>0&&v.rows.every(r=>!r.scoreClipped&&!r.scoreWrapped));assert.ok(v.lastReachable&&v.trackContained);}
  receipt.completed=true;
 }catch(e){receipt.failure=e.message;process.exitCode=1;}
 finally{receipt.finishedAt=new Date().toISOString();fs.writeFileSync(path.join(packet,`browser-layout-${phase}.json`),JSON.stringify(receipt,null,2)+'\n');await context.close();await browser.close();console.log(JSON.stringify({phase,completed:receipt.completed,failure:receipt.failure,viewports:receipt.viewports.map(v=>({width:v.width,rows:v.rows.length,clipped:v.rows.filter(r=>r.scoreClipped).length,wrapped:v.rows.filter(r=>r.scoreWrapped).length,lastReachable:v.lastReachable}))}));}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
