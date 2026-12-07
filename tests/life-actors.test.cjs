'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
test('한 프레임 안에 끝나는 짧은 걸음도 이동 방향을 보고 이전 시선은 남기지 않는다',async()=>{
 let next;
 const canvas={style:{},getContext:()=>({setTransform(){},fillRect(){}}),addEventListener(){}},wrap={clientWidth:640,clientHeight:360};
 const ctx={Promise,Math,console,setTimeout,requestAnimationFrame:f=>{next=f;},window:{innerWidth:1000,innerHeight:700,devicePixelRatio:1,addEventListener(){}},
  document:{getElementById:id=>id==='world'?canvas:wrap,documentElement:{style:{setProperty(){}}}},UI:{placePointer(){},busy:()=>false,chips(){}},View:{fx(){}}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,'src/life-engine.js'),'utf8'),ctx);
 ctx.Engine.init();next(1000);
 const h=ctx.G.hero;h.x=300;h.dir=1;h.face=1;
 let arrived=ctx.Engine.walkTo(299);next(1016);await arrived;
 assert.equal(h.x,299);assert.equal(h.dir,-1);assert.equal(h.face,undefined);
 h.face=-1;arrived=ctx.Engine.walkTo(300);next(1032);await arrived;
 assert.equal(h.dir,1);assert.equal(h.face,undefined);
 h.tx=200;next(1048);assert(h.x<300);assert.equal(h.dir,-1);assert.equal(h.walking,true);
 h.tx=400;next(1064);assert.equal(h.dir,1);assert.equal(h.walking,true);
});
test('잠옷은 기존과 같은 발 기준으로 좌우 걷기·서기를 그리고 침대의 눈 상태도 구분한다',()=>{
 const calls=[],draws=[],extras=[],ctx={Math,PixelArt:{native:(...a)=>{calls.push(a);return true;},extra:(...a)=>extras.push(a)}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,'src/life-view.js'),'utf8'),ctx);
 const c={save(){},restore(){},translate(){},scale(){},drawImage:(...a)=>draws.push(a)};
 for(const dir of [-1,1]){
  for(const t of [0,.1,.2,.3,.4,.5,.6,.7])ctx.View.person(c,{},300,334,'pajamas',dir,t,'walk',2.35);
  ctx.View.person(c,{},300,334,'pajamas',dir,0,'stand',2.35);
 }
 assert(calls.every(a=>a[1]==='pajamas'&&a[4]===334&&a[5]===4));
 assert(calls.slice(0,9).every(a=>a[6]));assert(calls.slice(9).every(a=>!a[6]));
 assert.equal(new Set(calls.slice(0,8).map(a=>a[2])).size,8);
 const im={width:1636,height:486},G={images:{v8BedPajamas:im}};
 ctx.View.bed(c,G,true,false,0,false,true,true);ctx.View.bed(c,G,true,false,0,false,false,true);
 assert.equal(draws[0][0],im);assert.equal(draws[0][1],0);assert.equal(draws[1][1],818);
 ctx.View.bed(c,G,true,false,0,false,true,false);assert.equal(extras[0][1],'bedAwake');
});
