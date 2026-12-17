'use strict';
const B=require('./bridge.cjs');
// Transport-independent writer state. UI events must call explicit methods.
// Never treat a returned proposal or a model confidence as consent.
function createController({artifact,model='base',clock=()=>globalThis.performance.now(),idFactory=()=>Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')}={}){
 if(!B.digest(artifact)||!['base','adapted'].includes(model))throw new Error('invalid model identity');
 const copy=x=>structuredClone(x);
 let chain=null,background=null;
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function cancelBackground(){background=null;}
 // Only an explicitly observed, single ASCII append in the same word may retain a lease.
 function retain(text,task,slots,append){
  if(!background||append!==true||s.review||s.display||clock()-background.start>3000||task!==s.task)return false;
  const ascii=x=>/^[A-Za-z0-9]$/.test(x);
  if(task==='complete')return text.startsWith(s.text)&&ascii(text.slice(s.text.length))&&B.completionBounds(s.text).prefix.length>0;
  if(task!=='repair'||text!==s.text||s.slots.filter(x=>x.lock===null).length!==1)return false;
  const i=s.slots.findIndex(x=>x.lock===null), before=s.slots[i].prefix, after=slots[i]?.prefix;
  if(typeof after!=='string'||!after.startsWith(before)||!ascii(after.slice(before.length)))return false;
  return same(slots,s.slots.map((x,j)=>j===i?{...x,prefix:after}:x));
 }
 const literalOK=t=>typeof t==='string'&&t.length<=4096&&!/[\u0000-\u0008\u000b-\u001f\u007f]/u.test(t);
 function repairBans(text,i){return chain?.text===text?copy(chain.bans[i]||[]):[];}
 let s={revision:0,profileEpoch:0,modelEpoch:0,model,artifact,task:'complete',text:'',slots:[],context:[],memory:[],request:null,offers:[],review:null,display:null};
 const advance=(keepBackground=false)=>{if(!keepBackground)cancelBackground();s.revision++;s.request=null;s.offers=[];s.review=null;s.display=null;};
 const snapshot=()=>copy(s);
 function invalidate(){if(!s.display)advance();return snapshot();}
 function requestShape(requestId,limit=3,deadlineMs=s.task==='complete'?350:1500){
  return {requestId,revision:s.revision,profileEpoch:s.profileEpoch,modelEpoch:s.modelEpoch,model:s.model,
   task:s.task,context:copy(s.context),text:s.text,slots:copy(s.slots),memory:copy(s.memory),limit,deadlineMs,candidates:[]};
 }
 function edit(text,{task='complete',slots=[],appendBackground=false}={}){
  if(!['complete','initial','repair'].includes(task))throw new Error('invalid task');
  if(s.display)throw new Error('display active');
  if(task==='repair')slots=slots.map((slot,i)=>slot.lock===null?{...slot,rejected:[...new Set([...repairBans(text,i),...slot.rejected])]}:slot);
  const probe={...requestShape('check'),text,task,slots};
  if(!B.validRequest(probe)){advance();throw new Error('invalid edit');}
  advance(retain(text,task,slots,appendBackground));
  if(chain?.text!==text||task==='initial')chain=null;
  s.text=text;s.task=task;s.slots=copy(slots);return snapshot();
 }
 function editLiteral(text,{resetRepair=false,appendBackground=false}={}){
  if(s.display)throw new Error('display active');
  if(!literalOK(text)){advance();throw new Error('unsupported literal');}
  advance(!resetRepair&&retain(text,'complete',[],appendBackground));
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
  return commitDraft(next);
 }
 function commitDraft(next){
  const prior=s.task==='repair'?{text:next,bans:s.slots.map((slot,i)=>[...new Set([...repairBans(s.text,i),...slot.rejected])])}:null;
  edit(next);chain=prior;return true;
 }
 // The writer explicitly declares their hint complete. Never infer a word end
 // from a token, a timeout, or an unsuccessful prediction.
 function ownSpelling(revision){
  if(revision!==s.revision||s.review||s.display||s.task!=='repair'||s.slots.filter(x=>x.lock===null).length!==1)return false;
  const pieces=B.separators(s.text);
  const next=s.slots.reduce((v,x,i)=>v+(x.lock??x.prefix)+pieces[i+1],pieces[0]);
  if(!B.legalCandidate(requestShape('spelling'),next))return false;
  return commitDraft(next);
 }
 function openReview(){
  if(s.task!=='complete'||!literalOK(s.text)||!s.text.trim()||s.display)return null;
  cancelBackground();s.request=null;s.offers=[];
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
 // Background requests do not replace the foreground ticket, and never send saved phrases.
 function beginBackground(neuralArtifact){
  if(background||s.review||s.display||!B.digest(neuralArtifact))return null;
  if(s.task==='complete'?B.completionBounds(s.text).prefix.length<1:s.task!=='repair'||s.slots.filter(x=>x.lock===null).length!==1)return null;
  const r={...requestShape(idFactory(),1,3000),model:'adapted',memory:[]};
  if(!B.validRequest(r))return null;
  background={request:copy(r),artifact:neuralArtifact,start:clock()};return copy(r);
 }
 // Keep one answer on its original lease. An append retains it only via retain().
 function stageBackground(requestId,response){
  if(!background||background.request.requestId!==requestId||background.response)return false;
  const age=clock()-background.start;
  if(!Number.isFinite(age)||age<0||age>3000||s.review||s.display||
     !B.verifyResponse(background.request,response,background.artifact)||response.status!=='ok'){
   cancelBackground();return false;
  }
  background.response=copy(response);
  return !!pending();
 }
 function pending(){
  if(!background)return null;
  const age=clock()-background.start;
  if(!Number.isFinite(age)||age<0||age>3000||s.review||s.display){cancelBackground();return null;}
  if(!background.response)return null;
  const value=background.response.proposals[0].text;
  const r=requestShape('pending',1,3000);
  if(!B.validRequest(r)||!B.legalCandidate(r,value)){cancelBackground();return null;}
  const i=r.slots.findIndex(x=>x.lock===null),prefix=i<0?B.completionBounds(r.text).prefix:r.slots[i].prefix;
  const word=i<0?value:B.tokens(value)[i];
  if(!word.startsWith(prefix)||Array.from(word).length-Array.from(prefix).length<2){cancelBackground();return null;}
  return {text:value,age,source:background.artifact};
 }
 function takePending(revision,interactionLocked=true){
  if(interactionLocked||s.offers.length||revision!==s.revision||!pending())return null;
  return finishBackground(background.request.requestId,background.response,{interactionLocked:false});
 }
 // A deliberate new check ends the previous selection window. Keep an
 // already running or verified same-state lease, never a previous offer.
 function recheck(){
  if(s.review||s.display||s.memory.length)return false;
  if(s.task==='complete'?!B.completionBounds(s.text).prefix:s.task!=='repair'||s.slots.filter(x=>x.lock===null).length!==1)return false;
  advance(true);return true;
 }
 function finishBackground(requestId,response,{interactionLocked=true}={}){
  if(!background||background.request.requestId!==requestId)return null;
  const job=background;cancelBackground();
  if(interactionLocked||s.review||s.display||s.offers.length||clock()-job.start>3000||!B.verifyResponse(job.request,response,job.artifact)||response.status!=='ok')return null;
  const r=requestShape(idFactory(),1,3000), value=response.proposals[0].text;
  if(!B.validRequest(r)||!B.legalCandidate(r,value))return null;
  const i=r.slots.findIndex(x=>x.lock===null), prefix=i<0?B.completionBounds(r.text).prefix:r.slots[i].prefix;
  const word=i<0?value:B.tokens(value)[i];
  if(!word.startsWith(prefix)||Array.from(word).length-Array.from(prefix).length<2)return null;
  // Fresh local ticket, not a relabelled neural response. The original digest was verified above.
  s.request=r;s.offers=[{candidateId:'neural-1',text:value,logScore:null}];
  return {request:copy(r),source:job.artifact};
 }
 function rememberDisplayed(){
  if(s.display===null)return false;
  const memory=[...new Set([...s.memory,s.display])].slice(-100);
  if(!B.validRequest({...requestShape('check'),text:'',task:'complete',slots:[],memory}))return false;
  s.memory=memory;s.profileEpoch++;return true;
 }
 function nextMessage(){advance();chain=null;s.text='';s.task='complete';s.slots=[];s.context=[];return snapshot();}
 return Object.freeze({snapshot,ownSpelling,recheck,edit,editLiteral,invalidate,repairBans,context,profile,changeModel,request,receive,accept,openReview,cancelReview,confirm,beginBackground,stageBackground,pending,takePending,finishBackground,cancelBackground,rememberDisplayed,nextMessage});
}
module.exports={createController};
