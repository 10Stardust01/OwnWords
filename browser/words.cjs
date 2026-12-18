'use strict';
const B=require('../core/bridge.cjs'),W=require('../../model/weights.js');
const words=require('./lexicon.cjs'),frequency=new Map(W.vocab.map((w,i)=>[w,W.counts[i]])),byHead=new Map(),known=new Set(words);
for(const w of words){
 const h=w.slice(0,2);if(!byHead.has(h))byHead.set(h,[]);byHead.get(h).push(w);
}
function distance(a,b){
 let prev,cur=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){
  const row=[i];
  for(let j=1;j<=b.length;j++){
   row[j]=Math.min(row[j-1]+1,cur[j]+1,cur[j-1]+(a[i-1]!==b[j-1]));
   if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])row[j]=Math.min(row[j],prev[j-2]+1);
  }
  prev=cur;cur=row;
 }
 return cur[b.length];
}
known.add('i');known.add('a');
const common=w=>Math.log1p(frequency.get(w)||0);
function complete(prefix){
 const p=B.norm(prefix);
 if(!/^[a-z]{3,23}$/.test(p))return [];
 return (byHead.get(p.slice(0,2))||[]).filter(w=>w.startsWith(p)&&w.length>=p.length+2)
 .sort((a,b)=>common(b)-common(a)||a.length-b.length||Number(b.endsWith('s'))-Number(a.endsWith('s'))||a.localeCompare(b)).slice(0,3).map(w=>prefix+w.slice(prefix.length));
}
function repair(r,values){
 const slots=r.slots.map((x,i)=>x.lock===null?i:-1).filter(i=>i>=0);
 if(slots.length!==1)return values;
 const j=slots[0],typed=B.tokens(r.text)[j],original=B.norm(typed),cue=r.slots[j].prefix,p=B.norm(cue);
 if(!/^[a-z]{3,24}$/.test(original)||!p)return values;
 const familiar=known.has(original)||frequency.has(original);
 if(familiar&&values.length)return values;
 const ranked=[],max=original.length<5?1:2;
 const pool=p.length>=2?(byHead.get(p.slice(0,2))||[]):words;
 for(const w of pool){
  if(w===original||!w.startsWith(p)||Math.abs(w.length-original.length)>max)continue;
  const d=distance(original,w);if(d>max)continue;
  let k=0;while(w[k]===original[k])k++;
  const score=d*10-Number(w.endsWith('s'))*.5-k*1.8-Math.min(3,common(w)*.55);
  ranked.push({w,score});
 }
 ranked.sort((a,b)=>a.score-b.score||a.w.localeCompare(b.w));
 const rewrite=w=>{let i=0;return r.text.replace(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{M}\p{N}]+)*/gu,x=>i++===j?cue+w.slice(p.length):x)};
 const close=ranked.slice(0,8).map(x=>rewrite(x.w)).filter(t=>B.legalCandidate(r,t));
 if(close.length)return close.slice(0,2);
 return values.length?values:complete(cue).map(rewrite);
}
module.exports={complete,repair,distance,known};
