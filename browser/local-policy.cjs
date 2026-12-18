'use strict';
const B=require('../core/bridge.cjs');
const M=require('../../model/engine.js');
const T=require('../../timing.js');
const P=require('../../timing/values.js');
// Same fitted timing policy as research/decision/experiment.cjs, capped at one.
const dictionary=require('./words.cjs');
function candidates(r,policy='0.25'){
 if(!B.validRequest(r)||policy==='off')return [];
 const common={context:r.context,memory:r.memory,limit:3,mode:'adaptive'};
 let values=[];
 if(r.task==='complete'){
  const {left,prefix}=B.completionBounds(r.text),q={...common,left,prefix};
  if(policy==='cache')values=prefix.length?M.complete({...q,ranking:'likelihood'}):[];
  else if(Object.hasOwn(P,policy))values=T.complete(q,P[policy]);
  values=values.filter(w=>B.norm(w).startsWith(B.norm(prefix))).map(w=>prefix+w.slice(prefix.length)).filter(w=>Array.from(w).length-Array.from(prefix).length>=2);
  if(!values.length&&['0.25','0.05'].includes(policy)&&left.trim()&&!prefix&&(policy==='0.05'||B.tokens(left).length===1)){
    values=T.complete(q,P['0.05']);
    if(!values.length)values=M.complete({...q,ranking:'likelihood'});
  }
  if(!values.length&&policy!=='1'&&prefix.length>=(policy==='0.05'?3:4)&&!dictionary.known.has(B.norm(prefix)))values=dictionary.complete(prefix);
 }else if(['initial','repair'].includes(r.task)){
  const locks={},rejected={};r.slots.forEach((s,i)=>{if(s.lock!==null)locks[i]=s.lock;rejected[i]=s.rejected;});
  values=M.suggest({...common,cue:r.slots.map(s=>s.prefix),locks,rejected}).map(c=>{
   if(r.task==='initial')return c.text;
   let i=0;return r.text.replace(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{M}\p{N}]+)*/gu,()=>c.words[i++]);
  });
  if(r.task==='initial')values=values.filter(v=>B.tokens(v).map(B.norm).join('')!==r.slots.map(s=>B.norm(s.prefix)).join(''));
 }
 if(r.task==='repair')values=dictionary.repair(r,values);
 return [...new Set(values)].filter(v=>B.legalCandidate(r,v)).slice(0,Math.min(r.limit,3));
}
function following(r,policy='0.25',picked=false){
 if(r.task!=='complete'||!['0.25','0.05'].includes(policy)||!r.text.trim()||r.text.length>=4094)return [];
 const {prefix}=B.completionBounds(r.text);
 if(!picked&&(!prefix||!dictionary.known.has(B.norm(prefix))))return [];
 if(!picked&&policy==='0.25'&&B.tokens(r.text).length>1)return [];
 const q={...r,text:r.text+' ',limit:1};
 const values=candidates(q,policy);
 if(!values.length&&picked){
   const fallback=T.complete({left:q.text,prefix:'',mode:'adaptive',context:r.context,memory:r.memory,limit:3},P['0.05']);
   values.push(...fallback.filter(w=>B.legalCandidate(q,w)&&w.length>=4));
 }
 return values.slice(0,1).filter(w=>w.length+q.text.length<=4096);
}
module.exports={candidates,following};
