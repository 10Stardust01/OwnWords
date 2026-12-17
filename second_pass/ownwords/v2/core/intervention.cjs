'use strict';
// Input-only, empirically guarded one-proposal routing. The table contains positive
// lower scores only, from historical development data, not calibrated probabilities.
const guards=require('./routing-guards.json');
function key(r){
 if(r.task==='complete'){
  if(r.slots.length)return null;
  const words=r.text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{M}\p{N}]+)*/gu)||[];
  const tail=words.at(-1)||'';
  const n=r.text.endsWith(tail)?Array.from(tail).length:0;
  return n?'complete:'+Math.min(3,n):null;
 }
 if(r.task==='initial')return 'initial:'+(r.slots.length<=6?'short':'long');
 if(r.task==='repair'){
  const open=r.slots.filter(s=>s.lock===null);
  if(open.length!==1||open[0].rejected.length!==1)return null;
  const n=Array.from(open[0].prefix).length;
  if(n!==1&&n!==2)return null;
  return (n===1?'marked:':'prefix:')+(r.slots.length<=6?'short':'long');
 }
 return null;
}
function route(r,{inspectionPrice=.25,waitWeight=1,available=['count','adapted']}={}){
 // Abstain outside the measured scope, including personalization and multi-proposal menus.
 const abstain={kind:'literal',score:0};
 if(!r||!Array.isArray(r.slots)||!Array.isArray(r.memory)||r.memory.length||r.limit!==1||r.deadlineMs!==(r.task==='complete'?350:1500))return abstain;
 const bin=key(r), row=guards.find(x=>x[0]===inspectionPrice&&x[1]===waitWeight);
 if(!bin||!row||!Object.hasOwn(row[2],bin))return abstain;
 let best=abstain;
 for(const a of ['count','adapted']){
  const s=row[2][bin][a];
  if(available.includes(a)&&Number.isFinite(s)&&s>best.score)best={kind:a,score:s,bin};
 }
 return best;
}
module.exports=Object.freeze({route,key});
