'use strict';
const B=require('./bridge.cjs');
const calibration=require('./quality.cjs');
function feature(r,text){
 if(!B.legalCandidate(r,text))return null;
 const i=r.slots.findIndex(s=>s.lock===null);
 if(r.task==='repair'&&r.slots.filter(s=>s.lock===null).length!==1)return null;
 if(!['repair','complete'].includes(r.task))return null;
 const p=i<0?B.completionBounds(r.text).prefix:r.slots[i].prefix;
 const w=i<0?text:B.tokens(text)[i];
 if(!p||!w.startsWith(p))return null;
 const saving=Array.from(w).length-Array.from(p).length-1;
 return {saving,key:i<0?'complete':Array.from(p).length===1?'marked':'prefix'};
}
// Visible payload only. A late answer must still justify a selection and inspection.
// Latency already paid while typing is sunk. Discount only remaining useful lifetime.
function choose(r,local,neural,{age=0,price=.25,scanMs=0,quality=calibration,horizon=0}={}){
 if(local&&!B.legalCandidate(r,local))local=null;
 if(!neural||local===neural||r.memory.length||!Number.isFinite(age)||age<0||age>3000)return local;
 const n=feature(r,neural),l=local&&feature(r,local);
 if(!n||n.saving<1)return local;
 const [pl,pn]=quality[n.key];
 // A surviving option usually reappears on the next refresh. Discount work
 // beyond the next action. Waiting already spent is not charged twice.
 const cost=scanMs?1.5:1;
 const utility=(p,f)=>p*(1+horizon*Math.min(3,f.saving-1))-(1-p)*.25-price*cost;
 const gain=utility(pn,n);
 // Legacy repair allows normalized case. Give exact-prefix answers precedence.
 if(local&&(!l||l.saving<1))return gain>0?neural:local;
 return gain>Math.max(0,local?utility(pl,l):0)?neural:local;
}
function windowMs(scanMs=0){return scanMs?Math.min(1100,Math.max(300,Math.round(scanMs*.7))):120}
module.exports={feature,choose,windowMs};
