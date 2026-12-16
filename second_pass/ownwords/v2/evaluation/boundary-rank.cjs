'use strict';
const B=require('../core/bridge.cjs'),R=require('../inference/replacement.cjs'),N=require('../inference/neural-reader.cjs'),assert=require('node:assert/strict');
function fixtures(){
 const out=[];
 for(const c of require('./paired.cjs').fresh(3000).filter(x=>x.task==='marked'||x.task==='prefix')){
  out.push(c);
  const copy=structuredClone(c),s=copy.r.slots.find(x=>x.lock===null);
  // Alternate hint obtained from the visible draft, never from the answer.
  const initial=Array.from(s.rejected[0])[0];
  if(initial!==s.prefix[0]&&B.norm(initial)===B.norm(s.prefix[0])){
   s.prefix=initial+s.prefix.slice(1);copy.id+='/case';copy.r.requestId=copy.id;out.push(copy);
  }
 }
 return out;
}
function target(r){
 const i=r.slots.findIndex(x=>x.lock===null),p=r.slots[i].prefix;
 const pieces=B.separators(r.text),words=B.tokens(r.text);
 const left=words.slice(0,i).reduce((s,w,j)=>s+w+pieces[j+1],pieces[0]);
 return {i,p,left};
}
function start(r,top){
 const {p,left}=target(r);
 // Allow a prefix of the typed cue as a first piece, never a conflicting piece.
 return top.find(x=>{
  const w=x.replace(/^ /,'');
  return x.startsWith(' ')===left.endsWith(' ')&&/^[\p{L}\p{N}][\p{L}\p{N}\p{M}]*$/u.test(w)&&(p.startsWith(w)||w.startsWith(p));
 });
}
function verified(r,first,raw,reason){
 if(!first||!raw.startsWith(first)||!['eos','limit'].includes(reason))return null;
 const {left}=target(r);
 if(raw.startsWith(' ')!==left.endsWith(' '))return null;
 // Never infer completion from token length or a bare apostrophe.
 return R.boundary(r,raw,reason);
}
function decode(r,row){
 if(row.arm==='full'){
  const text=row.raw.replace(/[\r\n]+$/u,'');
  return row.stop==='stop'&&B.legalCandidate(r,text)?text:null;
 }
 if(row.arm==='rank')return row.top.map(x=>R.restore(r,x.replace(/^ /,''))).find(Boolean)||null;
 return verified(r,start(r,row.top),row.raw,row.stop);
}
async function predict(post,r,arm){
 const {left}=target(r);
 const req={messages:[{role:'user',content:N.prompt(r)}],model:'ownwords-2b',cache_prompt:false,temperature:0,seed:11,stream:false};
 const t=performance.now();
 let raw,stop,top=[],retry=false,tokens=0;
 if(arm==='full'){
  const a=await post('v1/chat/completions',{...req,max_tokens:96});
  const c=a.choices[0];raw=c.message.content;stop=c.finish_reason;tokens=a.usage.total_tokens;
 }else{
  const {prompt}=await post('apply-template',{messages:req.messages});
  assert(prompt.endsWith('<|im_start|>assistant\n<think>\n\n</think>\n\n'));
  const pre=prompt+left.trimEnd();delete req.messages;
  const a=await post('completion',{...req,prompt:pre,n_probs:12,n_predict:arm==='rank'?1:4});
  raw=a.content;stop=a.stop_type;tokens=a.timings.prompt_n+a.timings.predicted_n;
  top=a.completion_probabilities[0].top_logprobs.map(x=>x.token);
  const first=start(r,top);
  if(arm==='strict'&&first&&(!raw.startsWith(first)||(!verified(r,first,raw,stop)&&stop==='limit'&&/^ ?[\p{L}\p{N}]+$/u.test(raw)))){
   retry=true;
   const b=await post('completion',{...req,prompt:pre+first,n_predict:8});
   raw=first+b.content;stop=b.stop_type;tokens+=b.timings.prompt_n+b.timings.predicted_n;
  }
 }
 return {arm,ms:Math.round(performance.now()-t),raw,stop,top,retry,tokens};
}
async function run(post,report,dir){
 const cases=report.mode==='multi'?[]:fixtures(),arms=['full','rank','strict'];
 if(report.mode==='multi'){
  // Training exposure diagnostic only. Select by tokenization, never by model output.
  const groups=new Set();
  for(const c of require('./format-eval.cjs').fixtures(dir,'train')){
   if(groups.has(c.group))continue;
   const {left,i}=target(c.r);
   const content=(left.endsWith(' ')?' ':'')+B.tokens(c.gold)[i];
   if((await post('tokenize',{content,add_special:false})).tokens.length<2)continue;
   cases.push(c);groups.add(c.group);
  }
  assert.equal(cases.length,28);
 }
 for(const [j,c] of cases.entries()){
  for(let k=0;k<3;k++){
   const row=await predict(post,c.r,arms[(j+k)%3]);
   report.rows.push({id:c.id,...row});
  }
  if(j%10===0)console.log(j);
 }
 // Target tokenization is a post-run analysis only.
 report.tokenLengths={};
 for(const {r,id,gold} of cases){
  const {left,i}=target(r),word=B.tokens(gold)[i];
  report.tokenLengths[id]=(await post('tokenize',{content:(left.endsWith(' ')?' ':'')+word,add_special:false})).tokens.length;
 }
}
module.exports={run,decode,fixtures,target,start,verified};
