'use strict';
const B=require('../core/bridge.cjs'),A=require('../core/arbitrate.cjs'),{candidates}=require('../ui/local-policy.cjs');
// Build the writer trajectory only for scoring. No reference is passed to a reader.
const cache=new WeakMap();
function effort(c,text,ms,period=500,scan=0,local=true){
 const i=c.r.slots.findIndex(x=>x.lock===null),y=B.tokens(c.gold)[i],p=c.r.slots[i].prefix;
 if(!cache.has(c))cache.set(c,[]);
 const states=cache.get(c);
 let cost=1;
 for(let j=0;j<(y.startsWith(p)?y.length-p.length:1);j++){
  if(!states[j]){
   const q=structuredClone(c.r);q.slots[i].prefix+=y.slice(p.length,p.length+j);
   states[j]={q,l:candidates(q)[0]};
  }
  const {q,l:prediction}=states[j],l=local?prediction:null,age=j*period+A.windowMs(scan);
  const inTime=age<=3000&&ms<=age||!l&&!scan&&ms>age&&ms<(j+1)*period&&ms<3000;
  const chosen=inTime&&text&&A.feature(q,text)?.saving>=1?text:l;
  if(chosen){cost+=.25;if(chosen===c.gold)return cost+1;}
  if(!y.startsWith(p))return cost+p.length+y.length;
  cost++;
 }
 return cost;
}
function measure(c,text,ms){
 const legal=!!text&&B.legalCandidate(c.r,text),eligible=legal&&ms<=3000&&A.feature(c.r,text)?.saving>=1;
 return {id:c.id,group:c.group,ms,legal:+legal,exact:+(legal&&text===c.gold),eligibleExact:+(eligible&&text===c.gold),
  direct:effort(c,text,ms),scan:effort(c,text,ms,2500,1250)};
}
function summary(rows){
 const a=rows.map(x=>x.ms).sort((x,y)=>x-y),n=a.length;
 return {n,medianMs:(a[Math.floor((n-1)/2)]+a[Math.floor(n/2)])/2,p95Ms:a[Math.ceil(.95*n)-1],
  ...Object.fromEntries(['legal','exact','eligibleExact','direct','scan'].map(k=>[k,rows.reduce((s,x)=>s+x[k],0)]))};
}
function paired(ref,alt){
 const groups=new Map();let lost=0,gained=0,seed=106;
 if(ref.length!==alt.length)throw Error('unpaired lengths');
 ref.forEach((x,i)=>{
  const y=alt[i];if(x.id!==y.id||x.group!==y.group)throw Error('unpaired cases');
  lost+=+(x.eligibleExact>y.eligibleExact);gained+=+(x.eligibleExact<y.eligibleExact);
  const g=groups.get(x.group)||[0,0,0,0,0];
  [1,y.eligibleExact-x.eligibleExact,y.ms-x.ms,x.direct,y.direct].forEach((v,j)=>g[j]+=v);groups.set(x.group,g);
 });
 const gs=[...groups.values()],draws=[[],[],[]];
 for(let t=0;t<3000;t++){
  const sums=[0,0,0,0,0];
  for(let i=0;i<gs.length;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const g=gs[Math.floor(seed*gs.length/4294967296)];
   for(let j=0;j<5;j++)sums[j]+=g[j];
  }
  const [n,h,d,a,b]=sums;
  [100*h/n,d/n,100*(1-b/a)].forEach((v,i)=>draws[i].push(+v.toFixed(3)));
 }
 const [eligibleDeltaPP,meanLatencyDeltaMs,directSavingsPct]=draws.map(d=>{d.sort((a,b)=>a-b);return [d[74],d[2924]]});
 return {groups:gs.length,lost,gained,eligibleDeltaPP,meanLatencyDeltaMs,directSavingsPct};
}
module.exports={summary,measure,paired,effort};
