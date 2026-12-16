'use strict';
const {createController}=require('../core/controller.cjs');
const B=require('../core/bridge.cjs');
const {candidates}=require('./local-policy.cjs');
const {createSwitchScanner}=require('./switch-scan.cjs');
const artifact='177453b7606974555b43c5d247324d18de9356b0b4540fdea97027008c8fffee';
const C=createController({artifact});
const $=id=>document.getElementById(id);
const draft=$('draft'),mode=$('mode'),offers=$('offers'),dialog=$('confirm-dialog'),policy=$('prediction'),show=$('show'),neural=$('neural');
let broker=null,neuralBusy=false;
let timer=null,composing=false,repairing=false,valid=true,contextOK=true,history=[],review=null,press=null;
function say(s){$('status').textContent=s;}
const switchActions=new WeakMap();
function button(label,action){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',action);switchActions.set(b,action);return b;}
function clearOffers(){clearTimeout(timer);timer=null;offers.replaceChildren();}
function invalidate(){clearOffers();C.invalidate();}
const atTail=()=>draft.selectionStart===draft.selectionEnd&&draft.selectionEnd===draft.value.length;
function ready(){const s=C.snapshot();return valid&&contextOK&&!composing&&!dialog.open&&!s.display&&s.text===draft.value&&(repairing?s.task==='repair':mode.value==='initial'?s.task==='initial':s.task==='complete'&&atTail());}
function edit(value,{record=true,resetRepair=false,appendBackground=false}={}){
 clearOffers();if(!appendBackground)C.invalidate();
 if(record&&C.snapshot().text!==value){history.push(C.snapshot().text);history=history.slice(-100);}
 repairing=false;$('repair').replaceChildren();$('literal').hidden=true;
 if(draft.value!==value)draft.value=value;
 valid=false;
 try{
  if(mode.value==='initial'&&value.trim()){
   const letters=Array.from(value.replace(/\s/g,''));
   if(letters.length>32||letters.some(x=>!/^[\p{L}\p{N}]$/u.test(x)))throw Error('Enter up to 32 initials, or use full text.');
   C.edit(value,{task:'initial',slots:letters.map((prefix,i)=>({id:String(i),lock:null,prefix,rejected:[]}))});
  }else C.editLiteral(value,{resetRepair,appendBackground});
  valid=true;
 }catch(e){C.cancelBackground();say(e.message);}
 $('review').disabled=!valid||mode.value!=='complete';
 schedule();
}
function schedule(){
 clearTimeout(timer);timer=null;
 if(!ready()||policy.value==='off')return;
 if(/[\u0000-\u001f\u007f]/u.test(draft.value)){say('Literal writing is available. Suggestions are paused for this text.');return;}
 timer=setTimeout(generate,120);
}
function generate(){
 timer=null;
 if(!ready()||policy.value==='off')return;
 let r;try{r=C.request({limit:1,deadlineMs:repairing||mode.value==='initial'?1500:350});}catch{return;}
 const t=performance.now();let values=[];
 try{values=candidates(r,policy.value);}catch{say('Suggestions unavailable. Keep typing.');return;}
 const elapsedMs=performance.now()-t;
 const p=values.map((text,i)=>({candidateId:String(i),text,logScore:null}));
 const status=elapsedMs>r.deadlineMs?'timeout':p.length?'ok':'abstain';
 if(!ready()||!C.receive({...Object.fromEntries(B.ticketKeys.map(k=>[k,r[k]])),artifactSha256:artifact,status,proposals:status==='ok'?p:[],preference:null,elapsedMs}))return;
 renderOffers(r,'Local');
 say(p.length&&status==='ok'?'One optional suggestion.':'No matching suggestion. Keep typing.');
 launchNeural();
}
function renderOffers(r,source){
 offers.replaceChildren();
 for(const v of C.snapshot().offers){
  const b=button(v.text,e=>{
   if(!e.isTrusted||!ready()||!C.accept(v.candidateId,r.requestId,r.revision)){invalidate();return say('Suggestion no longer available.');}
   history.push(r.text);mode.value='complete';edit(C.snapshot().text,{record:false});draft.focus();draft.setSelectionRange(draft.value.length,draft.value.length);
  });
  b.setAttribute('aria-label',v.text+' ('+source+' suggestion)');
  offers.append(b);
 }
 }
async function launchNeural(){
 if(!broker||!neural.checked||neuralBusy||!ready()||policy.value==='off'||C.snapshot().offers.length)return;
 const r=C.beginBackground(broker.artifact);if(!r)return;
 neuralBusy=true;$('neural-status').textContent='Checking a local neural suggestion. Keep writing.';
 try{
  const response=await fetch('/api/propose',{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',headers:{'Content-Type':'application/json','X-OwnWords-Session':broker.token},body:JSON.stringify(r),signal:AbortSignal.timeout(3400)});
  if(!response.ok)throw Error('local reader unavailable');
  const p=await response.json();
  const result=C.finishBackground(r.requestId,p,{interactionLocked:!neural.checked||!ready()||timer!==null||offers.contains(document.activeElement)});
  if(result){renderOffers(result.request,'Neural');say('One optional neural suggestion.');}
  $('neural-status').textContent=neural.checked?'Local neural assistance ready.':'Off.';
 }catch{C.cancelBackground();$('neural-status').textContent='Local neural reader unavailable. Local writing continues.';}
 finally{neuralBusy=false;}
}
// The file:// application never attempts a connection. Only the loopback broker can opt in.
if(location.protocol==='http:'&&location.hostname==='127.0.0.1')fetch('/api/status',{credentials:'omit',redirect:'error',cache:'no-store'}).then(r=>r.ok?r.json():null).then(v=>{
 if(v&&B.digest(v.artifact)&&typeof v.token==='string'){broker=v;$('neural-settings').hidden=false;}
}).catch(()=>{});
neural.addEventListener('change',()=>{invalidate();$('neural-status').textContent=neural.checked?'Local neural assistance enabled.':'Off.';schedule();});
function mark(){
 if(mode.value!=='complete'||!valid||composing||C.snapshot().text!==draft.value)return;
 const source=C.snapshot().text,ws=B.tokens(source);
 if(!ws.length||ws.length>32||/[\u0000-\u001f\u007f]/u.test(source))return say('Repair is available for single-line messages of 1–32 words.');
 invalidate();repairing=true;$('literal').hidden=false;$('review').disabled=true;
 const marked=new Set(),prefixes=new Map();
 const render=()=>{
  invalidate();$('repair').replaceChildren();
  ws.forEach((w,i)=>{
   const b=button((marked.has(i)?'Replace ':'Keep ')+(i+1)+': '+w,()=>{
    if(marked.has(i)){marked.delete(i);prefixes.delete(i);}else{marked.add(i);prefixes.set(i,Array.from(w)[0]);}render();
   });
   b.classList.toggle('marked',marked.has(i));b.setAttribute('aria-pressed',String(marked.has(i)));$('repair').append(b);
   if(marked.has(i)){
    const inp=document.createElement('input');inp.setAttribute('aria-label','Prefix for word '+(i+1));inp.value=prefixes.get(i);inp.maxLength=32;
    inp.addEventListener('input',e=>{prefixes.set(i,inp.value);update(e.isTrusted&&e.inputType==='insertText');});$('repair').append(inp);
   }
  });update();
 };
 function update(appendBackground=false){
  clearOffers();if(!appendBackground)C.invalidate();valid=false;
  if(!marked.size){C.editLiteral(source);valid=true;say('Choose a word to replace.');return;}
  try{C.edit(source,{task:'repair',appendBackground,slots:ws.map((w,i)=>({id:String(i),lock:marked.has(i)?null:w,prefix:marked.has(i)?prefixes.get(i):Array.from(w)[0],rejected:marked.has(i)?[w]:[]}))});valid=true;schedule();}
  catch{C.cancelBackground();say('Enter a valid nonempty word prefix.');}
 }
 render();
}
draft.addEventListener('input',e=>{if(!composing){caret=draft.selectionStart+':'+draft.selectionEnd;edit(draft.value,{appendBackground:e.isTrusted&&e.inputType==='insertText'&&atTail()&&mode.value==='complete'});}else invalidate();});
draft.addEventListener('compositionstart',()=>{composing=true;invalidate();$('review').disabled=true;});
draft.addEventListener('compositionend',()=>{composing=false;edit(draft.value);});
let caret='';
function selectionChanged(){const k=draft.selectionStart+':'+draft.selectionEnd;if(k===caret)return;caret=k;if(dialog.open||C.snapshot().display||repairing)return;invalidate();schedule();}
draft.addEventListener('select',selectionChanged);document.addEventListener('selectionchange',selectionChanged);
mode.addEventListener('change',()=>edit(draft.value,{resetRepair:true}));
policy.addEventListener('change',()=>{invalidate();schedule();});
$('context').addEventListener('input',()=>{invalidate();contextOK=false;try{C.context($('context').value?[$('context').value]:[]);contextOK=true;schedule();}catch{say('Context is not supported. Suggestions paused.');}});
$('undo').addEventListener('click',()=>{if(history.length){mode.value='complete';edit(history.pop(),{record:false,resetRepair:true});}});
$('mark').addEventListener('click',mark);
$('literal').addEventListener('click',()=>{mode.value='complete';edit(draft.value);});
function insert(value,event){
 const a=draft.selectionStart,b=draft.selectionEnd;
 const appendBackground=event?.isTrusted===true&&a===b&&b===draft.value.length&&mode.value==='complete'&&!repairing&&/^[A-Za-z0-9]$/.test(value);
 let next,pos;
 if(value==='⌫'){const head=draft.value.slice(0,a),segments=[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(head)];pos=a===b?(segments.at(-1)?.index??0):a;next=draft.value.slice(0,pos)+draft.value.slice(b);}
 else{next=draft.value.slice(0,a)+value+draft.value.slice(b);pos=a+value.length;}
 if(next.length>4096){say('Message length limit reached.');return;}
 edit(next,{appendBackground});draft.setSelectionRange(pos,pos);caret=pos+':'+pos;
}
let keyPage='lower';
function moveCaret(direction){
 const a=draft.selectionStart,b=draft.selectionEnd;
 const boundaries=[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(draft.value)].map(x=>x.index).concat(draft.value.length);
 const pos=direction<0?(a!==b?a:boundaries.filter(x=>x<a).at(-1)??0):(a!==b?b:boundaries.find(x=>x>b)??draft.value.length);
 draft.setSelectionRange(pos,pos);selectionChanged();
}
function renderKeyboard(){
 const keys=keyPage==='symbols'?Array.from("0123456789@#$%&*()-_+=:;\"'/\\[]{}<>~`|^.,?!"):Array.from(keyPage==='upper'?'QWERTYUIOPASDFGHJKLZXCVBNM.,?!':'qwertyuiopasdfghjklzxcvbnm.,?!');
 keys.push(' ','⌫','\n');$('keyboard').replaceChildren();
 for(let i=0;i<keys.length;i+=8){const row=document.createElement('div');row.className='keyboard-group';row.setAttribute('aria-label','Keyboard group '+(1+i/8));for(const k of keys.slice(i,i+8))row.append(button(k===' '?'Space':k==='\n'?'New line':k,e=>insert(k,e)));$('keyboard').append(row);}
 $('case-key').textContent=keyPage==='upper'?'Lowercase':'Uppercase';$('symbol-key').textContent=keyPage==='symbols'?'Letters':'Numbers & symbols';
 $('case-key').setAttribute('aria-pressed',String(keyPage==='upper'));$('symbol-key').setAttribute('aria-pressed',String(keyPage==='symbols'));
}
$('case-key').addEventListener('click',()=>{keyPage=keyPage==='upper'?'lower':'upper';renderKeyboard();scanner.invalidate();});
$('symbol-key').addEventListener('click',()=>{keyPage=keyPage==='symbols'?'lower':'symbols';renderKeyboard();scanner.invalidate();});
$('caret-left').addEventListener('click',()=>moveCaret(-1));$('caret-right').addEventListener('click',()=>moveCaret(1));
$('mode-key').addEventListener('click',()=>{mode.value=mode.value==='complete'?'initial':'complete';edit(draft.value,{resetRepair:true});});
renderKeyboard();
function phrases(){
 $('phrases').replaceChildren();
 for(const phrase of C.snapshot().memory){const li=document.createElement('li');li.textContent=phrase;li.append(button('Use',()=>{mode.value='complete';edit(phrase,{resetRepair:true});}),button('Remove',()=>{C.profile(C.snapshot().memory.filter(x=>x!==phrase));invalidate();phrases();schedule();}));$('phrases').append(li);}
}
$('clear-memory').addEventListener('click',()=>{C.profile([]);invalidate();phrases();schedule();});
$('review').addEventListener('click',()=>{
 if(repairing||composing||!valid||C.snapshot().text!==draft.value)return;
 clearOffers();review=C.openReview();if(!review)return;
 press=null;$('review-text').textContent=review.literal;$('save').checked=false;dialog.showModal();$('cancel').focus();scanner.invalidate();
});
$('cancel').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{C.cancelReview();review=null;press=null;if(!C.snapshot().display)draft.focus();scanner.invalidate();});
function confirm(gesture){
 if(!review||!dialog.open||C.snapshot().text!==draft.value)return;
 const text=C.confirm(review,{gesture,fresh:true});if(text===null)return;
 if($('save').checked){if(C.rememberDisplayed())phrases();else say('Message shown; this phrase cannot be saved.');}
 dialog.close();$('display-text').textContent=text;$('display').hidden=false;
 for(const section of document.querySelectorAll('main > section:not(#display), main > details'))section.hidden=true;
 $('another').focus();scanner.invalidate();
}
// A fresh deliberate press AND release after review. No synthetic click or key repeat.
show.addEventListener('pointerdown',e=>{if(e.isTrusted&&review&&e.isPrimary&&e.button===0)press={nonce:review.nonce,kind:'pointer',id:e.pointerId};});
show.addEventListener('pointerup',e=>{const p=press;press=null;if(e.isTrusted&&p?.kind==='pointer'&&p.id===e.pointerId&&p.nonce===review?.nonce&&document.elementFromPoint(e.clientX,e.clientY)===show)confirm('pointer');});
show.addEventListener('pointercancel',()=>{press=null;});
show.addEventListener('blur',()=>{press=null;});
show.addEventListener('keydown',e=>{if(!['Enter',' '].includes(e.key))return;e.preventDefault();if(e.isTrusted&&!e.repeat&&review)press={nonce:review.nonce,kind:'keyboard',key:e.key};});
show.addEventListener('keyup',e=>{if(!['Enter',' '].includes(e.key))return;e.preventDefault();const p=press;press=null;if(e.isTrusted&&p?.kind==='keyboard'&&p.key===e.key&&p.nonce===review?.nonce)confirm('keyboard');});
show.addEventListener('click',e=>e.preventDefault());
$('another').addEventListener('click',()=>{
 C.nextMessage();$('display').hidden=true;for(const section of document.querySelectorAll('main > section:not(#display),main > details'))section.hidden=false;
 mode.value='complete';history=[];$('context').value='';contextOK=true;keyPage='lower';renderKeyboard();edit('',{record:false});draft.focus();
});
const scanner=createSwitchScanner({
 toggle:$('scan-toggle'),interval:$('scan-speed'),status:$('scan-status'),
 guard:()=>{const s=C.snapshot();return JSON.stringify([s.revision,s.profileEpoch,s.modelEpoch,review?.nonce,dialog.open,draft.selectionStart,draft.selectionEnd,s.display]);},
 groups:()=>{
  if(dialog.open)return [{id:'review',label:'Review',el:dialog,items:[$('cancel'),$('save'),show]}];
  if(C.snapshot().display)return [{id:'display',label:'Message',el:$('display'),items:[$('another')]}];
  const gs=[{id:'write-actions',label:'Writing actions',el:$('write-actions'),items:[$('undo'),$('mark'),$('literal'),$('review')]},
    {id:'offers',label:'Suggestions',el:offers,items:[...offers.querySelectorAll('button')]},
    {id:'repair',label:'Repair words',el:$('repair'),items:[...$('repair').querySelectorAll('button')]}];
  gs.push({id:'keyboard-actions',label:'Keyboard controls',el:$('keyboard-actions'),items:[$('case-key'),$('symbol-key'),$('caret-left'),$('caret-right'),$('mode-key')]});
  [...$('keyboard').querySelectorAll('.keyboard-group')].forEach((row,i)=>gs.push({id:'keys-'+i,label:'Keyboard '+(1+i),el:row,items:[...row.querySelectorAll('button')]}));
  return gs;
 },
 activate:(el,e)=>{
  if(!e.isTrusted)return;
  if(el===show){confirm('switch');return;}
  const action=switchActions.get(el);if(action){action(e);return;}
  if([$('cancel'),$('save'),$('another'),$('undo'),$('mark'),$('literal'),$('review'),$('case-key'),$('symbol-key'),$('caret-left'),$('caret-right'),$('mode-key')].includes(el))el.click();
 }
});
edit('',{record:false});
