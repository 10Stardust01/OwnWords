'use strict';
const {createController}=require('../core/controller.cjs');
const B=require('../core/bridge.cjs');
const model=require('../../model/engine.js');
const artifact='177453b7606974555b43c5d247324d18de9356b0b4540fdea97027008c8fffee';
const C=createController({artifact});
const $=id=>document.getElementById(id);
const draft=$('draft'), mode=$('mode'), offers=$('offers'), dialog=$('confirm-dialog');
let timer=null, composing=false, repairing=false, history=[],review=null;
function say(s){$('status').textContent=s;}
function button(label,action){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',action);return b;}
function clearOffers(){clearTimeout(timer);offers.replaceChildren();}
function edit(value,{record=true}={}){
 clearOffers();
 if(record&&C.snapshot().text!==value){history.push(C.snapshot().text);history=history.slice(-100);}
 repairing=false;$('repair').replaceChildren();$('literal').hidden=true;
 try{
  if(mode.value==='initial'&&value.trim()){
   const letters=Array.from(value.replace(/\s/g,''));
   if(letters.length>32||letters.some(x=>!/^[\p{L}\p{N}]$/u.test(x)))throw Error('Enter up to 32 initials, or use full text.');
   C.edit(value,{task:'initial',slots:letters.map((prefix,i)=>({id:String(i),lock:null,prefix,rejected:[]}))});
  }else C.edit(value);
 }catch(e){say(e.message);$('review').disabled=true;return;}
 draft.value=value;$('review').disabled=mode.value!=='complete';
 schedule();
}
function schedule(){
 clearTimeout(timer);
 if(composing||dialog.open||C.snapshot().display)return;
 if(mode.value==='complete'&&(draft.selectionStart!==draft.selectionEnd||draft.selectionEnd!==draft.value.length)){say('Continue typing or move to the end for suggestions.');return;}
 if(!draft.value.trim()&&mode.value==='initial')return;
 timer=setTimeout(generate,120);
}
function generate(){
 if(composing||dialog.open)return;
 let r;try{r=C.request({limit:3,deadlineMs:1500});}catch{return;}
 const t=performance.now(),common={context:r.context,memory:r.memory,limit:r.limit,mode:'adaptive'};
 let values=[];
 if(r.task==='complete'){
  const {left,prefix}=B.completionBounds(r.text);values=model.complete({...common,left,prefix});
 }else{
  const locks={},rejected={};r.slots.forEach((s,i)=>{if(s.lock!==null)locks[i]=s.lock;rejected[i]=s.rejected;});
  values=model.suggest({...common,cue:r.slots.map(s=>s.prefix),locks,rejected}).map(c=>{
   if(r.task!=='repair')return c.text;
   let i=0;return r.text.replace(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{M}\p{N}]+)*/gu,()=>c.words[i++]);
  });
 }
 const elapsedMs=performance.now()-t;
 const p=[...new Set(values)].filter(v=>B.legalCandidate(r,v)).slice(0,3).map((text,i)=>({candidateId:String(i),text,logScore:null}));
 const status=elapsedMs>r.deadlineMs?'timeout':p.length?'ok':'abstain';
 if(!C.receive({...Object.fromEntries(B.ticketKeys.map(k=>[k,r[k]])),artifactSha256:artifact,status,proposals:status==='ok'?p:[],preference:null,elapsedMs}))return;
 offers.replaceChildren();
 for(const v of C.snapshot().offers)offers.append(button(v.text,()=>{
  if(!C.accept(v.candidateId,r.requestId,r.revision))return say('Suggestions changed. Choose again.');
  history.push(r.text);mode.value='complete';edit(C.snapshot().text,{record:false});draft.focus();
 }));
 say(p.length&&status==='ok'?p.length+' optional suggestions.':'No matching suggestion. Keep typing.');
}
function mark(){
 if(mode.value!=='complete')return;
 const source=C.snapshot().text,ws=B.tokens(source);
 if(!ws.length||ws.length>32)return say('Repair is available for messages of 1–32 words.');
 clearOffers();repairing=true;$('literal').hidden=false;$('review').disabled=true;
 const marked=new Set(),prefixes=new Map();
 const render=()=>{
  clearOffers();$('repair').replaceChildren();
  ws.forEach((w,i)=>{
   const b=button((marked.has(i)?'Replace ':'Keep ')+(i+1)+': '+w,()=>{
    if(marked.has(i)){marked.delete(i);prefixes.delete(i);}else{marked.add(i);prefixes.set(i,Array.from(w)[0]);}render();
   });
   b.classList.toggle('marked',marked.has(i));b.setAttribute('aria-pressed',String(marked.has(i)));$('repair').append(b);
   if(marked.has(i)){
    const inp=document.createElement('input');inp.setAttribute('aria-label','Prefix for word '+(i+1));inp.value=prefixes.get(i);inp.maxLength=32;
    inp.addEventListener('input',()=>{prefixes.set(i,inp.value);update();});$('repair').append(inp);
   }
  });update();
 };
 function update(){
  clearOffers();
  if(!marked.size){C.edit(source);say('Choose a word to replace.');return;}
  try{C.edit(source,{task:'repair',slots:ws.map((w,i)=>({id:String(i),lock:marked.has(i)?null:w,prefix:marked.has(i)?prefixes.get(i):Array.from(w)[0],rejected:marked.has(i)?[w]:[]}))});schedule();}
  catch{say('Enter a nonempty word prefix.');}
 }
 render();
}
draft.addEventListener('input',()=>{if(!composing)edit(draft.value);});
draft.addEventListener('compositionstart',()=>{composing=true;clearOffers();});
draft.addEventListener('compositionend',()=>{composing=false;edit(draft.value);});
draft.addEventListener('select',()=>{clearOffers();schedule();});
mode.addEventListener('change',()=>edit(draft.value));
$('context').addEventListener('input',()=>{clearOffers();try{C.context($('context').value?[$('context').value]:[]);schedule();}catch{say('Context is not supported.');}});
$('undo').addEventListener('click',()=>{if(history.length){mode.value='complete';edit(history.pop(),{record:false});}});
$('mark').addEventListener('click',mark);
$('literal').addEventListener('click',()=>{mode.value='complete';edit(draft.value);});
function insert(value){
 const a=draft.selectionStart,b=draft.selectionEnd;
 let next,pos;
 if(value==='⌫'){const head=draft.value.slice(0,a),segments=[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(head)];pos=a===b?(segments.at(-1)?.index??0):a;next=draft.value.slice(0,pos)+draft.value.slice(b);}
 else{next=draft.value.slice(0,a)+value+draft.value.slice(b);pos=a+value.length;}
 edit(next);draft.setSelectionRange(pos,pos);
}
for(const k of Array.from('qwertyuiopasdfghjklzxcvbnm.,?!').concat([' ','⌫']))$('keyboard').append(button(k===' '?'Space':k,()=>insert(k)));
function phrases(){
 $('phrases').replaceChildren();
 for(const phrase of C.snapshot().memory){const li=document.createElement('li');li.textContent=phrase;li.append(button('Use',()=>{mode.value='complete';edit(phrase);}),button('Remove',()=>{C.profile(C.snapshot().memory.filter(x=>x!==phrase));clearOffers();phrases();schedule();}));$('phrases').append(li);}
}
$('clear-memory').addEventListener('click',()=>{C.profile([]);clearOffers();phrases();schedule();});
$('review').addEventListener('click',()=>{
 if(repairing||composing)return;
 review=C.openReview();if(!review)return;
 clearOffers();$('review-text').textContent=review.literal;$('save').checked=false;dialog.showModal();$('cancel').focus();
});
$('cancel').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{C.cancelReview();review=null;draft.focus();});
$('show').addEventListener('click',e=>{
 if(!e.isTrusted||!review)return;
 const text=C.confirm(review,{gesture:e.detail?'pointer':'keyboard',fresh:true});if(text===null)return;
 const save=$('save').checked;dialog.close();
 if(save){C.profile([...new Set([...C.snapshot().memory,text])].slice(-100));phrases();}
 $('display-text').textContent=text;$('display').hidden=false;
 for(const section of document.querySelectorAll('main > section:not(#display), main > details'))section.hidden=true;
 $('another').focus();
});
$('another').addEventListener('click',()=>{
 $('display').hidden=true;for(const section of document.querySelectorAll('main > section:not(#display),main > details'))section.hidden=false;
 mode.value='complete';history=[];$('context').value='';C.context([]);edit('',{record:false});draft.focus();
});
edit('',{record:false});
