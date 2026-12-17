'use strict';
// Train-only construction. No model, no network, no product telemetry.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const B=require('../core/bridge.cjs'),R=require('../inference/replacement.cjs');
const data=path.resolve(__dirname,'../../data'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const expected=require('../../data/build.json').sha256;
function read(name){
 const b=fs.readFileSync(path.join(data,name));assert.equal(sha(b),expected[name]);
 return b.toString().trimEnd().split('\n').map(s=>JSON.parse(s));
}
const rows=read('train.jsonl'),meta=read('train.lineage.jsonl');assert.equal(rows.length,meta.length);
const buckets={train:[],validation:[]},seen=new Set(),reject={};
function skip(k){reject[k]=(reject[k]||0)+1;}
rows.forEach(({prompt,completion},idx)=>{
 const m=meta[idx];
 assert(m.group.startsWith('turk_train_')&&m.row===idx&&sha(prompt)===m.prompt_sha256&&sha(completion)===m.completion_sha256);
 if(!['marked','prefix'].includes(m.task)||m.wrong.length!==1)return skip('notSingle');
 const words=B.tokens(m.draft),i=m.wrong[0],prefix=prompt.match(/ starting with (\S+)\nReply:$/)?.[1];
 const context=prompt.split('\n').slice(1,-4).map(x=>x.replace(/^(Writer|Partner): /,''));
 const r={requestId:String(idx),revision:0,profileEpoch:0,modelEpoch:0,task:'repair',model:'adapted',text:m.draft,context,
 slots:words.map((w,j)=>({id:String(j),lock:j===i?null:w,prefix:j===i?prefix:Array.from(w)[0],rejected:j===i?[w]:[]})),memory:[],candidates:[],limit:1,deadlineMs:3000};
 if(!B.validRequest(r)||R.supervised(r,'reply')!==prompt)return skip('prompt');
 const w=B.tokens(completion)[i];
 if(R.restore(r,w)!==completion)return skip('roundTrip');
 if(Array.from(w).length-Array.from(prefix).length<2)return skip('noSaving');
 const word={prompt:R.supervised(r,'word'),completion:w},reply={prompt,completion};
 if(seen.has(prompt)||seen.has(word.prompt))return skip('duplicate');
 seen.add(prompt);seen.add(word.prompt);
 const split=parseInt(sha('ow-format-1/'+m.group).slice(0,8),16)%10?'train':'validation';
 buckets[split].push({word,reply,idx,group:m.group,task:m.task,order:sha('shuffle/'+idx)});
});
const dest=process.argv[2],report={version:1,sources:[expected['train.jsonl'],expected['train.lineage.jsonl']],reject,files:{}};
const trainGroups=new Set(buckets.train.map(x=>x.group));
assert(buckets.validation.every(x=>!trainGroups.has(x.group)));
assert(buckets.train.length>1000&&buckets.validation.length>100);
if(dest!=='--check')fs.mkdirSync(dest);
for(const [split,items] of Object.entries(buckets)){
 items.sort((a,b)=>a.order.localeCompare(b.order));
 const counts={marked:0,prefix:0};
 for(const s of items)s.mode=counts[s.task]++%2===0?'word':'reply';
 report[split]={...counts,groups:new Set(items.map(s=>s.group)).size};
 for(const arm of ['word','reply','lineage',...(split==='train'?['mixed']:[])]){
  const name=split+'-'+arm+'.jsonl',blob=items.map(s=>JSON.stringify(arm==='lineage'?{sourceRow:s.idx,group:s.group,task:s.task,mixedMode:s.mode}:s[arm==='mixed'?s.mode:arm])).join('\n')+'\n';
  if(dest!=='--check')fs.writeFileSync(path.join(dest,name),blob,{flag:'wx'});
  report.files[name]={rows:items.length,sha256:sha(blob)};
 }
}
if(dest==='--check')assert.deepEqual(report,require('./paired-format-manifest.json'));
else fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify(report,null,2)+'\n');
console.log(report.train,report.validation);
