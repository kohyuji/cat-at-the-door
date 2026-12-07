const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const Music=require('../src/life-music.js');
const root=path.resolve(__dirname,'..');
test('일상 음원과 프롤로그 전용곡의 해시가 웹·오프라인 자산 키와 일치한다',()=>{
 const {availableAudio}=require('../tools/music-assets.cjs');
 const files=availableAudio(),manifest=require('../assets/music/manifest.json');
 assert.equal(Object.keys(files).length,16);assert.equal(manifest.audio.length,16);
 for(const {id,file,sha256} of manifest.audio){
  assert.equal(files[id],file);
  const bytes=fs.readFileSync(path.join(root,file));assert.equal(bytes.subarray(0,4).toString(),'OggS');
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),sha256);
 }
 assert.equal(manifest.audio.find(x=>x.id==='map').sha256,'5abb225d7a1954f46503f4707f73242972f1dc2f0e2505c0bf562763e706d193');
 assert.equal(Music.resolve('cinema'),Music.resolve('cafe'));
 assert.notEqual(Music.resolve('hoesik'),Music.resolve('karaoke'));
 assert.equal(Music.resolve('hall'),'wedding');
});
test('프롤로그는 장소보다 우선하며 검은 화면·방·가게·귀가까지 같은 곡이다',()=>{
 const ctx={document:{getElementById:()=>({hidden:true,className:''}),addEventListener(){}},G:{place:'title',pro:{active:true}},Home:{H:{pro:false}}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,'src/life-music.js'),'utf8'),ctx);
 for(const place of ['title','bedroom','street','shop','living','train']){ctx.G.place=place;assert.equal(ctx.Music.pick(),'prologue',place);}
 ctx.G.pro.active=false;ctx.Home.H.pro=false;ctx.G.place='living';assert.equal(ctx.Music.pick(),'home');
 ctx.Home.H.pro=true;assert.equal(ctx.Music.pick(),'prologue');
});
test('집·상담·짧은 이동·날씨·징글·음소거가 현재 곡을 되감지 않는다',async()=>{
 let clock=0,muted=false,tick;
 const handlers={},audios=[];
 class Audio{
  constructor(){this.paused=true;this.currentTime=0;this.volume=0;audios.push(this);}
  addEventListener(){} play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}
 }
 const ctx={Audio,Date:{now:()=>clock},setInterval:fn=>{tick=fn;},document:{getElementById:()=>({hidden:true,className:''}),addEventListener:(k,v)=>{handlers[k]=v;}},
  UI:{isMuted:()=>muted},G:{place:'living',s:null},Home:{H:{mode:'morning'},sky:()=>ctx.Home.H.skyOverride||'day'}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,'src/life-music.js'),'utf8'),ctx);
 handlers.pointerdown();await Promise.resolve();
 audios[0].currentTime=12;
 for(const place of ['bedroom','corridor','street','living']){ctx.G.place=place;clock+=100;tick();assert.equal(ctx.Music.current(),'home');assert.equal(ctx.Music.snapshot().position,12);}
 ctx.G.place='map';clock+=100;tick();await Promise.resolve();assert.equal(ctx.Music.current(),'map');
 const map=audios.find(a=>a.src.endsWith('/map.ogg'));map.currentTime=7;
 ctx.G.place='train';clock+=100;tick();await Promise.resolve();assert.equal(ctx.Music.current(),null);assert.equal(ctx.Music.snapshot().active.length,0);assert.equal(ctx.Music.snapshot().train,true);assert.equal(map.currentTime,7);
 ctx.G.place='map';clock+=100;tick();await Promise.resolve();assert.equal(ctx.Music.current(),'map');assert.equal(map.currentTime,7);assert.equal(ctx.Music.snapshot().train,false);
 ctx.G.place='living';clock+=100;tick();await Promise.resolve();assert.equal(ctx.Music.current(),'home');
 ctx.Home.H.skyOverride='storm';tick();await Promise.resolve();assert.equal(ctx.Music.snapshot().rain,true);assert.equal(ctx.Music.snapshot().position,12);
 ctx.Music.effect('goal');await Promise.resolve();assert.equal(ctx.Music.snapshot().position,12);
 muted=true;tick();assert.equal(ctx.Music.snapshot().paused,true);
 muted=false;clock+=100;tick();await Promise.resolve();assert.equal(ctx.Music.snapshot().paused,false);assert.equal(ctx.Music.snapshot().position,12);
 ctx.G.place='office';clock+=100;tick();await Promise.resolve();clock+=3000;tick();
 assert.equal(ctx.Music.snapshot().active.length,1);
 const office=audios.find(a=>a.src.endsWith('/office.ogg'));office.currentTime=17;
 ctx.G.place='consult';clock+=100;tick();assert.equal(ctx.Music.snapshot().position,17);
 ctx.G.place='living';clock+=100;tick();await Promise.resolve();assert.equal(ctx.Music.snapshot().position,12);
 ctx.G.place='cinema';clock+=100;tick();await Promise.resolve();ctx.G.place='hall';clock+=100;tick();await Promise.resolve();
 assert(ctx.Music.snapshot().active.length<=2);clock+=3000;tick();assert.equal(ctx.Music.snapshot().active.length,1);
 assert.equal(ctx.Music.snapshot().errors.length,0);
});
test('출근 준비는 기존 집 곡, 퇴근 후와 잠자리는 같은 새 저녁 곡이다',()=>{
 const ctx={document:{getElementById:()=>({hidden:true,className:''}),addEventListener(){}},G:{place:'living',s:{day:1,phase:'morning',minute:460}},Home:{H:{mode:'morning'}}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,'src/life-music.js'),'utf8'),ctx);
 assert.equal(ctx.Music.pick(),'home');
 ctx.G.s.phase='evening';ctx.Home.H.mode='evening';assert.equal(ctx.Music.pick(),'evening');
 ctx.Home.H.mode='night';ctx.G.place='bedroom';assert.equal(ctx.Music.pick(),'evening');
 ctx.G.s.phase='weekend';ctx.Home.H.mode='weekend';ctx.G.s.minute=800;assert.equal(ctx.Music.pick(),'home');
 ctx.G.s.minute=1200;assert.equal(ctx.Music.pick(),'evening');
 ctx.G.pro={active:true};assert.equal(ctx.Music.pick(),'prologue');
});
