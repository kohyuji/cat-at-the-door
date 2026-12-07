'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
let chromium;try{({chromium}=require('playwright'));}catch{({chromium}=require(path.resolve(path.dirname(process.execPath),'../node_modules/playwright')));}
const root=path.resolve(__dirname,'..'),output=path.join(root,'.preview');
const remoteIndex=process.argv.indexOf('--url'),remote=remoteIndex>=0?process.argv[remoteIndex+1]:null;
(async()=>{
 fs.mkdirSync(output,{recursive:true});
 let server,base=remote;
 if(!remote){
  server=http.createServer((req,res)=>{
   const p=path.resolve(root,'dist','.'+new URL(req.url,'http://local').pathname.replace(/\/$/,'/index.html'));
   if(!p.startsWith(path.join(root,'dist')+path.sep)){res.writeHead(403);return res.end();}
   fs.readFile(p,(e,b)=>{
    if(e){res.writeHead(404);return res.end();}
    res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.ogg':'audio/ogg','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'})[path.extname(p)]||'application/octet-stream');res.end(b);
   });
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port+'/';
 }
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[],missing=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)missing.push(r.status()+' '+r.url());});
  await page.goto(base,{waitUntil:'networkidle'});
  await page.locator('#playerName').click();
  await page.waitForFunction(()=>Music.snapshot().track==='title'&&Music.snapshot().position>.15);
  await page.locator('#playerName').fill('검토');
  await page.locator('#startButton').click();
  await page.waitForFunction(()=>G.pro&&G.pro.active&&Music.current()==='prologue'&&Music.snapshot().position>.15);
  for(let i=0;i<24;i++){
   if(await page.evaluate(()=>G.place==='bedroom'))break;
   await page.keyboard.press('Enter');await page.waitForTimeout(120);
  }
  await page.waitForFunction(()=>G.place==='bedroom'&&G.pro.active&&Music.current()==='prologue');
  await page.screenshot({path:path.join(output,remote?'v8-live-prologue.png':'v8-prologue.png')});
  await page.goto(base,{waitUntil:'networkidle'});
  await page.locator('#playerName').click();
  await page.waitForFunction(()=>Music.current()==='title'&&Music.snapshot().position>.1);
  await page.evaluate(()=>Game.testStart(()=>{G.s=Dev.simulate('검토','보리','balance',1,'morning');G.pro=null;Home.H.pro=false;Home.enter('living',{mode:'morning'});Game.hudAll(true);}));
  await page.waitForFunction(()=>Music.current()==='home'&&Music.snapshot().position>.3);
  const home=await page.evaluate(()=>Music.snapshot());
  for(const scene of ['bedroom','corridor','street','living']){
   await page.evaluate(place=>Engine.setScene({place}),scene);await page.waitForTimeout(110);
   const s=await page.evaluate(()=>Music.snapshot());assert.equal(s.track,'home');assert(s.position>=home.position);
  }
  await page.evaluate(()=>Engine.setScene({place:'train'}));
  await page.waitForFunction(()=>Music.snapshot().train&&Music.snapshot().trainPosition>.1&&Music.snapshot().active.length===0);
  assert.equal(await page.evaluate(()=>Music.current()),null);
  await page.evaluate(()=>Engine.setScene({place:'map'}));await page.waitForFunction(()=>Music.current()==='map'&&Music.snapshot().position>.1);
  assert.equal(await page.evaluate(()=>Music.snapshot().train),false);
  await page.evaluate(()=>{G.s.phase='evening';G.s.minute=1140;Home.enter('living',{mode:'evening'});});
  await page.waitForFunction(()=>Music.current()==='evening'&&Music.snapshot().position>.2);
  const evening=await page.evaluate(()=>Music.snapshot().position);
  await page.evaluate(()=>Home.enter('bedroom',{mode:'night'}));await page.waitForTimeout(160);
  assert.equal(await page.evaluate(()=>Music.current()),'evening');
  await page.locator('#soundButton').click();await page.waitForFunction(()=>Music.snapshot().paused);
  const paused=await page.evaluate(()=>Music.snapshot().position);await page.waitForTimeout(250);assert(Math.abs(await page.evaluate(()=>Music.snapshot().position)-paused)<.03);
  await page.locator('#soundButton').click();await page.waitForFunction(p=>!Music.snapshot().paused&&Music.snapshot().position>p+.1,paused);
  await page.evaluate(()=>{Home.H.skyOverride='storm';});await page.waitForFunction(()=>Music.snapshot().rain);
  const beforeEffects=await page.evaluate(()=>Music.snapshot().position);
  for(const name of ['contract','cancel','goal','payday']){await page.evaluate(k=>UI.sfx(k),name);await page.waitForTimeout(180);}
  assert((await page.evaluate(()=>Music.snapshot().position))>beforeEffects);
  await page.evaluate(()=>{Home.H.skyOverride=null;Work.office();});await page.waitForFunction(()=>Music.current()==='office'&&Music.snapshot().position>.2);
  const office=await page.evaluate(()=>Music.snapshot().position);await page.evaluate(()=>Engine.setScene({place:'consult'}));await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>Music.current()),'office');assert((await page.evaluate(()=>Music.snapshot().position))>office);
  for(const [place,track] of [['shop','map'],['vet','map'],['park','map'],['cinema','date'],['cafe','date'],['hoesik','hoesik'],['karaoke','karaoke'],['hall','wedding']]){
   await page.evaluate(p=>Engine.setScene({place:p}),place);await page.waitForFunction(t=>Music.current()===t&&!Music.snapshot().paused&&Music.snapshot().position>.1,track);
  }
  await page.waitForTimeout(2700);assert.equal(await page.evaluate(()=>Music.snapshot().active.length),1);
  await page.evaluate(()=>Home.enter('living',{mode:'evening'}));await page.waitForFunction(p=>Music.current()==='evening'&&Music.snapshot().position>p,evening);
  await page.waitForTimeout(2700);
  const state=await page.evaluate(()=>Music.snapshot());assert.deepEqual(state.errors,[]);assert.equal(state.active.length,1);
  await page.screenshot({path:path.join(output,remote?'v8-live-home.png':'v8-home.png')});
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(150);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:path.join(output,remote?'v8-live-mobile.png':'v8-mobile.png')});
  await page.goto(new URL('listen/',base).href,{waitUntil:'networkidle'});assert.equal(await page.locator('.track').count(),10);
  for(let i=0;i<10;i++){await page.locator('.track-play').nth(i).click();await page.waitForFunction(()=>!document.querySelector('#main-audio').paused&&document.querySelector('#main-audio').currentTime>.1);await page.locator('#main-audio').evaluate(a=>a.pause());}
  await page.locator('.track-play').first().click();await page.waitForFunction(()=>!document.querySelector('#main-audio').paused);
  await page.locator('#train-preview').evaluate(a=>a.play());
  await page.waitForFunction(()=>document.querySelector('#train-preview').currentTime>.1&&document.querySelector('#main-audio').paused);
  if(!remote){
   const offline=await browser.newPage();await offline.goto(pathToFileURL(path.join(root,'dist/downloads/Cat-at-the-Door.html')).href,{waitUntil:'load'});
   await offline.locator('#playerName').click();await offline.waitForFunction(()=>Music.current()==='title'&&Music.snapshot().position>.1);
   await offline.locator('#playerName').fill('검토');await offline.locator('#startButton').click();
   await offline.waitForFunction(()=>Music.current()==='prologue'&&Music.snapshot().position>.1);
   assert(await offline.evaluate(()=>Object.values(window.__LIFE_MUSIC).every(x=>x.startsWith('data:audio/ogg;base64,'))));assert.deepEqual(await offline.evaluate(()=>Music.snapshot().errors),[]);
   await offline.close();
  }
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  const result={base,gameTracks:10,previewTracks:10,effects:4,realPrologueStart:true,rejectionBedroomUsesPrologue:true,morningEveningSeparated:true,trainAmbienceWithoutMusic:true,mapUsesNeighborhood:true,sameTrackPreserved:true,muteResume:true,rainOverlay:true,crossfadeRetiresOldTracks:true,mobileNoOverflow:true,offlineEmbedded:!remote,errors,missing};
  fs.writeFileSync(path.join(output,remote?'v8-live-check.json':'v8-browser-check.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
 }finally{await browser.close();if(server)await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
