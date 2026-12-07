'use strict';
const fs=require('node:fs'),path=require('node:path');
const Music=require('../src/life-music.js');
const root=path.resolve(__dirname,'..');
function availableAudio(){
 const files={...Music.TRACKS,'rain-ambient':Music.RAIN,'train-ambient':Music.TRAIN};
 for(const [key,file] of Object.entries(Music.EFFECTS))files['jingle-'+key]=file;
 for(const file of Object.values(files))if(!fs.existsSync(path.join(root,file)))throw new Error('필수 음원이 없습니다: '+file);
 return files;
}
function listenFiles(){
 return ['listen/index.html','listen/preview.css','listen/preview.js','listen/music-data.js','listen/music.json',
  ...['home','office','map','cafe','hoesik','karaoke','wedding','rain'].map(k=>'listen/assets/cover/'+k+'.webp')];
}
module.exports={availableAudio,listenFiles};
