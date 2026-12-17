'use strict';
// Nonblocking, single-flight orchestration. The writer controller alone owns text,
// offers and consent. A route is an estimate of utility, not permission to speak.
const B=require('./bridge.cjs');
const {route}=require('./intervention.cjs');
function createAsyncIntervention({controller:C,readers,clock=()=>globalThis.performance.now()}){
 const bindings={};
 for(const k of ['count','adapted']){
  if(readers[k]===undefined)continue;
  const v=readers[k];
  if(!B.digest(v.artifact)||typeof v.propose!=='function')throw Error('invalid reader binding');
  bindings[k]={artifact:v.artifact,propose:v.propose};
 }
 let active=null;
 const busy=()=>active!==null;
 async function suggest(options={}){
  const s=C.snapshot();
  if(active||s.review||s.display||s.offers.length)return {status:'busy'};
  const deadlineMs=s.task==='complete'?350:1500;
  const probe={requestId:'probe',revision:s.revision,profileEpoch:s.profileEpoch,modelEpoch:s.modelEpoch,model:s.model,
   task:s.task,context:s.context,text:s.text,slots:s.slots,memory:s.memory,limit:1,deadlineMs,candidates:[]};
  if(!B.validRequest(probe))return {status:'invalid'};
  const plan=route(probe,{...options,available:Object.keys(bindings)});
  if(plan.kind==='literal')return {status:'literal',plan};
  const reader=bindings[plan.kind], model=plan.kind==='count'?'base':'adapted';
  if(s.model!==model||s.artifact!==reader.artifact)C.changeModel(model,reader.artifact);
  const r=C.request({limit:1,deadlineMs});
  const start=clock(),token={};active=token;
  let finished=false,settled=false,timer;
  const release=()=>{if(active===token)active=null;};
  const envelope=status=>({...Object.fromEntries(B.ticketKeys.map(k=>[k,r[k]])),
   artifactSha256:reader.artifact,status,proposals:[],preference:null,elapsedMs:Math.max(0,clock()-start)});
  const work=Promise.resolve().then(()=>reader.propose(r)).then(v=>({v}),()=>({v:null})).then(x=>{
   settled=true;if(finished)release();return x;
  });
  try{
   const answer=await Promise.race([work,new Promise(resolve=>{timer=setTimeout(()=>resolve({timedOut:true}),deadlineMs);})]);
   let p=answer.v;
   if(answer.timedOut||clock()-start>deadlineMs)p=envelope('timeout');
   else if(!B.verifyResponse(r,p,reader.artifact))p=envelope('error');
   else if(r.task==='initial'&&p.status==='ok'&&p.proposals.some(c=>B.tokens(c.text).map(B.norm).join('')===r.slots.map(x=>B.norm(x.prefix)).join('')))p=envelope('abstain');
   if(!C.receive(p))return {status:'stale',plan,requestId:r.requestId};
   return {status:p.status,plan,requestId:r.requestId,revision:r.revision};
  }finally{
   clearTimeout(timer);finished=true;if(settled)release();
  }
 }
 return Object.freeze({suggest,busy});
}
module.exports={createAsyncIntervention};
