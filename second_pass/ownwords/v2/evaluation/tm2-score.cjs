'use strict';
const fs=require('fs'),assert=require('assert/strict'),{D,inputs,check,request,sha,artifacts}=require('./tm2.cjs');
const B=require('../core/bridge.cjs'),A=require('../core/arbitrate.cjs'),N=require('../inference/neural-reader.cjs');
const {candidates}=require('../ui/local-policy.cjs');
const cases=inputs(),reports={},logs={},plan=sha(JSON.stringify(cases.map(f=>({key:f.id,hash:sha(f.prompt),prompt:f.prompt}))));
for(const [arm,artifact] of Object.entries(artifacts)){
 const data=fs.readFileSync(D+arm+'.jsonl'),[header,...rows]=data.toString().trimEnd().split('\n').map(x=>JSON.parse(x));
 assert.deepEqual(header,{arm,artifact,plan,protocol:require('../release/selection.json').evalProtocol});
 assert.equal(rows.length,cases.length);
 reports[arm]={artifact,log:sha(data)};logs[arm]=rows;
}
function score(f,i){
 const r=request(f),initial=f.task==='initial',complete=f.task==='complete';
 const word=t=>complete||initial?t:B.tokens(t)[f.slot];
 const y=word(f.reference),p=f.prefix,usable=y.startsWith(p);
 const states=[];
 if(initial)states.push({q:r,l:candidates(r)[0]});
 else for(let j=0;j<(usable?y.length-p.length:1);j++){
  const q=structuredClone(r),suffix=y.slice(p.length,p.length+j);
  if(complete)q.text+=suffix;else q.slots[f.slot].prefix+=suffix;
  states.push({q,l:candidates(q)[0]});
 }
 function replay(mode,t,ms){
  if(initial){
   const offer=mode==='literal'?null:states[0].l;
   if(offer)assert(B.legalCandidate(r,offer));
   return (offer===y?1:Array.from(y).length)+(offer?B.tokens(offer).length/4:0);
  }
  let cost=+!complete;
  for(const [j,{q,l}] of states.entries()){
   const age=j*500+120;
   let offer=mode==='literal'?null:l;
   if(t&&A.feature(q,t)?.saving>=1&&((ms<=age&&age<=3000)||(!offer&&ms>age&&ms<(j+1)*500&&ms<3000)))offer=t;
   if(offer){assert(B.legalCandidate(q,offer));cost+=.25;if(word(offer)===y)return cost+1}
   if(!usable)return cost+p.length+y.length;
   cost++;
  }
  return cost;
 }
 const row={group:f.group,domain:f.tag,stratum:f.stratum,task:f.task,roleMismatch:+(N.prompt(r)!==f.prompt),literal:replay('literal'),local:replay('local')};
 for(const [arm,log] of Object.entries(logs)){
  const v=log[i];assert(v.key===f.id&&v.hash===sha(f.prompt)&&Number.isFinite(v.ms)&&v.ms>=0);
  assert(['length','stop','invalid','timeout'].includes(v.reason));
  const text=v.reason==='stop'?v.raw.replace(/[\r\n]+$/u,''):'';
  const legal=!!text&&B.legalCandidate(r,text);
  row[arm]={legal:+legal,exact:+(legal&&text===f.reference),ms:v.ms,reason:v.reason,cost:replay(arm,legal?text:null,v.ms)};
 }
 return row;
}
const rows=cases.map(score);
fs.writeFileSync(D+'metrics.json',JSON.stringify({reports,plan,overlap:check(cases),rows}),{flag:'wx'});
