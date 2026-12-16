'use strict';
const A=require('../core/arbitrate.cjs');
// Fit only first-cue states outside the evaluated group fold. Never use future
// observed prefixes as training examples (they depend on the reference).
module.exports=cases=>{
 const bins=Array.from({length:5},()=>new Map());
 const key=({q,local,v},fine)=>{
  const i=q.slots.findIndex(s=>s.lock===null);
  const p=i<0?require('../core/bridge.cjs').completionBounds(q.text).prefix:q.slots[i].prefix;
  const disagreement=local&&v?(local===v?'agree':'disagree'):'solo';
  return [i<0?'completion':'repair',fine?Math.min(3,p.length):Math.min(2,p.length),fine?disagreement:''].join('/');
 };
 for(const c of cases)bins.forEach((map,f)=>{
  if(f===c.fold)return;
  const s=c.states[0];
  for(const fine of [true,false])for(const src of ['local','v']){
   if(!s[src])continue;
   const k=src+key(s,fine),row=map.get(k)||[0,0];
   row[0]+=+(c.word(s[src])===c.y);row[1]++;map.set(k,row);
  }
 });
 function predict(fold,s,src,fine){
  const [x,n]=bins[fold].get(src+key(s,false))||[0,0],p=(x+1)/(n+2);
  if(!fine)return p;
  const [y,m]=bins[fold].get(src+key(s,true))||[0,0];
  return (y+10*p)/(m+10);
 }
 const out={};
 for(const [name,period,scan,cost,select,lag] of [
  ['default',500,0,.25,1,1],['fastBackend',500,0,.25,1,.5],['slowBackend',500,0,.25,1,2],
  ['highInspection',500,0,1,1,1],['lowInspection',500,0,.05,1,1],['scan',2500,1250,.25,2,1]
 ]){
  const row=out[name]={};
  for(const arm of ['local','priority','coarse','conditional','selective','repairBudget']){
   let calls=0,hits=0,views=0,taps=0,flips=0;
   for(const c of cases){
    const launch=arm!=='local'&&(arm!=='repairBudget'||c.task!=='complete');
    calls+=+launch;taps+=+(c.task!=='complete');
    for(const [j,state] of c.states.entries()){
     const due=period*j+A.windowMs(scan),arrival=c.ms*lag;
     const available=arrival<=due&&due<=3000||!scan&&!state.local&&arrival>due&&arrival<period*(j+1)&&arrival<3000;
     const s={...state,v:launch&&available?state.v:null};
     let offer=s.v||s.local;
     if(offer&&['coarse','conditional','selective'].includes(arm)){
      const score=src=>{
       if(!s[src])return -Infinity;
       const p=predict(c.fold,s,src,arm!=='coarse');
       return p*(2-select)-.25*(1-p)-cost;
      };
      const n=score('v'),l=score('local');
      const chosen=arm==='selective'&&Math.max(n,l)<=0?null:n>l?s.v:s.local;
      flips+=+(offer!==chosen);offer=chosen;
     }
     if(offer){views++;if(c.word(offer)===c.y){hits++;taps+=select;break;}}
     if(!c.usable){taps+=c.p.length+c.y.length;break;}
     taps++;
    }
   }
   row[arm]=[+(taps+cost*views).toFixed(3),calls,hits,views,flips];
  }
 }
 return out;
};
