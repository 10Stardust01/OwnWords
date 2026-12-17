'use strict';
// Actual local reader behind the bridge; not an Adaption or neural checkpoint.
const {createHash}=require('node:crypto');
const {readFileSync}=require('node:fs');
const {performance}=require('node:perf_hooks');
const path=require('node:path');
const B=require('../core/bridge.cjs');
const model=require('../../model/engine.js');
const artifact=createHash('sha256').update(readFileSync(path.join(__dirname,'../../model/weights.js'))).digest('hex');
function propose(r){
 if(!B.validRequest(r)||r.model!=='base')throw new Error('count reader accepts base requests only');
 const start=performance.now();
 const common={context:r.context,memory:r.memory,limit:r.limit,mode:'adaptive',ranking:'likelihood'};
 let values=[];
 if(r.task==='complete'){
  const {left,prefix}=B.completionBounds(r.text);
  values=model.complete({...common,left,prefix}).map(text=>({text,logScore:null}));
 }else if(r.task==='initial'||r.task==='repair'){
  const locks={},rejected={};r.slots.forEach((s,i)=>{if(s.lock!==null)locks[i]=s.lock;rejected[i]=s.rejected;});
  values=model.suggest({...common,cue:r.slots.map(s=>s.prefix),locks,rejected}).map(c=>{
   let text=c.text;
   if(r.task==='repair'){let i=0;text=r.text.replace(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{M}\p{N}]+)*/gu,()=>c.words[i++]);}
   return {text,logScore:Number.isFinite(c.score)?c.score:null};
  });
 }
 const seen=new Set();
 const proposals=values.filter(c=>B.legalCandidate(r,c.text)&&!seen.has(c.text)&&seen.add(c.text))
   .slice(0,r.limit).map((c,i)=>({candidateId:'p'+(i+1),...c}));
 const elapsedMs=performance.now()-start,status=elapsedMs>r.deadlineMs?'timeout':proposals.length?'ok':'abstain';
 return {...Object.fromEntries(B.ticketKeys.map(k=>[k,r[k]])),artifactSha256:artifact,status,
  proposals:status==='ok'?proposals:[],preference:null,elapsedMs};
}
module.exports=Object.freeze({artifact,propose});
