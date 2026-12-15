'use strict';
const assert=require('node:assert/strict');
const B=require('../core/bridge.cjs');
const {createController}=require('../core/controller.cjs');
const {candidates}=require('./local-policy.cjs');
const T=require('../../timing.js'),P=require('../../timing/values.js');
const artifact='a'.repeat(64);let seq=0;
const C=createController({artifact,idFactory:()=>String(++seq)});
const req=()=>C.request({limit:1});let shown=0;
for(const text of ['','I ','I want c','I want ch','I want CH','Can you pl','Please bring a ', 'What time is i','I think we sh']){
 C.editLiteral(text);const r=req();
 for(const price of ['0.05','0.25','1','cache','off']){
  const out=candidates(r,price);assert(out.length<=1);assert(out.every(x=>B.legalCandidate(r,x)));if(price==='off')assert.deepEqual(out,[]);
  if(price!=='off'&&price!=='cache'){
   const {left,prefix}=B.completionBounds(text);const expected=T.complete({left,prefix,context:[],memory:[],limit:3,mode:'adaptive'},P[price]).filter(w=>B.norm(w).startsWith(B.norm(prefix))).map(w=>prefix+w.slice(prefix.length)).filter(w=>Array.from(w).length-Array.from(prefix).length>=2&&B.legalCandidate(r,w)).slice(0,1);
   assert.deepEqual(out,expected);shown+=out.length;
  }
 }
}
assert(shown>0);
const repair={task:'repair',slots:[{id:'0',lock:'I',prefix:'I',rejected:[]},{id:'1',lock:'want',prefix:'w',rejected:[]},{id:'2',lock:null,prefix:'ch',rejected:['coffee']}]};
C.edit('I want coffee.',repair);const r=req();const response={...Object.fromEntries(B.ticketKeys.map(k=>[k,r[k]])),artifactSha256:artifact,status:'ok',proposals:[{candidateId:'0',text:'I want chai.',logScore:null}],preference:null,elapsedMs:1};
assert(C.receive(response));assert(C.accept('0',r.requestId,r.revision));assert.deepEqual(C.repairBans('I want chai.',2),['coffee']);
C.editLiteral('I want chai.');C.edit('I want chai.',{task:'repair',slots:repair.slots.map((s,i)=>i===2?{...s,prefix:'co',rejected:['chai']}:s)});const second=req();assert(!B.legalCandidate(second,'I want coffee.'));assert(second.slots[2].rejected.includes('coffee'));
C.invalidate();assert(!C.receive(response));C.editLiteral('Line 1\nLine 2');assert.throws(()=>req());const review=C.openReview();assert.equal(review.literal,'Line 1\nLine 2');assert.equal(C.confirm(review,{gesture:'pointer',fresh:true}),review.literal);assert(!C.rememberDisplayed());assert.equal(C.snapshot().display,review.literal);C.nextMessage();assert.equal(C.snapshot().text,'');
console.log('Selective policy parity, one-offer bound, invalidation, repair-chain and literal-review checks passed.');
