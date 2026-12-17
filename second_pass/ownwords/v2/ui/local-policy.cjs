'use strict';
const B=require('../core/bridge.cjs');
const M=require('../../model/engine.js');
const T=require('../../timing.js');
const P=require('../../timing/values.js');
// Same fitted timing policy as research/decision/experiment.cjs, capped at one.
function candidates(r,policy='0.25'){
 if(!B.validRequest(r)||policy==='off')return [];
 const common={context:r.context,memory:r.memory,limit:3,mode:'adaptive'};
 let values=[];
 if(r.task==='complete'){
  const {left,prefix}=B.completionBounds(r.text),q={...common,left,prefix};
  if(policy==='cache')values=prefix.length?M.complete({...q,ranking:'likelihood'}):[];
  else if(Object.hasOwn(P,policy))values=T.complete(q,P[policy]);
  values=values.filter(w=>B.norm(w).startsWith(B.norm(prefix))).map(w=>prefix+w.slice(prefix.length)).filter(w=>Array.from(w).length-Array.from(prefix).length>=2);
 }else if(['initial','repair'].includes(r.task)){
  const locks={},rejected={};r.slots.forEach((s,i)=>{if(s.lock!==null)locks[i]=s.lock;rejected[i]=s.rejected;});
  values=M.suggest({...common,cue:r.slots.map(s=>s.prefix),locks,rejected}).map(c=>{
   if(r.task==='initial')return c.text;
   let i=0;return r.text.replace(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{M}\p{N}]+)*/gu,()=>c.words[i++]);
  });
  if(r.task==='initial')values=values.filter(v=>B.tokens(v).map(B.norm).join('')!==r.slots.map(s=>B.norm(s.prefix)).join(''));
 }
 return [...new Set(values)].filter(v=>B.legalCandidate(r,v)).slice(0,1);
}
module.exports={candidates};
