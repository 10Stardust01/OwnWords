'use strict';
const B=require('./bridge.cjs');
// Transport-independent writer state. UI events must call explicit methods.
// Never treat a returned proposal or a model confidence as consent.
function createController({artifact,model='base',idFactory=()=>Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')}={}){
 if(!B.digest(artifact)||!['base','adapted'].includes(model))throw new Error('invalid model identity');
 const copy=x=>structuredClone(x);
 let chain=null;
 const literalOK=t=>typeof t==='string'&&t.length<=4096&&!/[\u0000-\u0008\u000b-\u001f\u007f]/u.test(t);
 function repairBans(text,i){return chain?.text===text?copy(chain.bans[i]||[]):[];}
 let s={revision:0,profileEpoch:0,modelEpoch:0,model,artifact,task:'complete',text:'',slots:[],context:[],memory:[],request:null,offers:[],review:null,display:null};
 const advance=()=>{s.revision++;s.request=null;s.offers=[];s.review=null;s.display=null;};
 const snapshot=()=>copy(s);
 function invalidate(){if(!s.display)advance();return snapshot();}
 function requestShape(requestId,limit=3,deadlineMs=s.task==='complete'?350:1500){
  return {requestId,revision:s.revision,profileEpoch:s.profileEpoch,modelEpoch:s.modelEpoch,model:s.model,
   task:s.task,context:copy(s.context),text:s.text,slots:copy(s.slots),memory:copy(s.memory),limit,deadlineMs,candidates:[]};
 }
 function edit(text,{task='complete',slots=[]}={}){
  if(!['complete','initial','repair'].includes(task))throw new Error('invalid task');
  if(s.display)throw new Error('display active');
  advance();
  if(task==='repair')slots=slots.map((slot,i)=>slot.lock===null?{...slot,rejected:[...new Set([...repairBans(text,i),...slot.rejected])]}:slot);
  const probe={...requestShape('check'),text,task,slots};
  if(!B.validRequest(probe))throw new Error('invalid edit');
  if(chain?.text!==text||task==='initial')chain=null;
  s.text=text;s.task=task;s.slots=copy(slots);return snapshot();
 }
 function editLiteral(text,{resetRepair=false}={}){
  if(s.display)throw new Error('display active');
  advance();if(!literalOK(text))throw new Error('unsupported literal');
  if(resetRepair||chain?.text!==text)chain=null;
  s.text=text;s.task='complete';s.slots=[];return snapshot();
 }
 function context(turns){
  if(s.display)throw new Error('display active');
  if(!B.validRequest({...requestShape('check'),text:'',context:turns,task:'complete',slots:[]}))throw new Error('invalid context');
  advance();s.context=copy(turns);return snapshot();
 }
 function profile(confirmedPhrases=[]){
  if(s.display)throw new Error('display active');
  if(!B.validRequest({...requestShape('check'),text:'',memory:confirmedPhrases,task:'complete',slots:[]}))throw new Error('invalid profile');
  advance();s.profileEpoch++;s.memory=copy(confirmedPhrases);return snapshot();
 }
 function changeModel(model,artifact){
  if(s.display)throw new Error('display active');
  if(!B.digest(artifact)||!['base','adapted'].includes(model))throw new Error('invalid model');
  advance();s.modelEpoch++;s.model=model;s.artifact=artifact;return snapshot();
 }
 function request(options={}){
  if(s.review||s.display)throw new Error('review/display active');
  const r=requestShape(idFactory(),options.limit,options.deadlineMs);
  if(!B.validRequest(r))throw new Error('invalid request');
  s.request=r;s.offers=[];return copy(r);
 }
 function receive(response){
  if(!s.request||s.review||s.display||!B.verifyResponse(s.request,response,s.artifact))return false;
  // First verified result wins. No asynchronous replacement under an active target.
  if(s.offers.length)return false;
  if(response.status==='ok')s.offers=copy(response.proposals);
  else s.request=null;
  return true;
 }
 function accept(candidateId,requestId,revision){
  if(!s.request||s.review||s.display||s.request.requestId!==requestId||s.revision!==revision)return false;
  const p=s.offers.find(c=>c.candidateId===candidateId);
  if(!p||!B.legalCandidate(s.request,p.text))return false;
  const next=s.task==='complete'?B.completionBounds(s.text).left+p.text:p.text;
  const prior=s.task==='repair'?{text:next,bans:s.slots.map((slot,i)=>[...new Set([...repairBans(s.text,i),...slot.rejected])])}:null;
  edit(next);chain=prior;return true;
 }
 function openReview(){
  if(s.task!=='complete'||!literalOK(s.text)||!s.text.trim()||s.display)return null;
  s.request=null;s.offers=[];
  s.review={nonce:idFactory(),literal:s.text,revision:s.revision,profileEpoch:s.profileEpoch,modelEpoch:s.modelEpoch};
  return copy(s.review);
 }
 function cancelReview(){s.review=null;return snapshot();}
 function confirm(review,{gesture,fresh=false}={}){
  // UI must establish a fresh deliberate press/release; dwell is never authority.
  if(!s.review||!review||!fresh||!['pointer','keyboard','switch'].includes(gesture)||
    !['nonce','literal','revision','profileEpoch','modelEpoch'].every(k=>review[k]===s.review[k])||
    s.text!==s.review.literal)return null;
  const literal=s.review.literal;s.review=null;s.display=literal;return literal;
 }
 function rememberDisplayed(){
  if(s.display===null)return false;
  const memory=[...new Set([...s.memory,s.display])].slice(-100);
  if(!B.validRequest({...requestShape('check'),text:'',task:'complete',slots:[],memory}))return false;
  s.memory=memory;s.profileEpoch++;return true;
 }
 function nextMessage(){advance();chain=null;s.text='';s.task='complete';s.slots=[];s.context=[];return snapshot();}
 return Object.freeze({snapshot,edit,editLiteral,invalidate,repairBans,context,profile,changeModel,request,receive,accept,openReview,cancelReview,confirm,rememberDisplayed,nextMessage});
}
module.exports={createController};
