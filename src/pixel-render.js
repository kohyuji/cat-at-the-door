/* 인물·고양이·소품의 픽셀 그림. 기차 외에는 발/바닥 중앙을 기준으로 그린다.
   좌표는 640×360 기준이고 t와 walk는 초 단위다. */
var PixelArt = (function () {
  'use strict';
  // R4: generated PNGs stay untouched. Tight source rectangles avoid neighbouring
  // poses; a shared source-pixel scale keeps heads and paws the same size.
  var images={}, peopleScale=.28, catScale=.205;
  var assetSources={r4People:'assets/r4-people-pixel.png',r4Cats:'assets/r4-cats-pixel.png',r4Props:'assets/r4-props-pixel.png',r4Actions:'assets/r4-actions-pixel.png',r4Seated:'assets/r4-seated-pixel.png',r4Portraits:'assets/r4-portraits-approved-cords.png',r4PortraitBase:'assets/r4-portraits-approved.png',r4Scenes:'assets/r4-scenes-urban.png',r4Outdoors:'assets/r4-outdoors-urban.png',
    // codex-v5(R5·R6)에서 가져온 그림: 주인공 움직임, 청소, 돌봄, 지하철 사람들과 tools/build-extras.py로 자른 조각들
    // v7부터 주인공 그림은 같은 그림을 두 배 촘촘하게 다시 뽑은 96×128 칸(점 하나가 화면 2점)이다
    r6People:'assets/v7/r6-people-v2-2px.png',r6Clean:'assets/v7/r6-clean-v2-2px.png',r6Care:'assets/v7/r6-care-v2-2px.png',r6Wet:'assets/v7/r6-wet-v2-2px.png',r6Transit:'assets/v7/r6-transit-v2-2px.png',r6Extras:'assets/r6-extras.png',
    // v7: 새 사람, 주인공 추가 동작, 고양이 새 자세, 소품, 대화 얼굴, 장소 배경 (docs/v7-art)
    v7People:'assets/v7/v7-people-2px.png',v7Hero:'assets/v7/v7-hero-2px.png',v7Seated:'assets/v7/v7-seated.png',v7Portraits:'assets/v7/v7-portraits.png',v7Portraits2:'assets/v7/v7-portraits-2.png',v7Cats:'assets/v7/v7-cats.png',v7Props:'assets/v7/v7-props.png',v7Receipt:'assets/v7/v7-vet-receipt.png',v7DoorOpen:'assets/v7/v7-corridor-door-open.png',v7Chair:'assets/v7/v7-cafe-chair.png',
    // v7 둘째 묶음 (docs/v7-art 10번): 손짓 안내 손, 소품 둘째 장, 앱 아이콘, 우산을 쥔 사람과 원피스, 우산
    v7Guide:'assets/v7/v7-guide.png',v7Props2:'assets/v7/v7-props-2.png',v7Icons:'assets/v7/v7-app-icons.png',v7UmbPoses:'assets/v7/v7-umbrella-poses-2px.png',v7Umbrellas:'assets/v7/v7-umbrellas-2px.png',
    bgMap:'assets/v7/v7-bg-map.png',bgCorridor:'assets/v7/v7-bg-corridor.png',bgVetWait:'assets/v7/v7-bg-vet-wait.png',bgVetExam:'assets/v7/v7-bg-vet-exam.png',bgHoesik:'assets/v7/v7-bg-hoesik.png',bgKaraoke:'assets/v7/v7-bg-karaoke.png',bgAtm:'assets/v7/v7-bg-atm.png',bgLobby:'assets/v7/v7-bg-wedding-lobby.png',bgBanquet:'assets/v7/v7-bg-wedding-banquet.png',bgPark:'assets/v7/v7-bg-park.png',bgCinema:'assets/v7/v7-bg-cinema.png',bgCafe:'assets/v7/v7-bg-cafe.png',bgDesk:'assets/v7/v7-bg-desk.png'};
  assetSources.v8Pajamas='assets/v8/v8-pajamas-2px.png';
  assetSources.v8BedPajamas='assets/v8/v8-bed-pajamas.png';
  // r6-extras.png 안의 조각 자리 (tools/build-extras.py 결과)
  var EXTRA={"bedDoorClosed":[0,0,118,253],"livDoorClosed":[120,0,118,253],"bedDoorOpen":[240,0,145,290],"livDoorOpen":[387,0,145,290],"bedEmpty":[534,0,304,160],"bedAwake":[840,0,818,486],"bedAsleep":[0,488,818,486],"umbrella":[820,488,261,254],"charcoal":[1083,488,191,252],"catPortrait":[0,976,677,936],"broom":[679,976,267,347],"mop":[948,976,293,349],"robot":[1243,976,281,237],"autoToy":[0,1914,287,281],"autoToyWorn":[289,1914,438,223]};
  // 사람 칸 그림. unit은 예전 48×64 칸 기준의 배율(화면 4점)이고, 칸 크기는 파일 너비에서 읽는다.
  // 96×128 칸이면 점 하나가 화면 2점이 된다. 발끝(칸 너비의 1/2, 높이의 62/64)을 기준점으로 그린다.
  var NATIVE={people:['r6People',8],clean:['r6Clean',4],care:['r6Care',4],wet:['r6Wet',4],transit:['r6Transit',2],v7people:['v7People',8],v7hero:['v7Hero',8],umb:['v7UmbPoses',8]};
  NATIVE.pajamas=['v8Pajamas',8];
  function nativeCell(kind){var n=NATIVE[kind],im=n&&images[n[0]];if(!ready(im))return null;var cw=(im.naturalWidth||im.width)/n[1];return {im:im,cols:n[1],cw:cw,ch:cw*4/3};}
  function native(c,kind,index,x,y,unit,flip){var k=nativeCell(kind);if(!k)return false;var d=unit*48/k.cw,sx=index%k.cols*k.cw,sy=Math.floor(index/k.cols)*k.ch;c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));if(flip)c.scale(-1,1);c.drawImage(k.im,sx,sy,k.cw,k.ch,-k.cw/2*d,-k.ch*62/64*d,k.cw*d,k.ch*d);c.restore();return true;}
  // 칸의 일부만 다시 그린다(물건을 안은 손을 물건 위에 덮을 때). part는 96×128 칸 기준 [x,y,w,h].
  function nativePart(c,kind,index,part,x,y,unit,flip){var k=nativeCell(kind);if(!k)return false;var d=unit*48/k.cw,f=k.cw/96,sx=index%k.cols*k.cw,sy=Math.floor(index/k.cols)*k.ch;c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));if(flip)c.scale(-1,1);c.drawImage(k.im,sx+part[0]*f,sy+part[1]*f,part[2]*f,part[3]*f,(part[0]*f-k.cw/2)*d,(part[1]*f-k.ch*62/64)*d,part[2]*f*d,part[3]*f*d);c.restore();return true;}
  // v7 소품·고양이·얼굴 칸 (assets/v7, 칸 안 그림의 자리)
  var V7PROPS=[[8,45,176,166],[200,45,176,166],[392,45,176,166],[584,50,176,155],[776,54,176,147],[968,66,176,124],[1160,65,176,125],[1352,46,176,163],[33,264,126,240],[225,264,126,240],[392,346,176,76],[584,340,176,88],[776,336,176,96],[968,343,176,81],[1160,354,176,60],[1352,321,176,125],[8,591,176,98],[200,585,176,109],[392,579,176,121],[584,592,176,95]];
  // 소품 둘째 장 (v7-props-2.png, Q00~Q08): 칸 안 그림의 자리
  var V7PROPS2=[[33,8,125,240],[200,12,176,231],[450,32,60,192],[597,73,150,110],[776,92,176,72],[972,51,168,154],[1165,67,165,121],[1352,78,176,99],[36,279,120,210]];
  var V7CATS=[[8,102,176,119],[200,112,176,109],[394,83,172,138],[584,129,176,92],[776,102,176,119],[968,104,176,117],[1160,112,176,109]];
  // 소품 i를 바닥 가운데 (x,y)에 너비 w로 (높이는 그림 비율대로). h를 주면 그 상자에 맞춘다.
  function v7prop(c,i,x,y,w,h,flip){var a=V7PROPS[i],im=images.v7Props;if(!a||!ready(im))return false;return cut(c,im,a,x,y,w,h||w*a[3]/a[2],flip);}
  // 상자(x,y,w,h) 안에 비율을 지켜 가운데 아래로 맞춘다
  function v7propIn(c,i,x,y,w,h){var a=V7PROPS[i];if(!a)return false;var k=Math.min(w/a[2],h/a[3]);return v7prop(c,i,x+w/2,y+h,a[2]*k,a[3]*k);}
  function v7prop2(c,i,x,y,w,h,flip){var a=V7PROPS2[i],im=images.v7Props2;if(!a||!ready(im))return false;return cut(c,im,a,x,y,w,h||w*a[3]/a[2],flip);}
  function v7prop2In(c,i,x,y,w,h){var a=V7PROPS2[i];if(!a)return false;var k=Math.min(w/a[2],h/a[3]);return v7prop2(c,i,x+w/2,y+h,a[2]*k,a[3]*k);}
  function v7cat(c,i,x,y,w,flip){var a=V7CATS[i],im=images.v7Cats;if(!a||!ready(im))return false;return cut(c,im,a,x,y,w,w*a[3]/a[2],flip);}
  // 장소 배경(1280×720)을 화면 전체에 그린다
  function bg(c,key){var im=images[key];if(!ready(im))return false;c.save();c.imageSmoothingEnabled=false;c.drawImage(im,0,0,640,360);c.restore();return true;}
  function v7img(key){var im=images[key];return ready(im)?im:null;}
  // 조각 하나를 바닥 가운데 기준으로 너비 w에 맞춰 그린다
  function extra(c,key,x,y,w,flip){var a=EXTRA[key],im=images.r6Extras;if(!a||!ready(im))return false;return cut(c,im,a,x,y,w,w*a[3]/a[2],flip);}
  function extraRect(c,key,x,y,w,h){var a=EXTRA[key],im=images.r6Extras;if(!a||!ready(im))return false;c.save();c.imageSmoothingEnabled=false;c.drawImage(im,a[0],a[1],a[2],a[3],Math.round(x),Math.round(y),Math.round(w),Math.round(h));c.restore();return true;}
  // 우산: 주인공 그림과 같은 픽셀 크기(u)로 그린다. (0,0)은 손잡이를 쥔 손.
  // 기울일 때도 화면을 돌리지 않고 한 칸 단위로 다시 찍어서(가장 가까운 칸) 픽셀 격자가 주인공과 같게 남는다.
  var umbMaps={},umbCache={};
  // 우산 천 색: 기본(프롤로그의 내 우산), 노란 우산, 비닐우산, 남색 우산
  var UMB_PAL={coral:['#3b2b30','#e2775e','#f2a083','#b9533f','#c4664f'],yellow:['#4a3b22','#e6bf3a','#f5da7a','#b38f2b','#b38f2b'],clear:['#8c98a2','rgba(214,226,232,.62)','rgba(240,246,249,.78)','#b4c0c8','#9aa6ae'],navy:['#232838','#3f5a86','#5d7bab','#2c4064','#5a4636']};
  // shaft: 손잡이에서 천까지 대의 길이 (기본 16칸). 머리 위로 든 손에 쥘 때는 짧게 써서 천이 머리 바로 위에 온다.
  function umbrellaMap(kind,shaft){
    kind=UMB_PAL[kind]?kind:'coral'; shaft=shaft||16;
    var mk=kind+':'+shaft;
    if(umbMaps[mk])return umbMaps[mk];
    var P=UMB_PAL[kind],m={},W=31,cx=15,dark=P[0],coral=P[1],light=P[2],rib=P[3];
    function px(xx,yy,col){m[(xx-cx)+','+yy]=col;}
    // 손잡이(J)와 대
    for(var k=-shaft;k<0;k++)px(cx,k,'#7d7f86');px(cx,0,dark);px(cx,1,dark);px(cx-1,2,dark);px(cx-2,2,dark);px(cx-3,1,dark);
    px(cx-1,1,P[4]);px(cx-2,1,P[4]);
    // 천: 위가 둥근 반원
    var top=-shaft-13,h=12;
    for(var yy=0;yy<=h;yy++){var half=Math.round(Math.sqrt(Math.max(0,1-Math.pow((h-yy)/h,2)))*15);for(var xx=cx-half;xx<=cx+half;xx++){var edge=xx===cx-half||xx===cx+half||yy===0;px(xx,top+yy,edge?dark:(yy<4?light:coral));}}
    // 아래 물결 테두리
    for(var xx2=0;xx2<W;xx2++){var wave=(xx2%5===0||xx2%5===4)?1:0;px(xx2,top+h+1-wave,dark);if(!wave)px(xx2,top+h,coral);}
    // 살
    [[cx,0],[cx-8,-1],[cx+8,1]].forEach(function(r){for(var yy3=2;yy3<=h;yy3++){var xx3=Math.round(r[0]+(r[1]*(yy3-2))/3);if(r[1]===0)xx3=cx;px(xx3,top+yy3,rib);}});
    px(cx,top-1,dark);px(cx,top-2,dark);
    return umbMaps[mk]=m;
  }
  var UMB_R=36;
  function umbrellaSprite(angle,kind,shaft){
    var key=Math.round(angle*40),ck=(kind||'coral')+':'+key+':'+(shaft||16);
    if(umbCache[ck])return umbCache[ck];
    if(typeof document==='undefined')return null;
    var m=umbrellaMap(kind,shaft),a=key/40,co=Math.cos(a),si=Math.sin(a),S=UMB_R*2,cv=document.createElement('canvas');
    cv.width=S;cv.height=S;var g=cv.getContext('2d');
    for(var Y=-UMB_R;Y<UMB_R;Y++)for(var X=-UMB_R;X<UMB_R;X++){
      var sx=co*(X+.5)+si*(Y+.5),sy=-si*(X+.5)+co*(Y+.5),col=m[Math.floor(sx)+','+Math.floor(sy)];
      if(col){g.fillStyle=col;g.fillRect(X+UMB_R,Y+UMB_R,1,1);}
    }
    return umbCache[ck]=cv;
  }
  // v7-umbrellas-2px.png: 96×96 칸 넷(산호색, 노랑, 비닐, 남색), 쥐는 점이 칸의 (48,88). 대 길이는 그림에 들어 있다.
  // 기울일 때는 칸의 점을 한 점씩 돌려 다시 찍는다 (사람 그림과 같은 2배 촘촘한 격자가 그대로 남는다).
  var UMB_CELL={coral:0,yellow:1,clear:2,navy:3},UMB_GRIP=[48,88],umbSrc={},umbArtCache={};
  function umbrellaSrc(kind){
    var im=images.v7Umbrellas;if(!ready(im)||typeof document==='undefined')return null;
    var i=UMB_CELL[kind];if(i===undefined)i=0;if(umbSrc[i]!==undefined)return umbSrc[i];
    var cs=(im.naturalWidth||im.width)/4,cv=document.createElement('canvas');cv.width=cs;cv.height=cs;var g=cv.getContext('2d');
    g.drawImage(im,i*cs,0,cs,cs,0,0,cs,cs);var d=null;try{d=g.getImageData(0,0,cs,cs).data;}catch(e){d=null;}
    return umbSrc[i]={cs:cs,cv:cv,d:d,gx:UMB_GRIP[0]*cs/96,gy:UMB_GRIP[1]*cs/96};
  }
  function umbrellaArt(c,x,y,angle,u,kind){
    var src=umbrellaSrc(kind);if(!src)return false;
    var k=u*48/src.cs,key=Math.round((angle||0)*40),a=key/40;
    c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));
    if(!src.d||!key){c.rotate(a);c.drawImage(src.cv,-src.gx*k,-src.gy*k,src.cs*k,src.cs*k);c.restore();return true;}
    var ck=(kind||'coral')+':'+key,sp=umbArtCache[ck];
    if(!sp){
      var R=Math.ceil(Math.sqrt(src.gx*src.gx+src.gy*src.gy))+2,S=R*2,cv=document.createElement('canvas');cv.width=S;cv.height=S;
      var g=cv.getContext('2d'),out=g.createImageData(S,S),o=out.data,co=Math.cos(a),si=Math.sin(a),cs=src.cs,d=src.d;
      for(var Y=-R;Y<R;Y++)for(var X=-R;X<R;X++){
        var sx=Math.floor(co*(X+.5)+si*(Y+.5)+src.gx),sy=Math.floor(-si*(X+.5)+co*(Y+.5)+src.gy);
        if(sx<0||sy<0||sx>=cs||sy>=cs)continue;var p=(sy*cs+sx)*4;if(!d[p+3])continue;var q=((Y+R)*S+X+R)*4;
        o[q]=d[p];o[q+1]=d[p+1];o[q+2]=d[p+2];o[q+3]=d[p+3];
      }
      g.putImageData(out,0,0);sp=umbArtCache[ck]={cv:cv,R:R};
    }
    c.drawImage(sp.cv,-sp.R*k,-sp.R*k,sp.R*2*k,sp.R*2*k);c.restore();return true;
  }
  function umbrellaReady(){return ready(images.v7Umbrellas);}
  function umbrella(c,x,y,angle,u,kind,shaft){
    if(umbrellaArt(c,x,y,angle,u,kind))return;
    var sp=umbrellaSprite(angle||0,kind,shaft);
    if(sp){c.save();c.imageSmoothingEnabled=false;c.drawImage(sp,Math.round(x)-UMB_R*u,Math.round(y)-UMB_R*u,UMB_R*2*u,UMB_R*2*u);c.restore();return;}
    var m=umbrellaMap(kind,shaft);c.save();c.translate(Math.round(x),Math.round(y));c.rotate(angle||0);c.scale(u,u);
    for(var k in m){var p=k.split(',');c.fillStyle=m[k];c.fillRect(+p[0],+p[1],1,1);}
    c.restore();
  }
  var peopleRects=[[54,30,105,206],[246,30,98,206],[438,30,98,206],[630,30,103,194],[822,30,104,206],[1014,30,99,206],[1205,30,98,206],[1399,30,102,205],[54,286,105,205],[246,286,98,205],[438,286,98,205],[630,286,103,193],[822,286,104,205],[1014,286,98,205],[1206,286,97,205],[1399,286,102,202],[54,536,93,206],[218,564,136,167],[413,560,134,171],[583,569,131,159],[751,632,218,90],[1013,599,113,123],[1188,539,124,199],[1388,544,106,194],[45,796,104,209],[236,801,99,204],[426,794,99,211],[615,801,103,204],[814,791,94,214],[994,829,113,175],[1182,830,131,174],[1370,829,119,175]];
  var catRects=[[40,105,139,120],[232,106,140,119],[424,108,140,117],[614,108,141,117],[806,109,141,117],[994,105,144,121],[1185,109,145,117],[1375,110,147,115],[40,360,139,129],[224,391,142,101],[420,365,139,118],[611,331,128,120],[807,322,130,107],[989,341,136,131],[1180,371,140,121],[1374,392,140,99],[40,605,125,129],[231,605,126,129],[420,660,132,75],[609,657,131,78],[792,613,136,122],[987,662,135,73],[1188,614,138,121],[1380,607,136,127],[23,876,158,99],[228,874,141,110],[412,862,139,129],[599,864,139,127],[800,861,109,130],[992,884,125,109],[1180,852,114,139],[1374,908,123,83]];
  var propRects=[[35,69,148,187],[216,108,153,145],[401,121,160,124],[590,108,163,137],[783,121,163,125],[1001,59,94,199],[1150,128,170,121],[1354,68,147,189],[18,369,174,142],[208,369,176,142],[427,316,106,199],[584,304,169,204],[777,361,164,150],[961,304,173,214],[1152,351,181,168],[1366,344,129,175],[17,564,182,196],[251,556,83,204],[423,577,111,176],[571,589,190,155],[786,586,149,158],[984,585,134,163],[1143,588,184,163],[1350,607,162,138],[18,826,173,151],[215,850,144,117],[384,822,171,161],[570,826,189,157],[786,800,160,202],[991,793,109,204],[1143,843,175,129],[1338,838,181,137]];
  var actionRects=[[70,55,169,267],[384,55,169,267],[695,55,204,267],[1010,55,188,267],[70,378,168,264],[384,381,200,261],[686,392,189,250],[1012,379,168,263],[69,758,181,96],[396,752,150,100],[693,759,187,90],[1014,757,171,102],[47,1037,228,152],[371,1006,202,189],[685,1033,214,152],[1065,988,89,220]];
  var seatedRects=[[71,30,169,276],[385,30,168,276],[698,30,179,276],[1012,30,168,276],[73,348,165,264],[387,351,164,261],[701,348,164,264],[1015,351,163,261],[71,657,169,277],[385,657,168,276],[698,657,169,277],[1012,657,168,277],[75,976,142,262],[389,978,155,260],[702,977,141,261],[1017,978,151,260]];
  // Widths are in the existing PixelArt local coordinates (feet/base at y=0).
  var props={foodBag:[0,27],wetFood:[1,26],bowlEmpty:[2,30],bowlFull:[3,30],water:[4,30],waterBottle:[5,21],toy:[6,23],litterBag:[7,28],litterTray:[8,51],litterDirty:[9,51],scoop:[10,18],suit:[11,31],hoodieFolded:[12,34],hoodie:[13,34],briefcase:[14,31],roller:[15,23],umbrella:[16,60],umbrellaFolded:[17,17],phone:[18,18],laptop:[19,55],notebook:[20,31],sheet:[21,24],document:[21,24],laundryBasket:[22,46],plateDirty:[23,34],plate:[24,34],sponge:[25,19],crate:[26,39],cozyBox:[27,51],chair:[28,29],coatRack:[29,29],pillow:[30,43],blanketFolded:[31,48]};
  function setImages(next){if(next)images=next;return images;}
  function ready(im){return !!(im&&im.complete!==false&&(im.naturalWidth||im.width));}
  function portrait(c,variant,x,y,w,h){if(variant==='cat'&&ready(images.r6Extras)){var ca=EXTRA.catPortrait,cw=Math.min(w*.92,h*ca[2]/ca[3]);return extra(c,'catPortrait',x+w/2,y+h,cw);}var im=ready(images.r4PortraitBase)?images.r4PortraitBase:images.r4Portraits;if(!ready(im))return false;var map={me:0,hoodie:0,suit:1,lead:2,boss:2,peer:3,customerA:4,commuterA:4,customerB:5,commuterB:5,customerC:6,commuterC:6,cat:7},i=map[variant]===undefined?0:map[variant],iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,sw=iw/4,sh=ih/2;
    var dw=Math.round(Math.min(w,h*sw/sh)),dh=Math.round(dw*sh/sw),dx=Math.round(x+(w-dw)/2),dy=Math.round(y+h-dh);c.save();c.imageSmoothingEnabled=false;c.drawImage(im,(i%4)*sw,Math.floor(i/4)*sh,sw,sh,dx,dy,dw,dh);
    // Keep the user's exact approved face pixels. Only the hoodie below the chin
    // comes from the generated colour correction; the other seven cells use base.
    if(i===0&&im===images.r4PortraitBase&&ready(images.r4Portraits)){var split=330,top=Math.round(dh*split/sh);c.drawImage(images.r4Portraits,0,split,384,512-split,dx,dy+top,dw,dh-top);}
    c.restore();return true;}
  function cut(c,im,a,x,y,w,h,flip){if(!ready(im))return false;c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));if(flip)c.scale(-1,1);c.drawImage(im,a[0],a[1],a[2],a[3],Math.round(-w/2),Math.round(-h),Math.round(w),Math.round(h));c.restore();return true;}
  function generatedPerson(c,x,y,variant,dir,t,pose){
    if(!ready(images.r4People))return false;
    if(pose==='sit'&&ready(images.r4Seated)){var si=variant==='suit'?Math.floor((t||0)*2)%4:variant==='customerA'?4:variant==='customerB'?5:variant==='customerC'?6:variant==='peer'?7:variant==='commuterA'?12:variant==='commuterB'?13:variant==='commuterC'?14:variant==='boss'||variant==='lead'?15:8+Math.floor((t||0)*1.2)%4,sa=seatedRects[si],left=si>=4&&si<8||si>=12;
      cut(c,images.r4Seated,sa,x,y,sa[2]*.178,sa[3]*.178,left?dir>0:dir<0);
      if(si>=8&&si<12){c.save();c.translate(Math.round(x),Math.round(y));c.scale(dir<0?-1:1,1);r(c,0,-27,1,4,'#9c5d52');r(c,2,-27,1,4,'#9c5d52');c.restore();}return true;}
    if(ready(images.r4Actions)&&((variant==='suit'&&pose==='sit')||pose==='kneel'||pose==='care')){
      var ai=pose==='sit'?Math.floor((t||0)*2)%4:4+Math.floor((t||0)*3)%4,aa=actionRects[ai];
      return cut(c,images.r4Actions,aa,x,y,aa[2]*.168,aa[3]*.168,dir<0);
    }
    var moving=pose==='walk'||pose==='umbrellaWalk',frame=moving?Math.floor((t||0)*10)%8:0,index;
    var npc={lead:24,boss:24,peer:25,customerA:26,customerB:27,customerC:28,commuterA:26,commuterB:27,commuterC:28};
    if(npc[variant]!==undefined){index=npc[variant];if(pose==='sit')index=variant==='customerB'||variant==='commuterB'?30:variant==='customerC'||variant==='commuterC'?31:29;}
    else if(pose==='sleep')index=20;
    else if(pose==='bedSleep')index=21;
    else if(pose==='sit')index=17;
    else if(pose==='kneel'||pose==='care')index=18+(Math.floor((t||0)*3)%2);
    else if(pose==='umbrella'||pose==='umbrellaWalk')index=moving?frame:22;
    else if(pose==='tired')index=23;
    else index=variant==='suit'?8+frame:dir===0&&!moving?16:frame;
    var a=peopleRects[index],w=a[2]*peopleScale,h=a[3]*peopleScale;
    // Only the closed eyes/shoulders are shown above the scene's single blanket.
    if(pose==='bedSleep')return cut(c,images.r4People,a,x,y-11,w,h,false);
    var ok=cut(c,images.r4People,a,x,y,w,h,index>=29?dir>0:dir<0);
    if(pose==='carry')item(c,'briefcase',x+(dir<0?-14:14),y-2,.65);
    return ok;
  }
  // v7 고양이 새 자세 (v7-cats.png 0번 줄): 지금 고양이와 같은 배율로 그린다
  var V7CAT_POSE={onSuit:0,sunBelly:1,inBox:2,flat:3,sniff:4,sick:5,strain:6};
  function generatedCat(c,x,y,dir,t,pose){
    if(V7CAT_POSE[pose]!==undefined&&ready(images.v7Cats)){var va=V7CATS[V7CAT_POSE[pose]];return cut(c,images.v7Cats,va,x,y,va[2]*catScale,va[3]*catScale,dir<0);}
    if(!ready(images.r4Cats))return false;var index=16;
    if(pose==='walk')index=Math.floor((t||0)*12)%8;
    else if(pose==='run')index=24+Math.floor((t||0)*14)%2;
    else if(pose==='jump')index=12;
    else if(/^jump[0-7]$/.test(pose))index=8+Number(pose.slice(4));
    else if(pose==='land')index=15;
    else if(pose==='sleep')index=18+Math.floor((t||0)*1.4)%2;
    else if(pose==='eat')index=20;
    else if(pose==='fear')index=21;
    else if(pose==='purr'||pose==='rub')index=22;
    else if(pose==='play')index=26+Math.floor((t||0)*4)%2;
    else if(pose==='groom')index=28;
    else if(pose==='scratch')index=29;
    else if(pose==='lookUp')index=30;
    else if(pose==='stand')index=23;
    else if(Math.floor((t||0)*2)%13===0)index=17;
    var a=catRects[index],w=a[2]*catScale,h=a[3]*catScale;
    return cut(c,images.r4Cats,a,x,y,w,h,dir<0);
  }
  function generatedItem(c,type,x,y,scale){var actions={hand:[8,17],handGrip:[9,15],handPoint:[10,17],handRest:[11,17],charger:[12,41],folder:[13,44],shoes:[14,34],umbrellaGrip:[15,10]},ap=actions[type];
    if(type==='roller'&&ready(images.r4Props)){var ra=propRects[15],rw=23*(scale||1);return cut(c,images.r4Props,ra,x,y+2*(scale||1),rw,rw*ra[3]/ra[2],false);}
    if(ap&&ready(images.r4Actions)){var aa=actionRects[ap[0]],aw=ap[1]*(scale||1);return cut(c,images.r4Actions,aa,x,y,aw,aw*aa[3]/aa[2],false);}
    var p=props[type];if(!p||!ready(images.r4Props))return false;var a=propRects[p[0]],w=p[1]*(scale||1),h=w*a[3]/a[2];
    if(type==='bowlEmpty'||type==='bowlFull'||type==='water')h=w*.4;
    if(type==='hoodieFolded')h=w*.55;
    cut(c,images.r4Props,a,x,y,w,h,false);
    if(type==='hoodie'||type==='hoodieFolded'){c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale||1,scale||1);if(type==='hoodie'){r(c,-3,-25,2,7,'#9c5d52');r(c,2,-25,2,7,'#9c5d52');}else{r(c,-6,-11,2,4,'#9c5d52');r(c,1,-11,2,4,'#9c5d52');}c.restore();}return true;}
  var C = {
    ink:'#293c48', line:'#40535d', wall:'#dedcdd', wallShade:'#b7b9c0', floor:'#b8aca3',
    paper:'#eeebe8', white:'#e7e7e9', blue:'#739eac', blueDark:'#467383', navy:'#365569',
    teal:'#8494a8', green:'#aa7972', grey:'#84909e', greyDark:'#657084', hair:'#4b4140',
    skin:'#e9b68e', skinLight:'#f4cba3', ginger:'#d89553', gingerLight:'#f0bd77',
    gingerDark:'#a96c3e', furWhite:'#f3e4c3', brown:'#8d7460', wood:'#9a8270',
    woodDark:'#72675f', glass:'#a4c3cc', night:'#455f77', food:'#8b6842'
  };
  function r(c,x,y,w,h,col) {
    if (w<=0 || h<=0) return;
    c.fillStyle=col; c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
  }
  function box(c,x,y,w,h,fill,border) {
    r(c,x,y,w,h,border||C.ink); r(c,x+1,y+1,w-2,h-2,fill);
  }
  function oval(c,x,y,rx,ry,col) {
    for(var yy=-Math.ceil(ry);yy<=Math.ceil(ry);yy++) {
      var a=1-yy*yy/(ry*ry||1); if(a<0)continue;
      var xx=Math.max(1,Math.floor(rx*Math.sqrt(a)));
      r(c,x-xx,y+yy,xx*2+1,1,col);
    }
  }
  function shadow(c,x,y,w) { oval(c,x,y,w,2,'#263a4933'); }
  function line(c,x1,y1,x2,y2,col,width) {var steps=Math.max(Math.abs(x2-x1),Math.abs(y2-y1));for(var i=0;i<=steps;i++)r(c,x1+(x2-x1)*i/(steps||1),y1+(y2-y1)*i/(steps||1),width||1,width||1,col);}
  function head(c,x,y,kind,dir,closed) {
    var hair=kind==='boss'?'#8b999d':kind==='peer'?'#61524b':kind==='commuterA'?'#434b48':kind==='commuterB'?'#8a8071':kind==='commuterC'?'#59626a':C.hair;
    var side=dir!==0;
    r(c,x-7,y-9,14,19,C.ink); r(c,x-9,y-6,18,13,C.ink);
    r(c,x-7,y-7,14,15,C.skin); r(c,x-8,y-4,16,9,C.skinLight);
    r(c,x-6,y-10,12,3,hair);r(c,x-8,y-8,16,5,hair);
    r(c,x-9,y-6,3,7,hair);r(c,x+6,y-6,3,7,hair);
    r(c,x-6,y-4,5,2,hair);r(c,x,y-5,6,2,hair);r(c,x-3,y-3,3,1,hair);
    if(kind==='peer'||kind==='commuterB'){r(c,x-10,y-4,2,12,hair);r(c,x+8,y-4,2,12,hair);}
    if(kind==='commuterC'){r(c,x-8,y-10,16,4,C.navy);r(c,x-9,y-6,18,2,C.blue);}
    if(kind==='boss'||kind==='lead') {
      box(c,x-6,y,5,4,C.skinLight,C.line);box(c,x+2,y,5,4,C.skinLight,C.line);r(c,x-1,y+1,3,1,C.line);
    } else if(closed) { r(c,x-5,y+1,3,1,C.ink);r(c,x+3,y+1,3,1,C.ink); }
    else { r(c,x-4+(side?1:0),y,2,3,C.ink);r(c,x+3+(side?1:0),y,2,3,C.ink); }
    r(c,x-1+(side?1:0),y+6,3,1,C.brown);
    r(c,x+7,y+3,2,3,C.skin);
  }
  function person(c,x,y,variant,dir,walk,pose) {
    variant=variant||'me';dir=dir===-1?-1:dir===0?0:1;walk=walk||0;pose=pose||'stand';
    if(c.canvas&&c.canvas.width<=100&&c.canvas.height<=100&&portrait(c,variant,0,0,c.canvas.width,c.canvas.height))return;
    if(generatedPerson(c,x,y,variant,dir,walk,pose))return;
    c.save();c.translate(Math.round(x),Math.round(y));c.scale(dir<0?-1:1,1);
    var suit=variant==='suit'||variant==='lead'||variant==='boss'||variant==='commuterA';
    var commuter=variant.indexOf('commuter')===0;
    var body=variant==='commuterA'?'#81959f':variant==='commuterB'?'#aaa995':variant==='commuterC'?'#688797':suit?C.navy:variant==='peer'?'#dfd8c7':C.grey;
    var shade=variant==='commuterA'?'#607884':variant==='commuterB'?'#8b927f':variant==='commuterC'?'#496b80':suit?'#273f52':variant==='peer'?'#a99f8b':C.greyDark;
    if(pose==='bedSleep') {
      // 침대에 놓인 베개를 기준으로 머리와 어깨만 그린다. 이불·침대는 장면에 하나다.
      var breath=Math.round((Math.sin(walk*1.7)+1)*.3);
      r(c,-12,-23+breath,24,14,C.ink);r(c,-10,-22+breath,20,12,body);
      r(c,-3,-29,6,9,C.skin);r(c,-2,-28,4,7,C.skinLight);
      r(c,-11,-13,9,4,shade);r(c,5,-14,7,5,C.skinLight);head(c,0,-35,variant,0,true);
      c.restore();return;
    }
    if(pose==='sleep') {
      shadow(c,0,0,30);r(c,-15,-21,28,19,C.ink);r(c,-13,-19,24,15,body);
      r(c,-19,-17,8,7,C.skin);r(c,10,-16,18,13,C.ink);r(c,11,-14,15,9,C.navy);
      r(c,26,-14,5,5,C.ink);r(c,26,-7,5,4,C.ink);head(c,-23,-17,variant,0,true);
      r(c,-12,-10,16,5,shade);r(c,1,-10,6,4,C.skinLight);
      c.restore();return;
    }
    if(pose==='kneel'){
      shadow(c,2,0,18);r(c,-11,-13,22,12,C.ink);r(c,-9,-12,18,9,C.navy);r(c,7,-8,15,7,C.ink);r(c,8,-7,12,4,C.blueDark);
      r(c,-10,-26,20,17,C.ink);r(c,-9,-25,18,14,body);r(c,-6,-28,12,5,shade);r(c,-3,-27,1,6,C.paper);r(c,3,-27,1,6,C.paper);
      r(c,-3,-33,6,8,C.skin);r(c,-2,-32,4,7,C.skinLight);r(c,-13,-23,4,13,C.ink);r(c,-12,-22,2,10,body);r(c,-12,-12,5,4,C.skinLight);
      r(c,9,-23,7,6,body);r(c,14,-20,7,4,C.skinLight);head(c,-1,-38,variant,1,false);c.restore();return;
    }
    var moving=pose==='walk'||pose==='umbrellaWalk', cycle=walk*8, step=moving?Math.sin(cycle):0;
    var bob=moving?Math.round(Math.abs(Math.sin(cycle))*1):0;
    shadow(c,0,0,12);c.translate(0,-bob);
    var left=step>.15?-2:0,right=step<-.15?-2:0,spread=Math.round(step*2);
    r(c,-7,-16,6,13+left,C.ink);r(c,2,-16,6,13+right,C.ink);
    r(c,-6,-15,4,11+left,shade);r(c,3,-15,4,11+right,shade);
    r(c,-8+spread,-3+left,8,3,C.ink);r(c,2-spread,-3+right,9,3,C.ink);
    r(c,-9,-34,18,21,C.ink);r(c,-11,-31,22,14,C.ink);
    r(c,-8,-33,16,19,body);r(c,-10,-29,20,10,body);r(c,-7,-17,14,3,shade);
    r(c,-4,-39,8,9,C.ink);r(c,-3,-39,6,7,C.skin);r(c,-2,-38,4,6,C.skinLight);
    if(suit) {
      r(c,-3,-33,6,9,C.paper);r(c,-1,-32,2,13,variant==='boss'?C.teal:C.blue);
      r(c,-6,-33,3,3,shade);r(c,3,-33,3,3,shade);r(c,-4,-29,2,6,shade);r(c,3,-29,2,6,shade);
      r(c,5,-23,3,1,C.grey);r(c,0,-18,1,1,C.grey);
    } else if(variant==='peer') {
      r(c,-4,-33,8,19,C.paper);r(c,-5,-33,2,8,shade);r(c,4,-33,2,8,shade);r(c,-2,-32,4,2,C.white);
      r(c,-3,-33,3,4,C.white);r(c,1,-33,3,4,C.white);r(c,0,-27,1,1,C.greyDark);
      r(c,2,-23,1,1,C.green);r(c,2,-19,1,1,C.green);
    } else if(commuter){
      r(c,-2,-33,4,19,shade);r(c,0,-28,1,1,C.paper);r(c,0,-22,1,1,C.paper);if(variant==='commuterC')r(c,-7,-35,14,4,C.grey);
    } else {
      r(c,-5,-34,10,3,shade);r(c,-3,-32,1,6,C.paper);r(c,3,-32,1,6,C.paper);
      r(c,-5,-23,10,5,shade);r(c,-4,-23,8,1,body);
    }
    var arm=Math.round(step*3);
    r(c,-13,-29+arm,4,14,C.ink);r(c,-12,-28+arm,2,11,body);r(c,-12,-16+arm,3,4,C.skinLight);
    if(pose==='umbrella'||pose==='umbrellaWalk'){r(c,9,-29,5,10,C.ink);r(c,10,-28,3,7,body);r(c,12,-26,7,5,C.ink);r(c,13,-25,5,3,body);r(c,17,-29,4,5,C.skinLight);}
    else{r(c,9,-29-arm,4,14,C.ink);r(c,10,-28-arm,2,11,body);r(c,10,-16-arm,3,4,C.skinLight);}
    if(pose==='sit') {r(c,-8,-12,14,7,shade);r(c,4,-9,12,5,C.ink);r(c,9,-5,8,3,C.ink);}
    head(c,0,-47,variant,dir,pose==='tired');
    if(pose==='carry'){item(c,'briefcase',14,-9,.65);}
    c.restore();
  }
  function cat(c,x,y,dir,walk,pose) {
    dir=dir===-1?-1:1;walk=walk||0;pose=pose||'stand';
    if(c.canvas&&c.canvas.width<=100&&c.canvas.height<=100&&ready(images.r4Portraits)){c.save();c.setTransform(1,0,0,1,0,0);portrait(c,'cat',0,0,c.canvas.width,c.canvas.height);c.restore();return;}
    if(generatedCat(c,x,y,dir,walk,pose))return;
    c.save();c.translate(Math.round(x),Math.round(y));c.scale(dir,1);
    var sway=Math.round(Math.sin(walk*4)*2),step=pose==='walk'?Math.sin(walk*12):0;
    if(pose!=='jump')shadow(c,-2,0,14);
    if(pose==='sleep') {
      var breath=Math.sin(walk*2)>0?1:0;
      oval(c,-3,-6,13,6+breath,C.ink);oval(c,-3,-6,12,5+breath,C.ginger);
      r(c,-12,-6,4,3,C.gingerDark);r(c,-8,-5,3,2,C.gingerDark);
      r(c,5,-13,9,11,C.ink);r(c,6,-12,7,9,C.gingerLight);r(c,6,-15,3,4,C.gingerDark);
      r(c,7,-7,3,1,C.ink);r(c,11,-7,2,1,C.ink);r(c,-6,-3,13,2,C.gingerLight);
      c.restore();return;
    }
    var fear=pose==='fear',sit=pose==='sit',jump=pose==='jump',eat=pose==='eat';
    var by=fear?-11:sit?-15:-14;
    r(c,-18,by+1+sway,3,7,C.ink);r(c,-20,by-1+sway,3,6,C.ink);
    r(c,-19,by+sway,2,6,C.ginger);r(c,-17,by+3+sway,3,6,C.gingerLight);
    r(c,-13,by,22,11,C.ink);r(c,-12,by+1,20,9,C.ginger);
    r(c,-8,by+1,3,3,C.gingerDark);r(c,-1,by+1,3,3,C.gingerDark);
    r(c,-9,-5,13,3,C.furWhite);
    if(!jump) {
      var a=step>.2?-2:0,b=step<-.2?-2:0;
      r(c,-11,-6,4,6+a,C.ink);r(c,-10,-5,2,4+a,C.gingerLight);r(c,-11,-2+a,4,2,C.furWhite);
      r(c,3,-6,4,6+b,C.ink);r(c,4,-5,2,4+b,C.gingerLight);r(c,3,-2+b,4,2,C.furWhite);
      if(sit)r(c,-11,-10,11,9,C.ginger);
    } else {r(c,-9,-5,5,3,C.furWhite);r(c,1,-5,5,3,C.furWhite);}
    var hy=eat?-10:fear?-13:-19;
    r(c,3,hy,14,12,C.ink);r(c,4,hy+1,12,10,C.gingerLight);
    if(!fear) {
      r(c,3,hy-4,3,5,C.ink);r(c,4,hy-3,2,4,C.gingerDark);
      r(c,13,hy-4,4,5,C.ink);r(c,14,hy-3,2,4,C.gingerDark);
    } else {r(c,1,hy-1,5,2,C.ink);r(c,14,hy-1,5,2,C.ink);}
    r(c,8,hy+1,2,3,C.gingerDark);r(c,12,hy+1,2,2,C.gingerDark);
    r(c,6,hy+5,2,pose==='purr'?1:2,C.ink);r(c,13,hy+5,2,pose==='purr'?1:2,C.ink);r(c,10,hy+8,2,1,C.brown);
    r(c,0,hy+8,4,1,C.furWhite);r(c,16,hy+8,4,1,C.furWhite);
    c.restore();
  }
  function item(c,type,x,y,scale) {
    if(generatedItem(c,type,x,y,scale))return;
    c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale||1,scale||1);
    switch(type) {
    case 'roller':
      r(c,1,-16,3,16,C.ink);r(c,2,-15,1,12,C.teal);r(c,-2,-20,5,6,C.line);
      box(c,-11,-29,23,12,C.paper);r(c,-9,-27,18,2,C.white);r(c,10,-26,2,6,C.grey);break;
    case 'hoodie':
      r(c,-7,-33,14,5,C.ink);r(c,-9,-30,18,6,C.ink);r(c,-15,-25,30,20,C.ink);
      r(c,-18,-23,6,17,C.ink);r(c,12,-23,6,17,C.ink);r(c,-12,-23,24,22,C.ink);
      r(c,-6,-32,12,5,C.greyDark);r(c,-8,-29,16,5,C.grey);r(c,-14,-24,28,18,C.grey);
      r(c,-17,-22,4,15,C.grey);r(c,14,-22,3,15,C.grey);r(c,-11,-21,22,19,C.grey);
      r(c,-5,-29,10,4,C.greyDark);r(c,-3,-24,1,8,C.paper);r(c,3,-24,1,8,C.paper);
      r(c,-7,-12,14,7,C.greyDark);r(c,-6,-11,12,1,C.grey);break;
    case 'suit':
      r(c,-5,-39,10,2,C.ink);r(c,-1,-38,2,6,C.greyDark);r(c,-12,-33,24,3,C.woodDark);
      r(c,-11,-30,22,29,C.ink);r(c,-17,-28,6,22,C.ink);r(c,11,-28,6,22,C.ink);
      r(c,-10,-29,20,27,C.navy);r(c,-16,-27,4,19,C.navy);r(c,12,-27,4,19,C.navy);
      r(c,-4,-29,8,11,C.paper);r(c,-1,-28,2,15,C.blue);r(c,-6,-28,2,8,C.line);r(c,5,-28,2,8,C.line);
      r(c,0,-10,1,1,C.paper);r(c,5,-17,4,1,C.grey);break;
    case 'foodBag':
      r(c,-13,-34,26,34,C.ink);r(c,-12,-33,24,32,C.paper);r(c,-13,-34,26,4,C.green);
      r(c,-11,-9,22,7,C.teal);r(c,-6,-25,12,12,C.navy);r(c,-7,-28,4,5,C.navy);r(c,3,-28,4,5,C.navy);
      r(c,-3,-18,1,1,C.paper);r(c,3,-18,1,1,C.paper);break;
    case 'wetFood':
      oval(c,0,-3,13,4,C.ink);r(c,-13,-24,26,21,C.ink);r(c,-12,-23,24,20,C.paper);r(c,-12,-19,24,13,C.teal);
      oval(c,0,-24,13,4,C.ink);oval(c,0,-25,12,3,C.grey);r(c,-5,-27,10,2,C.white);r(c,2,-27,4,4,C.line);
      r(c,-5,-16,10,6,C.paper);r(c,-7,-17,3,3,C.paper);r(c,5,-18,3,5,C.paper);r(c,-4,-14,1,1,C.navy);break;
    case 'laundryBasket':
      box(c,-21,-25,42,24,'#b7d0c5');r(c,-23,-28,46,5,C.line);r(c,-21,-27,42,3,C.paper);
      for(var by=0;by<3;by++)for(var bx=0;bx<5;bx++)r(c,-17+bx*8,-20+by*6,5,3,'#7d9c94');
      r(c,-15,-30,12,3,C.grey);r(c,-6,-34,17,7,C.white);r(c,8,-29,8,3,C.blue);break;
    case 'bowlEmpty':case 'bowlFull':case 'water':
      oval(c,0,-5,15,6,C.ink);r(c,-13,-5,26,5,type==='water'?C.blue:C.paper);
      oval(c,0,-7,14,5,type==='water'?C.blue:C.white);oval(c,0,-8,11,3,type==='water'?'#74b9cf':C.greyDark);
      if(type==='water'){r(c,-7,-10,8,1,'#c2e3e7');r(c,5,-8,3,1,'#c2e3e7');}
      if(type==='bowlFull')for(var i=0;i<13;i++)r(c,-9+(i*7)%18,-11+(i%3)*2,3,2,i%2?C.food:C.woodDark);
      break;
    case 'toy':
      r(c,-9,-6,15,5,C.ink);r(c,-8,-7,12,5,C.green);r(c,3,-8,5,5,C.paper);r(c,6,-6,1,1,C.ink);
      r(c,-15,-3,7,1,C.grey);r(c,-17,-2,3,1,C.grey);r(c,-16,-1,2,1,C.grey);break;
    case 'laptop':
      box(c,-24,-33,48,30,C.navy);r(c,-20,-29,40,22,'#a7cbd2');r(c,-15,-25,23,3,C.white);r(c,-15,-19,30,2,'#76a2ae');
      r(c,-28,-3,56,5,C.ink);r(c,-26,-3,52,3,C.grey);r(c,-7,-3,14,2,C.white);break;
    case 'charger':
      line(c,-9,-18,-17,-26,C.ink,2);line(c,-17,-26,-25,-20,C.ink,2);line(c,-25,-20,-18,-7,C.ink,2);line(c,-18,-7,7,-5,C.ink,2);
      box(c,-5,-23,23,21,C.paper);r(c,-1,-19,15,2,C.grey);r(c,17,-18,7,3,C.ink);r(c,22,-20,2,7,C.greyDark);break;
    case 'notebook':
      box(c,-15,-36,31,36,'#95baaa');r(c,-14,-35,5,34,'#497b75');r(c,-5,-28,16,4,C.paper);r(c,-4,-20,14,2,'#cde3d4');r(c,-4,-14,12,2,'#cde3d4');break;
    case 'shoes':
      box(c,-16,-8,13,8,C.navy);r(c,-18,-5,16,5,C.ink);r(c,-15,-10,10,4,C.blueDark);r(c,-15,-8,7,1,C.white);
      box(c,4,-9,13,9,C.navy);r(c,3,-5,17,5,C.ink);r(c,6,-11,9,4,C.blueDark);r(c,7,-9,6,1,C.white);break;
    case 'briefcase':
      box(c,-14,-22,28,20,C.navy);r(c,-7,-27,14,6,C.ink);r(c,-5,-25,10,3,C.floor);
      r(c,-12,-13,24,1,C.blueDark);r(c,-2,-15,4,4,C.grey);break;
    case 'phone':
      box(c,-9,-31,18,31,C.ink);r(c,-7,-27,14,22,C.glass);r(c,-4,-21,9,2,C.paper);
      r(c,-4,-17,7,1,C.paper);r(c,-4,-13,10,1,C.paper);r(c,-2,-3,4,1,C.grey);break;
    case 'umbrella':
      r(c,-1,-31,2,28,C.ink);r(c,-1,-4,6,3,C.ink);r(c,4,-8,2,6,C.ink);
      for(var yy=0;yy<19;yy++){var ww=Math.round(28*Math.sqrt(Math.max(0,1-Math.pow((18-yy)/18,2))));r(c,-ww,-49+yy,ww*2+1,1,C.ink);if(ww>2)r(c,-ww+1,-49+yy,ww*2-1,1,yy<5?'#ffc36b':'#ed7c45');}
      for(var rib=-1;rib<=1;rib++){for(var z=0;z<17;z++)r(c,rib*z*.7,-48+z,1,1,rib?'#ffe5b2':'#b95135');}
      [-20,0,20].forEach(function(xx){r(c,xx-7,-31,14,2,C.ink);r(c,xx-5,-30,10,2,'#ed7c45');});r(c,-1,-53,2,5,C.ink);break;
    case 'folder':
      r(c,-22,-28,18,8,C.ink);r(c,-20,-26,15,5,C.blue);box(c,-22,-23,44,23,C.blueDark);
      r(c,-17,-29,32,15,C.paper);r(c,-14,-25,24,1,C.grey);r(c,-14,-21,20,1,C.grey);
      box(c,-22,-18,44,18,C.blue);r(c,-20,-16,40,2,C.glass);r(c,-7,-11,17,5,C.paper);break;
    case 'calendar':
      box(c,-20,-34,40,34,C.paper);r(c,-19,-33,38,8,C.teal);r(c,-12,-38,3,9,C.line);r(c,9,-38,3,9,C.line);
      for(var cy=0;cy<3;cy++)for(var cx=0;cx<4;cx++)r(c,-14+cx*8,-20+cy*6,5,3,cx===2&&cy===1?C.blueDark:'#bdcdc0');break;
    case 'chart':
      box(c,-19,-34,38,34,C.paper);r(c,-15,-29,26,2,C.blueDark);r(c,-13,-6,27,1,C.line);r(c,-13,-23,1,18,C.line);
      r(c,-8,-14,5,8,C.blue);r(c,0,-21,5,15,C.teal);r(c,8,-25,5,19,C.green);break;
    case 'hand':
      r(c,-5,-10,10,9,C.ink);r(c,-4,-10,8,8,C.skinLight);r(c,-4,-16,2,7,C.ink);r(c,-3,-15,1,7,C.skinLight);
      r(c,4,-8,3,6,C.ink);r(c,4,-7,2,4,C.skin);break;
    case 'sheet':case 'document':
      box(c,-13,-29,24,29,C.paper);r(c,-10,-25,15,2,C.blueDark);r(c,-10,-20,17,1,C.greyDark);
      r(c,-10,-16,17,1,C.greyDark);r(c,-10,-12,12,1,C.greyDark);r(c,2,-8,5,3,C.teal);break;
    case 'chair':
      box(c,-12,-35,24,18,C.blue);r(c,-13,-17,27,6,C.ink);r(c,-11,-16,23,3,C.blueDark);
      r(c,-10,-11,3,11,C.ink);r(c,8,-11,3,11,C.ink);break;
    case 'box':
      box(c,-18,-24,36,24,C.wood);r(c,-17,-22,34,3,C.paper);r(c,-2,-23,4,22,C.woodDark);
      r(c,-9,-12,7,2,C.woodDark);break;
    default: box(c,-7,-14,14,14,C.blue);
    }
    c.restore();
  }
  function train(c,x,y,doorsOpen,t) {
    c.save();c.translate(Math.round(x),Math.round(y));
    var d=typeof doorsOpen==='number'?Math.max(0,Math.min(1,doorsOpen)):(doorsOpen?1:0);
    box(c,0,0,500,98,C.white);r(c,2,4,496,6,C.grey);r(c,2,70,496,8,C.teal);r(c,2,90,496,6,C.greyDark);
    [20,88,156,304,372,440].forEach(function(xx){box(c,xx,18,48,40,C.night);r(c,xx+3,21,42,7,C.glass);r(c,xx+22,19,2,38,C.grey);});
    [220,280].forEach(function(xx){r(c,xx-3,9,45,81,C.ink);r(c,xx,11,39,77,C.wallShade);});
    var mid=251;
    r(c,218,12,64,78,C.ink);r(c,220-Math.round(d*23),13,30,76,C.wallShade);r(c,252+Math.round(d*23),13,28,76,C.wallShade);
    box(c,223-Math.round(d*23),22,23,35,C.night);box(c,255+Math.round(d*23),22,21,35,C.night);
    if(d>0)r(c,mid-Math.round(d*24),88,Math.round(d*48),3,C.paper);
    r(c,236,3,27,4,C.navy);r(c,240,4,19,2,C.paper);
    r(c,15,96,24,5,C.ink);r(c,460,96,24,5,C.ink);r(c,3,8,5,5,C.paper);r(c,491,8,5,5,C.paper);
    c.restore();
  }
  function rain(c,rect,t,intensity) {
    if(!rect)return;intensity=intensity===undefined?1:intensity;t=t||0;
    c.save();c.beginPath();c.rect(rect.x,rect.y,rect.w,rect.h);c.clip();
    var count=Math.ceil(46*Math.max(0,intensity));
    for(var i=0;i<count;i++){
      var xx=rect.x+((i*47+t*14)%(rect.w+20))-10;
      var yy=rect.y+((i*29+t*(72+i%4*11))%(rect.h+18))-12;
      r(c,xx,yy,1,4,'#c9e1e6aa');r(c,xx-1,yy+4,1,4,'#a8cbd1aa');
    }
    c.restore();
  }
  function floor(c,y) {
    r(c,0,y,640,360-y,C.floor);
    for(var i=0;i<8;i++){r(c,0,y+i*14,640,1,'#a7a998');for(var j=0;j<8;j++)r(c,j*90+(i%2)*38,y+i*14,1,14,'#aaad9d');}
  }
  function window(c,x,y,w,h) {
    box(c,x,y,w,h,C.night,C.greyDark);r(c,x+3,y+3,w-6,h-6,'#648499');
    r(c,x+w/2-1,y,2,h,C.paper);r(c,x,y+h-3,w,3,C.paper);
    r(c,x-5,y-3,6,h+9,C.wallShade);r(c,x+w-1,y-3,6,h+9,C.wallShade);
  }
  function door(c,x,y,w,h) {
    box(c,x,y,w,h,C.paper,C.greyDark);r(c,x+5,y+6,w-10,h-15,'#d8e0da');
    r(c,x+w-10,y+h*.55,3,4,C.woodDark);r(c,x+3,y+h-3,w-6,2,C.wallShade);
  }
  function fallback(c,scene,t) {
    // Room fallbacks leave the bed/window/doors to LifeView's single live layer.
    if(scene==='bedroom'||scene==='living'){
      r(c,0,0,640,360,'#dfdcda');floor(c,250);r(c,0,247,640,4,'#8c817b');
      if(scene==='bedroom'){box(c,265,183,149,13,'#aa8e78');r(c,272,196,6,69,'#78685b');r(c,398,196,6,69,'#78685b');item(c,'laptop',336,182,.8);r(c,422,121,5,139,C.ink);r(c,505,121,5,139,C.ink);r(c,422,121,88,5,C.ink);}
      else{box(c,145,179,162,71,'#c9c6c3');r(c,145,178,162,7,C.paper);box(c,313,91,64,159,'#d5d2cf');r(c,316,151,58,2,C.greyDark);r(c,320,127,3,18,C.ink);r(c,320,169,3,27,C.ink);box(c,380,203,160,57,'#647084');r(c,386,209,148,22,'#778395');r(c,387,235,146,18,'#78869a');r(c,456,208,2,45,C.ink);r(c,386,260,5,8,C.woodDark);r(c,530,260,5,8,C.woodDark);}
      return;
    }
    r(c,0,0,640,360,C.wall);r(c,0,235,640,5,C.wallShade);floor(c,240);
    if(scene==='bedroom') {
      window(c,40,30,135,102);door(c,548,48,68,196);
      box(c,26,220,178,83,C.wood);r(c,30,212,168,38,C.paper);r(c,36,204,51,18,C.white);
      r(c,85,220,113,69,C.blue);r(c,91,227,103,3,C.glass);r(c,38,300,4,13,C.woodDark);r(c,191,300,4,13,C.woodDark);
      box(c,244,171,136,11,C.wood);r(c,252,182,5,66,C.woodDark);r(c,369,182,5,66,C.woodDark);item(c,'chair',310,252);
      box(c,274,141,57,31,C.navy);r(c,280,146,45,21,C.glass);r(c,270,172,65,3,C.greyDark);
      r(c,434,71,4,171,C.greyDark);r(c,509,71,4,171,C.greyDark);r(c,434,71,79,4,C.greyDark);
      item(c,'box',472,244);item(c,'suit',475,154);
    } else if(scene==='living') {
      door(c,28,48,74,196);box(c,132,155,190,91,C.grey);box(c,132,151,190,10,C.paper);
      box(c,203,151,64,8,C.greyDark);r(c,234,135,4,19,C.line);r(c,234,135,14,3,C.line);
      box(c,329,91,68,155,C.paper);r(c,330,145,65,2,C.greyDark);r(c,337,119,3,16,C.greyDark);r(c,337,164,3,26,C.greyDark);
      window(c,449,37,139,101);box(c,425,187,179,63,C.blueDark);r(c,432,192,165,47,C.blue);
      r(c,427,174,13,67,C.blueDark);r(c,591,174,13,67,C.blueDark);r(c,437,214,152,3,C.blueDark);
      r(c,443,249,4,9,C.woodDark);r(c,589,249,4,9,C.woodDark);box(c,452,278,133,38,C.wallShade,C.grey);
      item(c,'bowlEmpty',484,304);item(c,'water',548,304);item(c,'foodBag',602,280);
    } else if(scene==='street') {
      r(c,0,0,640,270,'#718e9d');r(c,0,270,640,90,'#8eabae');
      [0,103,214,355,480,570].forEach(function(xx,i){box(c,xx,50+(i%3)*19,92,219,C.wallShade);for(var k=0;k<3;k++)box(c,xx+15+k*23,87,13,26,C.glass);});
      box(c,360,110,250,160,C.paper);r(c,360,110,250,22,C.teal);box(c,379,146,94,119,C.glass);box(c,486,146,105,119,C.glass);
      r(c,0,270,640,5,C.paper);r(c,0,329,640,2,C.wallShade);r(c,100,286,50,2,'#a9c1c1');
    } else if(scene==='station') {
      r(c,0,0,640,250,'#c9d8d7');r(c,0,56,640,9,C.teal);r(c,0,130,640,118,'#657d8b');
      for(var p=0;p<5;p++)box(c,55+p*130,16,18,231,C.paper,C.grey);floor(c,250);
      r(c,0,255,640,10,'#9faf91');for(var q=0;q<32;q++)r(c,q*21,259,13,2,C.paper);
      box(c,15,213,30,46,C.greyDark);r(c,19,219,22,6,C.teal);r(c,43,233,31,3,C.greyDark);
    } else if(scene==='office') {
      window(c,30,26,210,102);window(c,267,26,210,102);door(c,551,48,61,195);
      [102,290,475].forEach(function(xx){box(c,xx-53,181,122,10,C.paper,C.greyDark);r(c,xx-45,191,4,53,C.greyDark);r(c,xx+54,191,4,53,C.greyDark);box(c,xx-22,141,48,34,C.navy);r(c,xx-18,145,40,25,C.glass);r(c,xx-27,176,58,3,C.greyDark);item(c,'chair',xx,252);});
      box(c,331,299,112,8,C.paper,C.greyDark);item(c,'document',390,296);
    }
  }
  return {palette:C,person:person,cat:cat,item:item,portrait:portrait,train:train,rain:rain,fallback:fallback,setImages:setImages,assetSources:assetSources,native:native,nativePart:nativePart,v7prop:v7prop,v7propIn:v7propIn,v7prop2:v7prop2,v7prop2In:v7prop2In,V7PROPS2:V7PROPS2,umbrellaReady:umbrellaReady,v7cat:v7cat,bg:bg,v7img:v7img,V7PROPS:V7PROPS,V7CATS:V7CATS,extra:extra,extraRect:extraRect,umbrella:umbrella,EXTRA:EXTRA,atlas:{people:peopleRects,cats:catRects,props:propRects,actions:actionRects,seated:seatedRects,items:props}};
}());
if(typeof module!=='undefined'&&module.exports)module.exports=PixelArt;
