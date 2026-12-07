'use strict';
// v8/만 갱신한다. 다른 버전과 루트는 기존 Git 트리에서 그대로 보존한다.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawnSync}=require('node:child_process');
const {buildWeb}=require('./build-web.cjs');
const root=path.resolve(__dirname,'..'),prefix='v8/';
const prepare=process.argv.includes('--prepare-only');
const env={...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'never'};
function git(args,options={}){
 const r=spawnSync('git',args,{cwd:root,encoding:'utf8',env,...options});
 if(r.error||r.status!==0)throw new Error((r.stderr||r.error?.message||'Git 실행 실패').trim());
 return r.stdout.trim();
}
function main(){
 if(process.argv.includes('--help')){console.log('node tools/deploy-v8.cjs [--prepare-only]\nv8 브랜치를 gh-pages의 v8/에만 배포합니다.');return;}
 if(process.argv.slice(2).some(x=>x!=='--prepare-only'))throw new Error('알 수 없는 배포 옵션입니다.');
 if(git(['branch','--show-current'])!=='v8')throw new Error('v8 브랜치에서만 배포할 수 있습니다.');
 if(!/^https:\/\/github\.com\/kohyuji\/cat-at-the-door(?:\.git)?$/.test(git(['remote','get-url','origin'])))throw new Error('배포 저장소가 다릅니다.');
 if(!prepare&&git(['status','--porcelain']))throw new Error('v8 변경을 커밋하고 푸시한 뒤 배포해 주세요.');
 if(!prepare)git(['fetch','origin','gh-pages','v8']);
 const source=git(['rev-parse','HEAD']);
 if(!prepare&&source!==git(['rev-parse','origin/v8']))throw new Error('원격 v8과 로컬 커밋이 다릅니다.');
 const previous=git(['rev-parse','origin/gh-pages']);
 const dist=buildWeb();
 const staging=fs.mkdtempSync(path.join(os.tmpdir(),'catdoor-v8-'));
 const site=path.join(staging,'site');fs.mkdirSync(site);
 try{
  const stagedEnv={...env,GIT_DIR:git(['rev-parse','--absolute-git-dir']),GIT_WORK_TREE:site,GIT_INDEX_FILE:path.join(staging,'index')};
  const staged=args=>git(args,{cwd:site,env:stagedEnv});
  staged(['read-tree',previous]);
  fs.cpSync(dist,path.join(site,'v8'),{recursive:true});
  const build={publisher:'cat-at-the-door',version:'v8',source_branch:'v8',source_commit:source,base_pages_commit:previous,music_approved:'2026-12-08',built_at:new Date().toISOString()};
  fs.writeFileSync(path.join(site,'v8/__build.json'),JSON.stringify(build,null,2)+'\n');
  staged(['add','--all','--force','--','v8/']);
  const tree=staged(['write-tree']);
  const changed=git(['-c','core.quotepath=false','diff-tree','-r','--name-only',previous,tree]).split(/\r?\n/).filter(Boolean);
  if(changed.some(file=>!file.startsWith(prefix)))throw new Error('v8 밖의 파일이 바뀌어 배포를 중단합니다.');
  const result={url:'https://kohyuji.github.io/cat-at-the-door/v8/',source_commit:source,base_pages_commit:previous,tree,changed_files:changed.length,outside_v8_changes:0};
  if(prepare){console.log(JSON.stringify({status:'prepared',...result},null,2));return;}
  if(!changed.length){console.log(JSON.stringify({status:'unchanged',...result},null,2));return;}
  const commit=git(['commit-tree',tree,'-p',previous,'-m','Publish final v8 ('+source.slice(0,7)+') with approved music']);
  git(['push','origin',commit+':refs/heads/gh-pages']);
  fs.mkdirSync(path.join(root,'.preview'),{recursive:true});
  const published={status:'pushed',deployment_commit:commit,...result};
  fs.writeFileSync(path.join(root,'.preview/v8-deployment.json'),JSON.stringify(published,null,2)+'\n');
  console.log(JSON.stringify(published,null,2));
 }finally{
  const resolved=path.resolve(staging),base=path.resolve(os.tmpdir());
  if(path.dirname(resolved)!==base||!path.basename(resolved).startsWith('catdoor-v8-'))throw new Error('임시 폴더 정리 경로가 다릅니다.');
  fs.rmSync(resolved,{recursive:true,force:true,maxRetries:3,retryDelay:150});
 }
}
try{main();}catch(error){console.error(error.message);process.exitCode=1;}
