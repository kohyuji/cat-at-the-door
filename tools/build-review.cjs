'use strict';
const fs=require('node:fs');
const path=require('node:path');
const io=require('./io.cjs');
const root=path.resolve(__dirname,'..');

// 그림과 글꼴까지 포함해 파일 하나로 실행할 수 있는 게임을 만듭니다.
function buildReview(out=path.join(root,'dist/downloads/Cat-at-the-Door.html')){
 let html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 let css=fs.readFileSync(path.join(root,'src/life.css'),'utf8');
 const {availableImages}=require('./assets.cjs');
 const {availableAudio}=require('./music-assets.cjs');
 const font=fs.readFileSync(path.join(root,'assets/fonts/NeoDunggeunmoPro-Regular.woff2')).toString('base64');
 css=css.replace("url('../assets/fonts/NeoDunggeunmoPro-Regular.woff2')",`url('data:font/woff2;base64,${font}')`);
 const license=fs.readFileSync(path.join(root,'assets/fonts/LICENSE-NeoDunggeunmo.txt'),'utf8');
 html=html.replace('</head>',`<!-- NeoDunggeunmo Pro · https://github.com/neodgm/neodgm\n${license}\n--></head>`);
 const musicLicense=fs.readFileSync(path.join(root,'assets/music/LICENSE-GeneralUser-GS.txt'),'utf8');
 html=html.replace('</head>',`<!-- Music instruments: GeneralUser GS · S. Christian Collins\n${musicLicense.replace(/-->/g,'--&gt;')}\n--></head>`);
 html=html.replace('<link rel="stylesheet" href="src/life.css">',`<style>${css}</style>`);
 const assets=Object.fromEntries(Object.entries(availableImages()).map(([key,file])=>[key,'data:image/png;base64,'+fs.readFileSync(path.join(root,file)).toString('base64')]));
 html=html.replace('<script src="src/life-state.js">',`<script>window.__LIFE_ASSETS=${JSON.stringify(assets)};</script><script src="src/life-state.js">`);
 const music=Object.fromEntries(Object.entries(availableAudio()).map(([key,file])=>[key,'data:audio/ogg;base64,'+fs.readFileSync(path.join(root,file)).toString('base64')]));
 html=html.replace('<script src="src/life-state.js">',`<script>window.__LIFE_MUSIC=${JSON.stringify(music)};</script><script src="src/life-state.js">`);
 html=html.replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>'<script>\n'+fs.readFileSync(path.join(root,file),'utf8').replace(/<\/script/gi,'<\\/script')+'\n</script>');
 fs.mkdirSync(path.dirname(out),{recursive:true});
 io.write(out,html);
 return out;
}
module.exports={buildReview};
if(require.main===module)console.log('파일 하나로 실행하는 게임: '+buildReview());
