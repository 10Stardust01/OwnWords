'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const F=require('./format-eval.cjs'),B=require('../core/bridge.cjs'),R=require('../inference/replacement.cjs');
const manifest=require('../training/paired-format-manifest.json');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const norm=x=>B.norm(x).replace(/\s+/g,' ').trim();
function read(name,sha){
 const b=fs.readFileSync(name);assert.equal(hash(b),sha);return b.toString('utf8');
}
function screen(dir,train,fixture){
 const external=JSON.parse(read(fixture,'81d54c0cec8d1c256318bf54427d1535d395995fa65f142c9928861036dca8bc'));
 const views=F.fixtures(dir),prompts=new Set(),answers=new Set(),overlap={};
 for(const k of ['incumbent','reply','word','mixed']){
  const file='train-'+k+'.jsonl';
  const input=k==='incumbent'?read(train,'d0bd8116408da76f33b96b4ecb45089922bb967fb118f9ac903a9abc5adb177f'):read(path.join(dir,file),manifest.files[file].sha256);
  const rows=input.trim().split('\n').map(x=>JSON.parse(x)),p=new Set(rows.map(x=>x.prompt)),a=new Set(rows.map(x=>x.completion));
  overlap[k]={rows:rows.length,replyPrompt:views.filter(c=>p.has(R.supervised(c.r,'reply'))).length,wordPrompt:views.filter(c=>p.has(R.supervised(c.r,'word'))).length,wholeTarget:views.filter(c=>a.has(c.gold)).length};
  for(const x of rows){prompts.add(norm(x.prompt));answers.add(norm(x.completion));}
 }
 const groups=[...new Set(external.map(f=>f.group))].sort((a,b)=>hash(a).localeCompare(hash(b)));
 assert.equal(groups.length,200);
 const cases=[];
 for(const [j,g] of groups.entries()){
  const f=external.find(x=>x.group===g&&x.task===(j%2?'marked':'prefix'));
  const context=f.prompt.split('\n').slice(1).filter(l=>/^(Writer|Partner): /.test(l)).map(x=>x.replace(/^(Writer|Partner): /,''));
  const slots=f.initials.map((p,i)=>({id:String(i),lock:i===f.slot?null:B.tokens(f.draft)[i],prefix:i===f.slot?f.prefix:p,rejected:i===f.slot?[f.wrong]:[]}));
  const r={requestId:f.id,revision:0,modelEpoch:0,profileEpoch:0,model:'adapted',context,text:f.draft,task:'repair',slots,limit:1,candidates:[],memory:[],deadlineMs:3000};
  assert.equal(R.supervised(r,'reply'),f.prompt);
  if(answers.has(norm(f.reference))||['word','reply'].some(t=>prompts.has(norm(R.supervised(r,t)))))continue;
  cases.push({r,id:f.id,gold:f.reference,task:f.task,group:g});
 }
 return {cases,report:{validationOverlap:overlap,externalGroups:groups.length,retained:cases.length,excluded:groups.length-cases.length,plan:hash(JSON.stringify(F.plan(cases)))}};
}
if(require.main===module){
 const [dir,train,fixture,out]=process.argv.slice(2),{cases,report}=screen(dir,train,fixture);
 fs.writeFileSync(out,JSON.stringify(cases),{flag:'wx'});console.log(report);
}
