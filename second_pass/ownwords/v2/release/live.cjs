'use strict';
// Real loopback integration check with a synthetic example. No publication.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {createController}=require('../core/controller.cjs'),B=require('../core/bridge.cjs');
const {candidates}=require('../ui/local-policy.cjs');
const {createWindow}=require('../ui/window.cjs');
const url='http://127.0.0.1:18784';
const {performance}=require('node:perf_hooks');
async function run(){
 const {artifact,token}=await (await fetch(url+'/api/status',{redirect:'error'})).json();
 const manifest=JSON.parse(fs.readFileSync(process.argv[2]));
 assert.equal(artifact,manifest.sha256);
 const local='a'.repeat(64),C=createController({artifact:local});
 const sample=require('../evaluation/paired.cjs').fresh(3000).find(x=>x.id==='fresh-05/marked');
 const post=async r=>{
  const t=performance.now();
  const res=await fetch(url+'/api/propose',{method:'POST',redirect:'error',headers:{Origin:url,'Content-Type':'application/json','X-OwnWords-Session':token},
   body:JSON.stringify(r),signal:AbortSignal.timeout(5000)});
  assert.equal(res.status,200);
  const result=await res.json();
  assert(B.verifyResponse(r,result,artifact));return {result,ms:Math.round(performance.now()-t)};
 };
 const {text,slots,context}=sample.r;
 C.context(context);C.edit(text,{task:'repair',slots});
 const calls=[],W=createWindow({C,ready:()=>true,locked:()=>false,render:(q,src)=>calls.push({q,src})});
 function open(requested){
  const q=C.request({limit:1}),values=candidates(q);
  const response={...Object.fromEntries(B.ticketKeys.map(k=>[k,q[k]])),artifactSha256:local,status:'ok',elapsedMs:1,preference:null,
   proposals:values.map(text=>({candidateId:'local',text,logScore:null}))};
  W.open(q,response,0,.25,0,requested);return values[0];
 }
 const r=C.beginBackground(artifact),promise=post(r),first=open(false);
 const {result,ms}=await promise;
 assert(C.stageBackground(r.requestId,result),'No valid repair');W.arrive();
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 await wait(160);
 if(calls[0]?.src==='Local'){
  assert.equal(C.snapshot().offers[0].text,first);
  assert(C.recheck());open(true);await wait(30);
  assert(!C.accept('local',calls[0].q.requestId,calls[0].q.revision));
 }
 const last=calls.at(-1);
 assert.equal(last.src,'Neural');assert.equal(C.snapshot().text,text);
 assert(C.accept('neural-1',last.q.requestId,last.q.revision));
 assert.equal(C.snapshot().text,sample.gold);assert.equal(C.snapshot().display,null);
 const review=C.openReview();assert.equal(C.confirm(review,{gesture:'pointer',fresh:false}),null);
 C.cancelReview();assert.equal(C.confirm(review,{gesture:'pointer',fresh:true}),null);
 assert.equal(C.confirm(C.openReview(),{gesture:'keyboard',fresh:true}),sample.gold);
 assert(C.rememberDisplayed());C.nextMessage();
 assert.deepEqual(C.snapshot().context,[]);assert.deepEqual(C.snapshot().memory,[sample.gold]);
 C.profile([]);C.editLiteral('Please bring a pe');
 const stale=C.beginBackground(artifact),outstanding=post(stale);
 C.editLiteral('Changed my mind.');const reply=await outstanding;
 assert(!C.stageBackground(stale.requestId,reply.result));
 assert.equal(C.snapshot().text,'Changed my mind.');assert.equal(C.snapshot().display,null);
 console.log(JSON.stringify({artifact,first,repair:sample.gold,ms,publication:calls.map(c=>c.src),staleRejected:true,sessionRecall:true}));
}
run().catch(e=>{console.error(e.message);process.exitCode=1});
