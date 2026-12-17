'use strict';
// Pure decision primitives. No gold, storage, model calls, or communication authority.
const finite = (n,label) => { if(typeof n!=='number'||!Number.isFinite(n)||n<0) throw new RangeError(label); return n; };
function distribution(scenarios) {
  if(!Array.isArray(scenarios)||!scenarios.length) throw new TypeError('scenarios');
  const ids=new Set(); let sum=0;
  for(const s of scenarios){
    if(typeof s.id!=='string'||!s.id||ids.has(s.id)) throw new TypeError('scenario id');
    ids.add(s.id); sum+=finite(s.mass,'mass'); finite(s.fallback,'fallback');
  }
  if(Math.abs(sum-1)>1e-8) throw new RangeError('scenario masses must sum to one, including unseen mass');
  return scenarios;
}
// Candidate costs include selection and recovery, but not the common menu inspection charge.
// An absent scenario cost gives no modeled benefit. Always retain literal fallback.
function exactSlate(scenarios,candidates,{limit=3,inspectionPrice=0}={}) {
  distribution(scenarios); finite(inspectionPrice,'inspection price');
  if(!Number.isInteger(limit)||limit<0||limit>3||!Array.isArray(candidates)||candidates.length>12) throw new RangeError('slate bounds');
  const ids=new Set();
  for(const c of candidates){
    if(typeof c.id!=='string'||!c.id||ids.has(c.id)||!(c.costs instanceof Map)) throw new TypeError('candidate');
    ids.add(c.id); finite(c.exposure,'exposure');
    for(const [id,cost] of c.costs){if(!scenarios.some(s=>s.id===id))throw new RangeError('unknown scenario');finite(cost,'recovery cost');}
  }
  const fallback=scenarios.reduce((v,s)=>v+s.mass*s.fallback,0);
  const ordered=candidates.slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  let best={ids:[],expectedCost:fallback,expectedSaving:0,examined:0};
  let examined=0;
  function visit(slate,start) {
    examined++;
    const cost=scenarios.reduce((v,s)=>v+s.mass*Math.min(s.fallback,...slate.map(c=>c.costs.get(s.id)??s.fallback)),0)
      +inspectionPrice*slate.reduce((v,c)=>v+c.exposure,0);
    // Traverse sorted combinations; on equal utility prefer less inspection and stable IDs.
    if(cost<best.expectedCost-1e-10||(Math.abs(cost-best.expectedCost)<=1e-10&&slate.length<best.ids.length))
      best={ids:slate.map(c=>c.id),expectedCost:cost,expectedSaving:fallback-cost};
    if(slate.length===limit)return;
    for(let i=start;i<ordered.length;i++)visit([...slate,ordered[i]],i+1);
  }
  visit([],0); return {...best,examined};
}
// Each question provides a predictive distribution over possible replies to that question,
// including an explicit unknown/fallback branch. Costs are conditional expected continuation costs.
// This is one-step value of information, not an oracle with access to the actual next letter.
function chooseIntervention(immediateCost,questions,{minGain=0}={}) {
  finite(immediateCost,'immediate cost'); finite(minGain,'minimum gain');
  let best={kind:'offer-or-type',expectedCost:immediateCost,gain:0};
  const ids=new Set();
  for(const q of questions){
    if(typeof q.id!=='string'||!q.id||ids.has(q.id))throw new TypeError('question id');
    ids.add(q.id); finite(q.askCost,'question cost');finite(q.focusCost,'focus cost');
    if(!Array.isArray(q.branches)||!q.branches.length)throw new TypeError('branches');
    let mass=0,cost=q.askCost+q.focusCost;
    for(const b of q.branches){mass+=finite(b.mass,'branch mass');cost+=b.mass*finite(b.expectedCost,'branch cost');}
    if(Math.abs(mass-1)>1e-8)throw new RangeError('branch masses must sum to one');
    const gain=immediateCost-cost;
    if(gain>minGain+1e-10&&cost<best.expectedCost-1e-10)best={kind:'ask',id:q.id,expectedCost:cost,gain};
  }
  return best;
}
module.exports=Object.freeze({exactSlate,chooseIntervention});
