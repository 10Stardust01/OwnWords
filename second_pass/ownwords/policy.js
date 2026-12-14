/* Pure writer-state and local learning functions. All storage is owned by the UI. */
(function(g,make){
 if(typeof module==='object' && module.exports) module.exports=make(require('./model/engine.js'));
 else g.Writer=make(g.OwnWords);
})(globalThis,function(model){
 'use strict';
 const norm=s=>s.normalize('NFC').toLowerCase().replaceAll('’',"'");
 const units=s=>Array.from(s);
 const lexical=/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{M}\p{N}]+)*/gu;
 function start(text){
   const records=Array.from(text.matchAll(lexical));
   return {template:text,words:records.map(m=>m[0]),rejected:records.map(()=>[]),hints:{},focused:-1};
 }
 const active=(r,i)=>Object.hasOwn(r.hints,i);
 function textOf(r,ws=r.words){
   let j=0;return r.template.replace(lexical,()=>ws[j++]);
 }
 function mark(r,i){
   if(active(r,i)){
     delete r.hints[i];r.focused=Number(Object.keys(r.hints).at(-1)??-1);
   }else{
     r.hints[i]=units(r.words[i])[0];r.focused=i;
   }
 }
 function args(r){
   const locks={},rejected={};
   const cue=r.words.map((w,i)=>{
     if(!active(r,i)){locks[i]=w;return units(w)[0]}
     rejected[i]=[...r.rejected[i],w];
     return r.hints[i];
   });
   return {cue,locks,rejected};
 }
 function legal(r,ws){
   if(ws.length!==r.words.length)return false;
   const {cue,locks,rejected}=args(r);
   return ws.every((w,i)=>locks[i]!=null?w===locks[i]:
    !!w && norm(w).startsWith(norm(cue[i]))&&!rejected[i].some(x=>norm(x)===norm(w)));
 }
 function accept(r,ws){
   if(!legal(r,ws))throw Error('Conflicting suggestion');
   r.rejected=r.words.map((w,i)=>active(r,i)?[...r.rejected[i],w]:r.rejected[i]);
   r.words=ws.slice();r.hints={};r.focused=-1;
 }
 function literal(r,i,value){
   if(!value||model.tokenize(value).join('')!==value||model.tokenize(value).length!==1)return false;
   if(value!==r.words[i])r.rejected[i].push(r.words[i]);
   r.words[i]=value;delete r.hints[i];r.focused=Number(Object.keys(r.hints).at(-1)??-1);return true;
 }
 // Guard every returned repair independently of how the model was trained.
 function repairs(r,options){
   if(!Object.keys(r.hints).length||Object.values(r.hints).some(x=>!x))return [];
   return model.suggest({...options,...args(r)}).filter(v=>legal(r,v.words))
      .map(v=>({...v,text:textOf(r,v.words)}));
 }
 function remember(bank,text){
   return [...bank.filter(w=>w!==text),text].slice(-100);
 }
 // Beta pseudo-counts on deliberate keep/reject events. Decay toward the prior.
 // User choices are observational. No p estimates are treated as semantic guarantees.
 function learn(stats,profile,ok){
   const [y,n]=stats[profile]||[0,0];
   return {...stats,[profile]:[y*.88+Number(ok),n*.88+1]};
 }
 function advise(stats,len,choices,scan=1){
   if(!len||!choices.length)return {kind:'type',reason:'No match. Type the exact words.'};
   if(choices[0].remembered)return {kind:'recall',reason:'Saved wording available. Check it before using.'};
   const bin=len<=3?'short':len<=6?'medium':'long';
   const [kept,tries]=stats[bin]||[0,0];
   const prior=len<=3?.53:len<=6?.28:.1;
   const p=(kept+3*prior)/(tries+3);
   // A soft prompt only. Assumes three selections per fully typed word, one per initial.
   const expectedBenefit=p*Math.max(0,2*len-1)-scan;
   return {kind:expectedBenefit>0?'offer':'literal',bin,expectedBenefit,
     reason:expectedBenefit>0?'Choose a draft, then tap any word to change it.':'Try full text if none of these fit.'};
 }
 return {start,mark,textOf,legal,accept,literal,repairs,args,active,remember,learn,advise,norm,units};
});
