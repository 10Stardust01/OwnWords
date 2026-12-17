'use strict';
// Input: participant's previously exposed Taskmaster-1 fixture and 2B archived predictions.
// Only visible editor state is supplied to candidates() and choose().
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const B=require('../core/bridge.cjs'),A=require('../core/arbitrate.cjs'),{candidates}=require('../ui/local-policy.cjs');
const N=require('../inference/neural-reader.cjs');
const stress=process.argv[2]==='--stress',device=!stress&&process.argv[2];
function deviceInputs(){
 const rows=JSON.parse(fs.readFileSync(device,'utf8')).rows.filter(x=>!x.cold&&x.variant==='full');
 const fixture=require('./paired.cjs').fresh(3000);
 const inputs=[],cases=[];
 for(const row of rows){
  const {r,group,gold,task,id}=fixture.find(c=>c.id===row.id);
  const slot=r.slots.findIndex(x=>x.lock===null);
  const prompt=N.prompt(r),prefix=slot<0?B.completionBounds(r.text).prefix:r.slots[slot].prefix;
  inputs.push({id,group,task,prefix,slot,prompt,reference:gold,r});
  cases.push({id,prompt_sha256:hash(prompt),reference:gold,adapted2:{raw_text:row.legal?row.raw:'',elapsed_ms:row.ms}});
 }
 return [inputs,{cases}];
}
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const [inputs,log]=device?deviceInputs():JSON.parse(fs.readFileSync(0,'utf8'));
function encode(f){
 const comp=f.task==='complete',args=comp?JSON.parse(f.prompt.split('\n')[1]):null;
 const context=(comp?args.context:f.prompt.split('\n').slice(1).filter(l=>/^(Writer|Partner): /.test(l))).map(x=>x.replace(/^(Writer|Partner): /,''));
 const slots=comp?[]:f.initials.map((p,j)=>({id:String(j),lock:j===f.slot?null:B.tokens(f.draft)[j],prefix:j===f.slot?f.prefix:p,rejected:j===f.slot?[f.wrong]:[]}));
 return {requestId:f.id,revision:0,modelEpoch:0,profileEpoch:0,model:'adapted',context,text:comp?args.left+args.prefix:f.draft,task:comp?'complete':'repair',slots,limit:1,candidates:[],memory:[],deadlineMs:3000};
}
const byId=new Map(log.cases.map(r=>[r.id,r]));
const cases=inputs.filter(f=>f.task!=='initial').map(f=>{
 const r=device?f.r:encode(f),rec=byId.get(f.id);
 assert(B.validRequest(r));assert.equal(N.prompt(r),f.prompt);assert.equal(hash(f.prompt),rec.prompt_sha256);
 assert.equal(rec.reference,f.reference);
 const word=x=>r.task==='complete'?x:B.tokens(x)[f.slot];
 const source=stress?rec[process.argv[3]]:rec.adapted2;
 const answer=source.raw_text.replace(/[\r\n]+$/u,'');
 const neural=B.legalCandidate(r,answer)?answer:null;
 const y=word(f.reference),p=f.prefix,usable=y.startsWith(p);
 const states=[];
 // Input after each literal append is the only counterfactual evidence available.
 for(let j=0;j<(usable?y.length-p.length:1);j++){
  const q=structuredClone(r),suffix=y.slice(p.length,p.length+j);
  if(q.task==='complete')q.text+=suffix;else q.slots[f.slot].prefix+=suffix;
  const local=candidates(q)[0]||null;
  const v=neural&&A.feature(q,neural)?.saving>=1?neural:null;
  states.push({q,local,v});
 }
 return {group:f.group,fold:parseInt(hash(f.group).slice(0,8),16)%5,task:f.task,
   y,p,usable,word,states,ms:source.elapsed_ms};
});
assert.equal(cases.length,device?24:600);
if(stress){
 console.log(JSON.stringify(require('./stress.cjs')(cases)));
 return;
}
function fit(exclude){
 const counts={marked:[[1,2],[1,2]],prefix:[[1,2],[1,2]],complete:[[1,2],[1,2]]};
 for(const c of cases)if(c.fold!==exclude){
  const {q,local,v}=c.states[0];
  for(const [i,w] of [local,v].entries())if(w&&A.feature(q,w)?.saving>=1){
   const a=counts[c.task][i];a[0]+=+(c.word(w)===c.y);a[1]++;
  }
 }
 return Object.fromEntries(Object.entries(counts).map(([k,pairs])=>[k,pairs.map(([x,n])=>+(x/n).toFixed(6))]));
}
const folds=[0,1,2,3,4].map(i=>device?require('../core/quality.cjs'):fit(i));
function replay(c,mode,period,scan,repeat){
 const {states,y,p,word,ms}=c,seen=new Set();
 const first=states[0].local;
 const launch=!['literal','local'].includes(mode)&&(mode!=='existing'||!first);
 const delay=scan?A.windowMs(scan):120;
 const arrival=ms+(mode==='existing'?120:0);
 let taps=+(c.task!=='complete'),views=0,nshown=0,hit=0;
 for(const [i,{q,local,v}] of states.entries()){
  const age=i*period+delay;
  const l=mode==='literal'?null:local;
  let n=launch&&arrival<=age&&ms<=3000&&age<=3000?v:null;
  let offer=l;
  const scored=['proposed','discount','long'].includes(mode);
  const horizon={discount:.15,long:1}[mode];
  if(scored)offer=A.choose(q,l,n,{age,scanMs:scan,quality:folds[c.fold],horizon});
  else if(mode==='priority')offer=n||l;
  else if(mode==='existing'||mode==='parallel')offer=l||(i===0?n:null);
  // Empty direct window can still admit a timely asynchronous answer.
  if(!offer&&!scan&&launch&&arrival>age&&arrival<(i+1)*period&&arrival<3000&&v)
    offer=scored?A.choose(q,null,v,{age:arrival,quality:folds[c.fold],horizon}):v;
  if(offer){
   const w=word(offer);
   if(repeat||!seen.has(w)){views++;nshown+=+(offer!==l);}
   seen.add(w);
   if(w===y){taps++;hit=1;break;}
  }
  if(!c.usable){taps+=p.length+y.length;break;}
  taps++;
 }
 return [taps,views,nshown,hit,+launch];
}
const scenarios={};
for(const [period,scan,repeat] of [[500,0,false],[500,0,true],[250,0,true],[1000,0,true],[2500,1250,true]]){
 const key=[period,scan,+repeat].join('-');
 const groups={};
 for(const c of cases){
  const g=groups[c.group]??={};
  for(const mode of ['literal','local','existing','parallel','priority','proposed','discount','long']){
   const a=g[mode]??=[0,0,0,0,0];
   replay(c,mode,period,scan,repeat).forEach((x,i)=>a[i]+=x);
  }
 }
 scenarios[key]=Object.values(groups);
}
if(device){
 for(const [key,groups] of Object.entries(scenarios)){
  const cost={};
  for(const g of groups)for(const [k,[a,b]] of Object.entries(g))cost[k]=(cost[k]||0)+a+b/4;
  console.log(key,JSON.stringify(cost));
 }
}else console.log(JSON.stringify({quality:fit(-1),folds,scenarios}));
