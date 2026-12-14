'use strict';
(() => {
const $=id=>document.getElementById(id), M=window.OwnWords,W=window.Writer;
const input=$('input'), dialog=$('dialog'), content=$('content'), hint=$('hint');
function make(tag,txt='',cls=''){const e=document.createElement(tag);e.className=cls;e.textContent=txt;return e}
function button(label,run,cls='soft'){const e=make('button',label,cls);e.onclick=run;return e}
function icon(id){const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),u=document.createElementNS(s.namespaceURI,'use');u.setAttribute('href','#'+id);s.setAttribute('aria-hidden','true');s.append(u);return s}
function say(msg){$(dialog.open?'dialogSay':'announce').textContent=msg}
function pressed(node,on){node.setAttribute('aria-pressed',String(on))}
const key='ownwords-v1', defaults={bank:[],learn:false,stats:{},large:false,contrast:false,dwell:0,interval:1250,cost:1,scanCost:0,personal:true};
let pref=structuredClone(defaults), storage=true;
try{const p=JSON.parse(localStorage.getItem(key)||'{}');if(p&&typeof p==='object')Object.assign(pref,p)}catch{storage=false}
if(!Array.isArray(pref.bank)||!pref.bank.every(x=>typeof x==='string'))pref.bank=[];
function persist(){
 try{localStorage.setItem(key,JSON.stringify({...pref,stats:pref.learn?pref.stats:{}}));storage=true}
 catch{storage=false;say('Device storage unavailable. Changes will last for this tab only.')}
}
function appearance(){document.body.classList.toggle('large',pref.large);document.body.classList.toggle('contrast',pref.contrast)}
let state={mode:'short',cue:'ily',long:'',repair:null,topic:'',trial:true,origin:null};
let undo=[],choices=[],shift=false,symbols=false,scan=false,scanTimer,scanTarget,scanRow,dwellTimer,hovered;
let lastMs=0,session={confirmed:0,marks:0,chosen:0,complete:0,feedback:0};
const current=()=>state.repair?W.textOf(state.repair):state.mode==='long'?state.long:state.cue;
const useful=s=>Array.from(s).filter(c=>/[\p{L}\p{N}]/u.test(c)).join('').toLowerCase();
const params=(personal=pref.personal)=>({mode:personal?'adaptive':'static',ranking:personal?'effort':'likelihood',memory:personal&&!state.trial&&!state.demoRepair?pref.bank:[],context:personal&&state.topic?[state.topic]:[],limit:3});
const marks=()=>state.repair?Object.keys(state.repair.hints).length:0;
function save(){undo.push(structuredClone(state));if(undo.length>80)undo.shift()}
function clear(mode='short',keepContext=false){
 state={mode,cue:'',long:'',topic:keepContext?state.topic:'',repair:null,trial:false,origin:null};
}
function focusWrite(){const t=state.repair?marks()?hint:$('review'):input;t.focus({preventScroll:true});if(t.setSelectionRange)t.setSelectionRange(t.value.length,t.value.length)}
function goMode(mode,confirmed=false){
 if(mode===state.mode&&!state.repair)return focusWrite();
 if(marks()&&!confirmed){
   open('Leave guided repair?',para('Some words are still marked. Returning to the draft restores those words and clears its replacement rules.'),
    button('Continue replacing words',done,'primary wide'),
    button('Restore marked words and switch',()=>{done();goMode(mode,true)},'soft wide'));
   return;
 }
 save();
 if(state.repair)state.long=current();
 if(state.trial)state.cue='';
 state.trial=false;state.mode=mode;state.repair=null;
 if(mode==='short')state.origin=null;
 render();focusWrite()
}
function showDraft(v){
 save();state.origin=pref.personal?{length:W.units(state.cue).length,text:v.text}:null;
 state.trial=false;state.repair=W.start(v.text);state.mode='short';
 session.chosen++;render();$('chips').firstElementChild?.focus({preventScroll:true})
}
function useChoice(v){
 if(state.repair){
   save();W.accept(state.repair,v.words);session.chosen++;render();$('review').focus({preventScroll:true})
 }else if(state.mode==='short')showDraft(v);
 else {
   const s=state.long;const pos=input.selectionStart,end=input.selectionEnd;
   if(pos!==end||insideWord(s,pos)||!W.norm(v.text).startsWith(W.norm(wordAt(s,pos))))return updateChoices();
   save();
   const pre=wordAt(s,pos),suffix=s.slice(end);
   const extra=(suffix.length===0||/^[\p{L}\p{N}]/u.test(suffix))?' ':'';
   const before=s.slice(0,pos-pre.length)+v.text+extra;
   state.long=before+suffix;session.complete++;render();input.focus({preventScroll:true});input.setSelectionRange(before.length,before.length);updateChoices()
 }
}
const wordAt=(s,j)=>s.slice(0,j).match(/[\p{L}\p{N}'’]+$/u)?.[0]||'';
const insideWord=(s,j)=>/^[\p{L}\p{N}\p{M}'’]/u.test(s.slice(j));
function infer(opts=params()){
 const r=state.repair;
 if(r)return marks()?W.repairs(r,opts):[];
 if(state.mode==='short'){
  if(!state.cue||W.units(state.cue).length>32)return [];
  return M.suggest({...opts,cue:state.cue});
 }
 const s=state.long,j=input.selectionStart??s.length,pre=wordAt(s,j),left=s.slice(0,j-pre.length);
 if(input.selectionEnd!==j||insideWord(s,j))return [];
 const query={...opts,left,prefix:pre};
 const items=opts.mode==='static'?M.complete(query):window.Timing.complete(query,window.OwnWordsValues[pref.scanCost]);
 return items.filter(w=>W.norm(w).startsWith(W.norm(pre))).map(w=>({text:pre+w.slice(pre.length)}))
}
function updateChoices(){
 const start=performance.now();choices=infer();lastMs=performance.now()-start;
 const r=state.repair, intro=$('guidance'),box=$('suggestions');
 const blank=state.mode==='short'&&!r&&!state.cue;
 $('clarify').hidden=true;
 $('cycle').hidden=marks()<2;
 if(marks()>1&&pref.personal&&window.Clarify){
  const plan=window.Clarify.recommend(r,W.repairs(r,{...params(),limit:12}));
  if(plan){
   $('clarify').hidden=false;
   $('clarify').textContent='Try a letter at word '+(plan.index+1);
   $('clarify').onclick=()=>{r.focused=plan.index;render();focusWrite();say('Add a letter for '+r.words[plan.index])};
  }
 }
 box.replaceChildren();
 $('sTitle').textContent=r?marks()?'Possible corrections':'Your draft':state.mode==='long'?'Word suggestions':blank?'Try some initials':'Possible messages';
 $('review').disabled=!!marks()||!(r||state.mode==='long'&&state.long.trim());
 $('review').hidden=state.mode==='short'&&!r;
 $('repairText').hidden=state.mode!=='long'||!!r;
 if(!$('repairText').hidden){
  const n=M.tokenize(state.long).length;
  $('repairText').disabled=!n||n>32;
  $('repairText').title='Mark words in a message of 1 to 32 words';
 }
 $('compare').disabled=!!r&&!marks()||blank;
 if(blank){
  intro.textContent='Type the first letter of each word or choose an example.';
  for(const [cue,text] of [['ily','I love you'],['cyhm','Can you help me'],['tysm','Thank you so much']]){
   let b=button(text,()=>{save();state.cue=cue;state.trial=true;render()},'choice');b.prepend(make('small',cue.toUpperCase()));box.append(b)
  }
  return
 }
 if(r&&!marks()){
  intro.textContent='Select a word to replace it, or review the message.';
  const line=make('div','','fallback');line.append(make('span',W.textOf(r),'draftText'),button('Add punctuation',()=>goMode('long')));box.append(line);return
 }
 if(r)intro.textContent=marks()+' to change. Other words stay locked. Add letters if needed.';
 else if(state.mode==='long')intro.textContent=pref.personal&&pref.scanCost?'Suggestions appear when they may save enough effort.':'Type freely or choose a word. Review before showing.';
 else intro.textContent=state.trial?'Example loaded. Choose a draft or type your own initials.':W.advise(pref.stats,state.cue.length,choices,pref.cost).reason;
 if(state.mode==='long'&&$('repairText').disabled&&state.long.trim())intro.textContent='Guided repair works on 1–32 words. You can edit and review longer messages here.';
 if(state.demoRepair&&r&&marks()===2&&r.hints[1]==='s'&&r.focused===1)
  intro.textContent='Example · You mean “schedule”. Add c to the s above and check both changes.';
 if(!choices.length){
  const line=make('div','','fallback');
  line.append(make('span',r?'No compatible replacement. Spell a word or edit the full message.':state.mode==='long'?'Keep typing to use your own spelling.':'No matching phrase. Use full text to spell it.'));
  if(r||state.mode==='short')line.append(button('Full text',()=>goMode('long')));
  if(state.mode==='short'&&state.cue.length>32)intro.textContent='Initials support 32 words per draft. Full text is unlimited.';
  box.append(line);return
 }
 choices.forEach((v,j)=>{
  let b=button(v.text,()=>useChoice(v),'choice');
  if(r){
   const line=make('span','','proposed'),changed=[];
   let end=0,i=0;
   for(const match of v.text.matchAll(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{M}\p{N}]+)*/gu)){
    line.append(v.text.slice(end,match.index));
    if(W.active(r,i)){line.append(make('mark',match[0]));changed.push('word '+(i+1)+' to '+match[0])}
    else line.append(match[0]);
    end=match.index+match[0].length;i++;
   }
   line.append(v.text.slice(end));b.replaceChildren(line);
   b.setAttribute('aria-label','Replace '+changed.join(', ')+'. '+v.text);
  }
  const label=make('small',v.remembered?'Saved phrase':state.mode==='long'?'Complete':r?'Replace':'Draft '+(j+1));
  label.append(icon('arrow'));b.prepend(label);box.append(b)
 });
}
function render(){
 appearance();
 const r=state.repair,isShort=state.mode==='short';
 $('trial').hidden=!state.trial;$('trial').textContent='Example';
 $('assistLabel').textContent=pref.personal?' · Adaptive':' · Standard';
 $('topic').textContent=state.topic||'Add conversation context';
 $('contextBtn').title=state.topic||'Add the previous turn';
 $('undoBtn').disabled=!undo.length;
 pressed($('short'),isShort);pressed($('long'),!isShort);
 $('entry').hidden=!!r;$('repair').hidden=!r;$('repairTools').hidden=!marks();
 $('cueLabel').textContent=isShort?'One letter per word':'Your message';
 input.className=isShort?'short':'';input.placeholder=isShort?'Enter initials':'Write in your own words';
 if(r){
  const chips=$('chips');chips.replaceChildren();
  r.words.forEach((word,i)=>{
   const on=W.active(r,i);
   const b=button(word,()=>toggleMark(i),'');pressed(b,on);
   if(on&&i===r.focused)b.setAttribute('aria-current','true');
   b.setAttribute('aria-label',word+(on?', marked for replacement':', locked · change word'));
   if(!on)b.prepend(icon('lock'));
   chips.append(b);
  });
  if(marks()){
   hint.value=r.hints[r.focused];$('markLabel').textContent='Word '+(r.focused+1)+' instead of “'+r.words[r.focused]+'”';
   $('fill').disabled=!hint.value
  }
 }else{
  const v=current();if(input.value!==v)input.value=v;
  input.style.height='auto';input.style.height=input.scrollHeight+3+'px';
 }
 $('count').textContent=session.confirmed?'· '+session.confirmed:'';
 updateChoices();keys();pressed($('scanToggle'),scan);
}
function toggleMark(i){
 save();const r=state.repair;W.mark(r,i);
 if(W.active(r,i))session.marks++;
 if(marks()>1&&pref.personal){
  const plan=window.Clarify.recommend(r,W.repairs(r,{...params(),limit:12}));
  if(plan)r.focused=plan.index;
 }
 render();$('chips').children[i]?.focus({preventScroll:true})
}
$('cycle').onclick=()=>{
 const r=state.repair,slots=Object.keys(r.hints).map(Number);
 r.focused=slots[(slots.indexOf(r.focused)+1)%slots.length];render();focusWrite();
};
function updateInput(val){
 if(state.mode==='short'){state.cue=useful(val);if(input.value!==state.cue)input.value=state.cue}
 else state.long=val;
 state.trial=false;state.demoRepair=false;if(state.mode==='short')state.origin=null;
}
input.addEventListener('beforeinput',e=>{if(state.trial&&e.inputType?.startsWith('insert'))input.select()});
input.addEventListener('selectionchange',()=>{if(!dialog.open&&state.mode==='long'&&document.activeElement===input)updateChoices()});
input.oninput=()=>{save();updateInput(input.value);render()};
input.onclick=()=>{if(state.trial)input.select();else if(state.mode==='long')updateChoices()};
input.onkeyup=e=>{if(state.mode==='long'&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key))updateChoices()};
hint.oninput=()=>{if(!marks())return;save();state.repair.hints[state.repair.focused]=hint.value;render()};
$('fill').onclick=()=>{
 const r=state.repair;if(!marks())return;save();
 if(!W.literal(r,r.focused,hint.value)){undo.pop();return say('Use one word here. Use full text for a sentence.')}
 render();focusWrite()
};
$('short').onclick=()=>goMode('short');$('long').onclick=$('literal').onclick=()=>goMode('long');
$('repairText').onclick=()=>{
 if(state.mode!=='long'||state.repair||$('repairText').disabled)return;
 save();const r=state.repair=W.start(state.long);
 state.mode='short';state.trial=false;state.cue=r.words.map(w=>W.units(w)[0].toLowerCase()).join('');
 render();$('chips').firstElementChild?.focus({preventScroll:true});
};
$('reset').onclick=()=>{save();clear(state.mode);render();focusWrite()};
$('undoBtn').onclick=()=>{if(undo.length)state=undo.pop();render();focusWrite()};
function insert(ch){
 if(state.repair&&!marks())goMode('long');
 let t=state.repair?hint:input;
 if(state.trial)t.select();
 let l=t.selectionStart,h=t.selectionEnd;
 if(ch==='Backspace'&&l===h)l-=W.units(t.value.slice(0,l)).at(-1)?.length||0;
 t.setRangeText(ch==='Backspace'?'':ch,l,h,'end');t.oninput();
 if(!scan)t.focus({preventScroll:true});
 if(shift&&ch!=='Backspace'){shift=false;keys()}
}
function keys(){
 const board=$('keyboard'),canType=state.repair||state.mode==='long';
 const sets=symbols?['1234567890','@#%&+-*()','.,?!:/_']:['qwertyuiop','asdfghjkl','zxcvbnm'];
 const keySig=JSON.stringify([symbols,shift,!!canType,!!state.repair]);
 if(board.dataset.state===keySig)return;
 board.dataset.state=keySig;board.replaceChildren();
 const lines=sets.map((s,i)=>{
  const line=make('div','','keys');board.append(line);
  for(const c of s)line.append(button(shift?c.toUpperCase():c,()=>insert(shift?c.toUpperCase():c),''));
  return line
 });
 const sh=button('Shift',()=>{shift=!shift;keys()},'fn');pressed(sh,shift);lines[2].prepend(sh);
 const back=button('',()=>insert('Backspace'),'fn');back.setAttribute('aria-label','Backspace');back.append(icon('back'));lines[2].append(back);
 const last=make('div','','keys');board.append(last);
 last.append(button(symbols?'ABC':'123',()=>{symbols=!symbols;keys()},'fn'));
 if(canType){
  last.append(button("'",()=>insert("'"),''),button('Space',()=>insert(' '),'wide'),button('.',()=>insert('.'),''),button('?',()=>insert('?'),''))
 }else last.append(button('Type full words',()=>goMode('long'),'wide'));
 last.append(button(canType?'Review':'Choose',()=>{if(canType&&!$('review').disabled)$('review').click();else $('suggestions').querySelector('button')?.focus()},'next'));
}
function open(title,...nodes){
 cancelHover();$('dialogSay').textContent='';$('title').textContent=title;content.replaceChildren(...nodes);
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;restartScan()
}
function done(){dialog.close();restartScan()}
$('close').onclick=done;dialog.onclose=()=>{restartScan()};
function para(s,cls=''){return make('p',s,cls)}
function check(label,ticked,onchange){
 const line=make('label'),el=make('input');el.type='checkbox';el.checked=ticked;
 el.onchange=()=>onchange(el.checked);line.append(el,label);return line
}
function showReview(){
 if($('review').disabled||$('review').hidden)return;
 const text=current();let add=false;
 open('Review your words',para(text,'phrase'),para('The message will appear here on this screen. Nothing is sent or spoken.','dim'),
 check('Save this exact phrase on this device',false,v=>add=v),
 button('Show this message',()=>{
   if(add){pref.bank=W.remember(pref.bank,text);persist()}
   session.confirmed++;
   if(state.origin&&pref.personal){pref.stats=W.learn(pref.stats,state.origin.length<=3?'short':state.origin.length<=6?'medium':'long',state.origin.text===text);session.feedback++;persist();state.origin=null}
   open('Your message',para(text,'phrase'),para(add&&storage?'Saved on this device.':add?'Saved for this tab only.':'No copy saved to your phrases.','dim'),button('Write another',()=>{done();clear();undo=[];render();focusWrite()},'primary wide'))
 },'primary wide'),button('Keep editing',done,'link wide'))
}
$('review').onclick=showReview;
function dialogKeyboard(t){
 t.autocomplete='off';t.spellcheck=false;t.autocapitalize='off';
 const panel=make('div','','insideKeys'),board=make('div','','keyboard');
 function type(s){
  let a=t.selectionStart,b=t.selectionEnd;
  if(!s&&a===b)a-=W.units(t.value.slice(0,a)).at(-1)?.length||0;
  if(t.maxLength>=0&&t.value.length-b+a+s.length>t.maxLength)return;
  t.setRangeText(s,a,b,'end');if(!scan)t.focus({preventScroll:true});
 }
 function build(upper=false,nums=false){
  board.replaceChildren();
  for(const row of nums?['1234567890','@#%&+-*()','.,?!:/_']:['qwertyuiop','asdfghjkl','zxcvbnm']){
   const line=make('div','','keys');
   for(const k of (upper?row.toUpperCase():row))line.append(button(k,()=>type(k),''));
   board.append(line);
  }
  const last=make('div','','keys');
  const cap=button('Shift',()=>build(!upper,nums),'fn');pressed(cap,upper);
  const back=button('',()=>type(''),'fn');back.append(icon('back'));back.setAttribute('aria-label','Backspace');
  last.append(cap,button(nums?'ABC':'123',()=>build(false,!nums),'fn'),button("'",()=>type("'"),''),button('Space',()=>type(' '),'wide'),button('.',()=>type('.'),''),back);
  board.append(last);
 }
 const toggle=button('Keyboard',()=>{board.hidden=!board.hidden;pressed(toggle,!board.hidden);restartScan()},'link');
 board.hidden=!scan;pressed(toggle,scan);build();panel.append(toggle,board);return panel;
}
$('contextBtn').onclick=()=>{
 let t=make('textarea');t.rows=3;t.value=state.topic;t.maxLength=700;t.setAttribute('aria-label','Previous conversation turn');t.placeholder='What did the other person say?';
 open('Conversation context',para('This turn is used for local predictions in adaptive mode. Clear removes it from the editor.'),t,dialogKeyboard(t),
 button('Use context',()=>{save();state.topic=t.value;done();render()},'primary wide'),button('Remove context',()=>{save();state.topic='';done();render()},'link wide'));t.focus()
};
function example(){
 open('Try a conversation',para('Load a sample. Undo brings back your current message.'),
 ...[['ily','', 'I love you'],['cyhm','','Can you help me'],['ilc','Would you like coffee or tea?','I like coffee'],['tysm','','Thank you so much']].map(([cue,topic,msg])=>button(cue.toUpperCase()+'  ·  '+msg,()=>{
  save();clear();state.cue=cue;state.topic=topic;state.trial=true;done();render();focusWrite()
 },'soft wide')))
}
$('example').onclick=example;
// Public development example. The missing word and target are never supplied to the model.
$('repairDemo').onclick=()=>{
 save();clear();state.demoRepair=true;
 state.topic="I'd love that! When are you free?";
 const r=state.repair=W.start("My she is pretty full but maybe sometime the summer?");
 state.cue=r.words.map(w=>w[0].toLowerCase()).join('');
 W.mark(r,1);W.mark(r,8);
 const plan=window.Clarify.recommend(r,W.repairs(r,{...params(),limit:12}));
 r.focused=pref.personal&&plan?plan.index:1;render();focusWrite()
};
function library(){
 const t=make('textarea');t.rows=2;t.placeholder='A phrase or a name, exactly as you write it';t.setAttribute('aria-label','New saved phrase');
 const nodes=[para('Only phrases you save are remembered. The newest matching phrase is preferred. Anyone using this browser profile can see them.','dim'),t,dialogKeyboard(t),
 button('Save phrase',()=>{if(!t.value.trim()){t.focus();return}pref.bank=W.remember(pref.bank,t.value);persist();library();render()},'primary wide')];
 if(!storage)nodes.push(para('Browser storage is unavailable. This list lasts for the current tab.','warning'));
 if(!pref.bank.length)nodes.push(para('Your phrase list is empty.'));
 [...pref.bank].reverse().forEach((v,i)=>{
  const row=make('div','','item');
  row.append(button(v,()=>{save();clear('long');state.long=v;done();render();focusWrite()},'soft'),
    button('Prefer',()=>{pref.bank=W.remember(pref.bank,v);persist();library();render()},'link'),
    button('Forget',()=>{pref.bank=pref.bank.filter(x=>x!==v);persist();library();render()},'link warning'));
  row.children[1].disabled=i===0;nodes.push(row)
 });
 if(pref.bank.length)nodes.push(button('Forget all phrases',()=>open('Forget all phrases?',para('This removes all saved phrases from this browser.'),button('Remove all',()=>{pref.bank=[];persist();library();render()},'primary'),button('Cancel',library)),'link warning'));
 open('My phrases',...nodes)
}
$('phrases').onclick=library;
function compare(){
 const frag=document.createDocumentFragment();
 for(const [name,opt] of [['Standard · no context or memory',params(false)],[state.trial||state.demoRepair?'Adaptive · example without saved phrases':'Adaptive · context and saved phrases',params(true)]]){
  frag.append(make('h3',name));const list=make('ol');const items=infer(opt);
  if(items.length)items.forEach(v=>list.append(make('li',v.text)));else list.append(make('li','No compatible suggestion.'));frag.append(list)
 }
 open('Compare suggestions',frag,para('Both lists run locally. Standard uses the count model. Adaptive adds effort ranking, personal vocabulary outside examples and a learned word menu. This comparison changes several settings at once.','dim'),
 button(pref.personal?'Use standard':'Use adaptive',()=>{pref.personal=!pref.personal;persist();done();render()},'primary wide'))
}
$('compare').onclick=compare;
function selectSetting(label,field,options){
 let l=make('label',label),s=make('select');
 options.forEach(([v,desc])=>{let o=make('option',desc);o.value=v;o.selected=pref[field]===v;s.append(o)});
 s.onchange=()=>{pref[field]=Number(s.value);persist();render();restartScan()};l.append(s);return l
}
function toggleSetting(label,field){return check(label,pref[field],v=>{pref[field]=v;persist();render()})}
$('settings').onclick=()=>{
 open('Access and memory',toggleSetting('Large targets','large'),toggleSetting('High contrast','contrast'),
 toggleSetting('Adaptive suggestions','personal'),toggleSetting('Keep selection feedback across visits','learn'),
 para('Feedback saves only counts of draft choices and corrections. Phrases are saved separately.','dim'),
 selectSetting('Draft review effort','cost',[[.5,'Low'],[1,'Standard'],[3,'High']]),
 selectSetting('Full text suggestions','scanCost',[[0,'Frequent'],[.05,'Often'],[.1,'Balanced'],[.25,'Fewer'],[.5,'Occasional'],[1,'Rare']]),
 para('In adaptive mode, choose Fewer if reading options takes effort. The keyboard can wait for another letter.','dim'),
 selectSetting('Pointer dwell','dwell',[[0,'Off'],[900,'0.9 s'],[1500,'1.5 s'],[2200,'2.2 s']]),
 selectSetting('Switch interval','interval',[[850,'0.85 s'],[1250,'1.25 s'],[2000,'2 s'],[3200,'3.2 s']]),
 para('Space or Enter chooses a control or keyboard row, then a key. Esc stops scanning. Dwell cannot confirm or delete phrases.','dim'),
 button(scan?'Stop switch scan':'Start switch scan',()=>{done();toggleScan()},'soft wide'),
 button('Clear feedback counts',()=>{pref.stats={};persist();render();say('Feedback cleared');done()},'link wide'),
 button('Done',done,'primary wide'))
};
$('statsBtn').onclick=()=>{
 open('This session',para(session.confirmed+' messages confirmed · '+session.chosen+' draft selections · '+session.marks+' words marked · '+session.complete+' word completions.'),
 para('Last local suggestion calculation took '+lastMs.toFixed(1)+' ms. This excludes display and reading time.','dim'),
 make('h3','How suggestions learn'),para('A confirmed draft that needed edits lowers the recommendation for similar length cues. A draft accepted unchanged raises it. The newest saved wording gets priority.'),
 para(pref.bank.length+' saved phrases · '+(pref.learn?'Feedback retained on this device.':'Feedback limited to this tab.'),'dim'),
 button('View access settings',()=>$('settings').click(),'soft wide'))
};
$('help').onclick=()=>open('Write on your terms',para('Type one initial per word. For “I love you”, try ILY. Select a draft. Tap any wrong words and the others stay locked. Add a letter to the highlighted word or spell it yourself. With several marks, adaptive mode suggests where a letter could narrow the choices. Next marked word changes the target.'),
 para('Type or paste a draft under Full text, then choose Repair words for up to 32 words. Review shows your exact text. Only “Show this message” opens the final display. This app has no send or speech function.'),
 para('Tab moves between controls. Alt + 1, 2 or 3 chooses a suggestion. Alt + Z undoes an edit. Alt + S toggles switch scanning. Esc stops scanning.'),
 para('This experimental English keyboard uses a locally trained statistical language model. Suggestions can be wrong.','dim'),button('Try an example',example,'primary wide'));
function restartScan(row=null){
 clearInterval(scanTimer);scanTarget?.classList.remove('scan');scanTarget=null;
 scanRow=row;
 if(!scan)return;
 let idx=-1,cycles=0;
 const tick=()=>{
   const root=dialog.open?dialog:document.body;
   if(scanRow&&(!scanRow.isConnected||!scanRow.getClientRects().length||cycles>=2)){restartScan();return}
   const list=Array.from((scanRow||root).querySelectorAll(scanRow?'button:enabled':'button:enabled,input[type=checkbox],select,.keys'))
      .filter(b=>b.getClientRects().length>0&&(scanRow||b.matches('.keys')||!b.closest('.keys')));
   if(!list.length)return;
   scanTarget?.classList.remove('scan');
   idx=(idx+1)%list.length;scanTarget=list[idx];scanTarget.classList.add('scan');
   if(idx===list.length-1)cycles++;
   scanTarget.scrollIntoView({block:'nearest'});
   let name=scanTarget.getAttribute('aria-label')||scanTarget.textContent;
   if(scanTarget.matches('.keys'))name='Row '+Array.from(scanTarget.children,b=>b.getAttribute('aria-label')||b.textContent).join(' ');
   if(scanTarget.tagName==='SELECT')name=scanTarget.parentElement.firstChild.textContent+' '+scanTarget.selectedOptions[0].textContent;
   if(scanTarget.type==='checkbox')name=scanTarget.parentElement.textContent+(scanTarget.checked?', checked':', unchecked');
   say(name);
 };
 tick();scanTimer=setInterval(tick,pref.interval);
}
function toggleScan(){scan=!scan;restartScan();pressed($('scanToggle'),scan);$('scanToggle').textContent=scan?'Stop scan':'Switch scan'}
$('scanToggle').onclick=toggleScan;
document.addEventListener('keydown',e=>{
 if(e.altKey&&e.key.toLowerCase()==='s'){e.preventDefault();toggleScan();return}
 if(scan&&e.key==='Escape'){e.preventDefault();toggleScan();return}
 if(scan&&(e.key===' '||e.key==='Enter')){
  e.preventDefault();if(e.repeat||!scanTarget?.isConnected)return;
  const t=scanTarget;
  if(t.matches('.keys')){restartScan(t);return}
  if(t.tagName==='SELECT'){t.selectedIndex=(t.selectedIndex+1)%t.length;t.onchange()}else t.click();
  if(scan&&(scanRow||!scanTarget?.isConnected||!t.getClientRects().length))restartScan();return
 }
 if(dialog.open)return;
 if(e.altKey&&['1','2','3'].includes(e.key)){e.preventDefault();$('suggestions').children[+e.key-1]?.click();return}
 if(e.altKey&&e.key.toLowerCase()==='z'){e.preventDefault();$('undoBtn').click();return}
 if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&e.target===document.body&&e.key.length===1&&!scan){e.preventDefault();insert(e.key)}
});
function cancelHover(){clearTimeout(dwellTimer);hovered?.classList.remove('dwelling');hovered=null}
document.addEventListener('pointerover',e=>{
 if(!pref.dwell||scan||e.pointerType==='touch'||dialog.open)return;
 const b=e.target.closest('button:enabled');
 if(!b||b===hovered||['reset','undoBtn','fill'].includes(b.id))return;
 cancelHover();hovered=b;b.style.setProperty('--wait',pref.dwell+'ms');b.classList.add('dwelling');
 dwellTimer=setTimeout(()=>{if(hovered===b&&b.isConnected&&!dialog.open&&!scan){cancelHover();b.click()}},pref.dwell)
});
document.addEventListener('pointerout',e=>{if(hovered&&!hovered.contains(e.relatedTarget))cancelHover()});
document.addEventListener('pointerdown',cancelHover);
window.addEventListener('blur',()=>{cancelHover();if(scan)toggleScan()});
render();
})();
