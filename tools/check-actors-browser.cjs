'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
let chromium;try{({chromium}=require('playwright'));}catch{({chromium}=require(path.resolve(path.dirname(process.execPath),'../node_modules/playwright')));}
const root=path.resolve(__dirname,'..'),output=path.join(root,'.preview'),at=process.argv.indexOf('--url'),remote=at>=0?process.argv[at+1]:null;
(async()=>{
 fs.mkdirSync(output,{recursive:true});let server,base=remote;
 if(!base){server=http.createServer((req,res)=>{const file=path.resolve(root,'dist','.'+new URL(req.url,'http://local').pathname.replace(/\/$/,'/index.html'));if(!file.startsWith(path.join(root,'dist')+path.sep)){res.writeHead(403);return res.end();}fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);return res.end();}res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.ogg':'audio/ogg','.woff2':'font/woff2'})[path.extname(file)]||'application/octet-stream');res.end(b);});});await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port+'/';}
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[],missing=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)missing.push(r.status()+' '+r.url());});
  await page.goto(base,{waitUntil:'networkidle'});
  await page.evaluate(()=>Game.testStart(()=>{
   window.__actorCalls=[];window.__beds=[];
   const draw=View.person;View.person=function(c,g,x,y,v,dir,t,pose,...rest){if(pose==='walk'||pose==='umbrellaWalk'||v==='pajamas')window.__actorCalls.push({x,v,dir,pose,place:G.place});return draw.call(this,c,g,x,y,v,dir,t,pose,...rest);};
   const bed=View.bed;View.bed=function(...a){window.__beds.push({pajamas:!!a[7],sleeping:!!a[2],awake:!!a[6]});return bed.apply(this,a);};
   G.s=Dev.simulate('검토','보리','balance',2,'evening');G.pro={active:false};Home.H.pro=false;Home.H.mode='evening';
   window.__knockDone=false;Town.knock().then(()=>{window.__knockDone=true;});
  }));
  let grandmaShot=false;
  for(let i=0;i<180;i++){
   if(await page.evaluate(()=>window.__knockDone))break;
   if(!grandmaShot&&await page.evaluate(()=>window.__actorCalls.some(x=>x.v==='grandma'&&x.pose==='walk'))){await page.locator('#world').screenshot({path:path.join(output,remote?'v8-live-grandma-return.png':'v8-grandma-return.png')});grandmaShot=true;}
   if(await page.locator('#dialogPicks button').count())await page.keyboard.press('1');
   else if(await page.locator('#dialogue').isVisible())await page.keyboard.press('Enter');
   await page.waitForTimeout(80);
  }
  assert(await page.evaluate(()=>window.__knockDone),'할머니 대화 후 귀가 완료');
  const grandma=await page.evaluate(()=>window.__actorCalls.filter(x=>x.v==='grandma'&&x.pose==='walk'));
  assert(grandma.length>=5);assert(grandma.at(-1).x>grandma[0].x);assert(grandma.every(x=>x.dir===1),'집으로 돌아가는 할머니는 오른쪽을 본다');
  await page.evaluate(()=>{window.__actorCalls=[];G.s.seen.mapHint=true;window.__mapDone=false;Town.map('station').then(()=>{window.__mapDone=true;});});
  await page.waitForFunction(()=>G.hot.some(x=>x.id==='go-home')&&G.fade===0);
  async function clickHot(id){const p=await page.evaluate(id=>{const h=G.hot.find(h=>h.id===id),r=document.querySelector('#world').getBoundingClientRect();if(!h)throw new Error('없는 조작 '+id);return{x:r.x+(h.x+h.w/2)*r.width/640,y:r.y+(h.y+h.h/2)*r.height/360};},id);await page.mouse.click(p.x,p.y);}
  await clickHot('go-home');await page.waitForFunction(()=>window.__mapDone);
  const map=await page.evaluate(()=>window.__actorCalls.filter(x=>x.place==='map'&&x.pose==='walk'));
  assert(map.length>=5);const mapDirection=Math.sign(map.at(-1).x-map[0].x);assert.notEqual(mapDirection,0);assert(map.every(x=>x.dir===mapDirection));
  await page.evaluate(()=>{window.__actorCalls=[];G.fade=0;Town.map('home');});
  await page.waitForFunction(()=>G.hot.some(x=>x.id==='me')&&G.fade===0);
  const drag=await page.evaluate(()=>{const h=G.hot.find(x=>x.id==='me'),r=document.querySelector('#world').getBoundingClientRect();return{x:r.x+(h.x+h.w/2)*r.width/640,y:r.y+(h.y+h.h/2)*r.height/360,unit:r.width/640};});
  await page.mouse.move(drag.x,drag.y);await page.mouse.down();await page.mouse.move(drag.x-35*drag.unit,drag.y,{steps:8});await page.waitForTimeout(100);await page.mouse.move(drag.x+35*drag.unit,drag.y,{steps:12});await page.waitForTimeout(100);await page.mouse.move(10,10);await page.mouse.up();
  const dragged=await page.evaluate(()=>window.__actorCalls.filter(x=>x.place==='map'&&x.pose==='walk'));assert(dragged.some(x=>x.dir===-1)&&dragged.some(x=>x.dir===1),'지도에서 좌우로 끌 때 몸도 돌아선다');
  await page.evaluate(()=>{window.__actorCalls=[];G.s.phase='morning';G.fade=0;Home.H.pro=false;Home.H.pajamas=false;Home.enter('living',{mode:'morning',heroX:300});G.hero.dir=1;G.hero.face=1;window.__walkDone=false;Engine.walkTo(180).then(()=>{window.__walkDone=true;});});
  await page.waitForFunction(()=>window.__walkDone);let calls=await page.evaluate(()=>window.__actorCalls);assert(calls.length>=5&&calls.every(x=>x.dir===-1));
  await page.evaluate(()=>{window.__actorCalls=[];G.hero.face=-1;window.__walkDone=false;Engine.walkTo(420).then(()=>{window.__walkDone=true;});});
  await page.waitForFunction(()=>window.__walkDone);calls=await page.evaluate(()=>window.__actorCalls);assert(calls.length>=5&&calls.every(x=>x.dir===1));assert(await page.evaluate(()=>G.hero.face===undefined));
  // 실제 행거 누르기 → 잠옷 전환 → 침대 누르기의 연결을 검사한다.
  await page.evaluate(()=>{G.s=Life.create('검토','보리');G.pro={active:true,me:'검토',cat:'보리'};G.fade=0;Object.assign(Home.H,{pro:true,proFur:true,pajamas:false,hoodieHung:false,rackOK:true,bedOK:false,inBed:false,lock:false,packing:false,catAct:'still',skyOverride:'winter'});Home.enter('bedroom',{mode:'pro',heroX:300,catRoom:'bedroom',catX:560,catY:336});window.__actorCalls=[];});
  await page.waitForFunction(()=>G.hot.some(x=>x.id==='rack'));
  await clickHot('rack');await page.waitForFunction(()=>Home.H.hoodieHung&&Home.H.pajamas&&!G.acting&&G.fade===0);
  assert(await page.evaluate(()=>Home.H.proFur&&window.__actorCalls.some(x=>x.v==='pajamas')));
  await page.locator('#world').screenshot({path:path.join(output,remote?'v8-live-pajamas-standing.png':'v8-pajamas-standing.png')});
  await page.evaluate(()=>{Home.H.bedOK=true;Home.wait(['bed']).then(()=>{Home.H.inBed=true;Home.H.mode='night';Home.H.awake=false;G.hero.visible=false;});});
  await page.waitForFunction(()=>G.hot.some(x=>x.id==='bed'));await clickHot('bed');
  await page.waitForFunction(()=>Home.H.inBed&&window.__beds.some(x=>x.sleeping&&x.pajamas&&!x.awake));
  await page.locator('#world').screenshot({path:path.join(output,remote?'v8-live-pajamas-sleeping.png':'v8-pajamas-sleeping.png')});
  assert(await page.evaluate(()=>G.images.v8Pajamas.complete&&G.images.v8BedPajamas.complete));
  if(!remote){const offline=await browser.newPage();offline.on('pageerror',e=>errors.push(String(e)));await offline.goto(pathToFileURL(path.join(root,'dist/downloads/Cat-at-the-Door.html')).href,{waitUntil:'load'});await offline.evaluate(()=>Game.testStart(()=>{G.s=Life.create('검토','보리');Home.H.pro=true;Home.H.pajamas=true;Home.H.inBed=true;Home.enter('bedroom',{mode:'night'});}));assert(await offline.evaluate(()=>G.images.v8Pajamas.complete&&G.images.v8BedPajamas.complete&&window.__LIFE_ASSETS.v8Pajamas.startsWith('data:image/png;base64,')));await offline.close();}
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  const result={base,grandmaReturnWalkFrames:grandma.length,grandmaFacesOwnDoor:true,mapFollowsMovement:true,mapDragBothDirections:true,heroBothDirections:true,staleFacingCleared:true,realHangerChangesToPajamas:true,furStaysOnHungHoodie:true,pajamaBed:true,offlineEmbedded:!remote,errors,missing};
  fs.writeFileSync(path.join(output,remote?'v8-actors-live.json':'v8-actors-local.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
 }finally{await browser.close();if(server)await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
