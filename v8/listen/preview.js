'use strict';
const data=window.MUSIC_DATA;
const tracks=data.tracks;
const audio=document.querySelector('#main-audio');
const rain=document.querySelector('#rain-audio');
const effect=document.querySelector('#effect-audio');
const train=document.querySelector('#train-preview');
const queue=document.querySelector('#queue');
const repeat=document.querySelector('#repeat');
const announce=document.querySelector('#announcement');
const state={index:0,filter:'all'};
const social=new Set(['date','hoesik','karaoke','wedding']);
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const duration=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
const icons=['♫','✓','↗','♧'];
document.querySelector('#tracks').innerHTML=tracks.map((t,i)=>`<article class="track" data-id="${t.id}" data-category="${social.has(t.id)?'social':'daily'}"><button type="button" class="cover-button" data-track="${i}" aria-label="${escapeHTML(t.title)} 재생"><img src="assets/cover/${t.cover}.webp" alt="게임 속 ${escapeHTML(t.title)} 장면"><span class="cover-play" aria-hidden="true">▶</span></button><div class="card-body"><div class="card-top"><h2>${escapeHTML(t.title)}</h2><span class="duration">${duration(t.duration)}</span></div><p>${escapeHTML(t.note)}</p><div class="card-bottom"><span class="track-fact">${escapeHTML(t.instruments||'사용자님이 유지한 기존 곡')}</span><button class="track-play" type="button" data-track="${i}" aria-label="${escapeHTML(t.title)} 재생">듣기</button></div></div></article>`).join('');
document.querySelector('#effects').innerHTML=data.stings.map((s,i)=>`<button class="effect" type="button" data-effect="${i}" aria-label="${escapeHTML(s.title)} 효과음 듣기"><strong><span aria-hidden="true">${icons[i]}&nbsp; </span>${escapeHTML(s.title)}</strong><span>${s.duration.toFixed(1)}초 ▶</span></button>`).join('');
rain.src=data.ambient.src;
rain.volume=data.ambient.defaultVolume;
effect.volume=.7;
train.src=data.transport.src;
train.volume=.55;
train.addEventListener('play',()=>{audio.pause();rain.pause();effect.pause();announce.textContent='지하철 주행음 재생';});

function update(){
 const t=tracks[state.index];
 const playing=!audio.paused;
 document.querySelectorAll('.track').forEach(el=>{
   const selected=el.dataset.id===t.id;
   el.classList.toggle('active',selected);
   el.querySelector('.cover-play').textContent=selected&&playing?'Ⅱ':'▶';
   el.querySelector('.track-play').textContent=selected&&playing?'일시정지':'듣기';
   el.querySelectorAll('[data-track]').forEach(b=>b.setAttribute('aria-label',`${el.querySelector('h2').textContent} ${selected&&playing?'일시정지':'재생'}`));
 });
 document.querySelector('#now-title').textContent=t.title;
 document.querySelector('#now-image').src=`assets/cover/${t.cover}.webp`;
 document.querySelector('#now-scene').textContent=t.note;
 document.querySelector('#play-status').textContent=playing?'지금 재생 중':'선택한 곡';
}
function syncRain(){
 if(document.querySelector('#rain-toggle').checked&&!audio.paused)rain.play().catch(()=>{});
 else rain.pause();
}
async function select(index,play=true){
 index=(index+tracks.length)%tracks.length;
 if(state.index!==index||!audio.getAttribute('src')){
   audio.pause();state.index=index;audio.src=tracks[index].src;audio.volume=tracks[index].defaultVolume;
 }
 update();
 if(play){try{await audio.play();announce.textContent=`${tracks[index].title} 재생`;}catch(err){announce.textContent='재생 버튼을 다시 눌러 주세요.';console.error(err);}}
}
function step(delta){
 const list=tracks.map((t,i)=>({t,i})).filter(({t})=>state.filter==='all'||(social.has(t.id)?'social':'daily')===state.filter).map(({i})=>i);
 const position=list.indexOf(state.index);
 return select(position<0?list[delta<0?list.length-1:0]:list[(position+delta+list.length)%list.length]);
}
document.addEventListener('click',e=>{
 const trackButton=e.target.closest('[data-track]');
 if(trackButton){const i=Number(trackButton.dataset.track);if(i===state.index&&!audio.paused)audio.pause();else select(i);}
 const filter=e.target.closest('[data-filter]');
 if(filter){state.filter=filter.dataset.filter;document.querySelectorAll('[data-filter]').forEach(b=>{const active=b===filter;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));});document.querySelectorAll('.track').forEach(card=>card.hidden=state.filter!=='all'&&card.dataset.category!==state.filter);}
 const efx=e.target.closest('[data-effect]');
 if(efx){const s=data.stings[Number(efx.dataset.effect)];effect.pause();effect.src=s.src;effect.currentTime=0;document.querySelectorAll('.effect').forEach(b=>b.classList.remove('playing'));efx.classList.add('playing');effect.play().catch(err=>{efx.classList.remove('playing');console.error(err);});announce.textContent=`${s.title} 효과음`;} 
});
document.querySelector('#previous').addEventListener('click',()=>step(-1));
document.querySelector('#next').addEventListener('click',()=>step(1));
document.querySelector('#rain-toggle').addEventListener('change',syncRain);
repeat.addEventListener('change',()=>{if(repeat.checked)queue.checked=false;audio.loop=repeat.checked;});
queue.addEventListener('change',()=>{if(queue.checked)repeat.checked=false;audio.loop=repeat.checked;});
audio.addEventListener('play',()=>{train.pause();update();syncRain();});
audio.addEventListener('pause',()=>{update();syncRain();});
audio.addEventListener('ended',()=>{if(queue.checked)step(1);else{update();syncRain();}});
effect.addEventListener('ended',()=>document.querySelectorAll('.effect').forEach(b=>b.classList.remove('playing')));
audio.addEventListener('error',()=>{announce.textContent='음원 파일을 열 수 없습니다. 폴더 전체를 함께 열어 주세요.';});
select(0,false);
