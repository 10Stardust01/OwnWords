if($('model-load')){
 const stat=$('model-status'),ask=$('model-ask'),stop=$('model-stop'),file=$('model-file'),load=$('model-load'),answer=$('model-answer'),auto=$('auto-run');
 let runtime,busy=false,loaded=false,controller,pending,serial=0,queuedModel=false;
 const status=t=>{if(stat.textContent!==t)stat.textContent=t;};
 function controls(){
  load.hidden=loaded||busy;file.disabled=loaded||busy;stop.hidden=!busy&&!loaded;
  stop.textContent=loaded?'Unload model':'Cancel loading';
  ask.hidden=!loaded;ask.disabled=busy;
  $('model-state').textContent=loaded?'Active':busy?'Loading':'Off';
  $('model-box').classList.toggle('active',loaded);
  $('model-setup').hidden=loaded||busy;
  updateAssistance();
 }
 const allowed=()=>loaded&&ready()&&!document.hidden&&!$('studio').hidden&&policy.value!=='off'&&draft.value.trim()&&!C.snapshot().memory.length;
 function resetModel(){
  serial++;clearTimeout(pending);queuedModel=false;answer.replaceChildren();
 }
 wakeModel=()=>{
  resetModel();
  if(!loaded){
   if(!busy&&(policy.value==='off'||stat.dataset?.policyPaused)){
    if(stat.dataset)stat.dataset.policyPaused=policy.value==='off'?'yes':'';
    status(policy.value==='off'?'Suggestions are off. Turn them on in Prediction settings.':'Load the model for context-aware replies on this device.');
   }
   return;
  }
  if(policy.value==='off')return status('Suggestions are off. Turn them on in Prediction settings.');
  if(C.snapshot().memory.length)return status('Personal phrases active. Clear them to resume model suggestions.');
  if(!allowed()||!auto.checked)return status(auto.checked?'Ready when you write.':'Choose Suggest now for this draft.');
  status('Waiting for a pause…');
  pending=setTimeout(()=>{if(allowed()&&auto.checked){if(busy)queuedModel=true;else runModel()}},850);
 };
 neuralClear=resetModel;auto.onchange=wakeModel;
 document.addEventListener('visibilitychange',wakeModel);
 window.addEventListener('ownwords-view',wakeModel);
 dialog.addEventListener('close',wakeModel);
 async function shut(){
  resetModel();controller?.abort();controller=null;busy=false;loaded=false;controls();status(policy.value==='off'?'Suggestions are off.':'Model off. Instant predictions stay available.');
  try{await runtime?.unload()}catch{}
 }
 stop.onclick=shut;
 const cacheKey=new URL('/ownwords-verified-q4-v1',location.href).href;
 async function cached(){
  try{return await (await caches.open('ownwords-model')).match(cacheKey)}catch{return null}
 }
 async function cacheUI(){
  const found=!!await cached();$('forget-model').hidden=!found;
  if(!busy&&!loaded)load.textContent=file.files[0]?'Load selected GGUF':found?'Load saved model':'Load model · 1.29 GB';
 }
 file.onchange=cacheUI;
 $('forget-model').onclick=async()=>{
  try{await (await caches.open('ownwords-model')).delete(cacheKey);await cacheUI();status('Saved copy removed.')}catch{status('Could not clear the copy. Use your browser’s site data settings.')}
 };
 cacheUI();
 load.onclick=async()=>{
  if(busy||loaded)return;
  const job=controller=new AbortController();busy=true;controls();status('Opening browser runtime…');
  try{
   runtime=await import('./reader.js');job.signal.throwIfAborted();
   const entry=file.files[0]?null:await cached();
   const source=file.files[0]||(entry?await entry.blob():null);
   job.signal.throwIfAborted();
   const verified=await runtime.load(source,s=>{if(job===controller)status(s)},job.signal,$('model-cpu').checked);
   if(job!==controller)return;
   loaded=true;busy=false;controls();wakeModel();
   if(!entry&&$('save-model').checked){
    try{await (await caches.open('ownwords-model')).put(cacheKey,new Response(verified));await cacheUI();}
    catch{$('cache-note').textContent='Could not save a copy. This session still works.'}
   }
  }catch(e){
   if(controller!==job)return;
   const why=stat.textContent;
   await shut();await cacheUI();
   status(why.startsWith('Verified')?'Runtime could not start. Try CPU mode or the downloadable editor.':/Checksum|Choose the published/.test(e.message)?e.message:'Could not load. Choose a local GGUF or try the downloadable editor.');
  }
 };
 ask.onclick=()=>{clearTimeout(pending);if(allowed())runModel();else status('Enter a draft with suggestions on and no saved phrases.')};
 async function runModel(){
  if(!allowed()||busy)return;
  const ticket=serial;
  const {revision,profileEpoch,modelEpoch,task,text,context,slots}=C.snapshot();
  const picked=boundary!==null;
  const r={requestId:'browser',revision,profileEpoch,modelEpoch,model:'adapted',task,context,text:picked?text+' ':text,slots,memory:[],limit:1,candidates:[],deadlineMs:60000};
  if(!B.validRequest(r)||!text.trim())return status('Enter a message or cue first.');
  const query=prompt(r);
  if(query.length>2100)return status('Try a shorter draft or conversation.');
  const job=controller,live=()=>loaded&&job===controller&&ticket===serial&&allowed()&&C.snapshot().revision===revision&&C.snapshot().text===text&&policy.value!=='off'&&!C.snapshot().memory.length;
  answer.replaceChildren();busy=true;controls();status('Running OwnWords-2B locally. You can keep typing.');
  try{
   const value=await runtime.infer(query,task==='complete'?20:120);
   if(job!==controller)return;
   if(!live())return;
   if(!B.legalCandidate(r,value))return status('No model suggestion matched this cue. Add another letter or use local predictions.');
   const next=task==='complete'?B.completionText(r.text,value):value;
   if(next===text)return status('The model returned the same draft.');
   const accept=button(next,e=>{
    if(!e.isTrusted||!live()||!B.legalCandidate(r,value))return;
    mode.value='complete';edit(next,{resetRepair:true,afterPick:task==='complete'});draft.focus();scanner.invalidate();
   });
   accept.setAttribute('aria-label',next+' (OwnWords-2B suggestion)');answer.append(accept);
   status('OwnWords-2B suggestion · select to apply.');
  }catch{if(job===controller&&ticket===serial)status('No response. Try a shorter message, CPU mode or the local launcher.');}
  finally{if(job===controller){busy=false;controls();if(queuedModel){queuedModel=false;if(allowed()&&auto.checked)runModel();}}}
 };
 controls();
}
