'use strict';
const B=require('../core/bridge.cjs'),R=require('../inference/replacement.cjs'),A=require('../core/arbitrate.cjs'),{candidates}=require('../ui/local-policy.cjs');
const extended=process.argv.includes('--extension');
const cases=require('./paired.cjs').fresh(3000).filter(c=>['marked','prefix'].includes(c.task)).slice(extended?16:0,extended?48:16);
const vocabulary=new Set(require('fs').readFileSync(require('path').resolve(__dirname,'../../data/train.jsonl'),'utf8').trimEnd().split('\n').flatMap(s=>B.tokens(JSON.parse(s).completion).map(B.norm)));
const arms={};
const read=mode=>require(require('path').resolve(process.argv.find(s=>s.startsWith('--prefix='))?.slice(9)||require('path').join(__dirname,'arc-'))+mode+'.json');
for(const mode of extended?['extension']:['normal','boundary','spec','lookup']){
 const {rows}=read(mode);
 for(const r of rows)(arms[mode==='spec'?'spec':r.variant]??=[]).push(r);
}
arms.preVerify=read('verify').rows;
const median=xs=>{const a=xs.slice().sort((x,y)=>x-y);return (a[a.length/2-1]+a[a.length/2])/2};
function rank(row,c,contrast,lexical){
 const prior=arms.prePrior?.find(x=>x.id===c.id);
 // Only score observed single-token alternatives. Truncated tokens remain a risk.
 const base=new Map(prior?.top);
 const pool=row.top.filter(([token])=>!lexical||vocabulary.has(B.norm(token.replace(/^ /,'')))).map(([token,logp])=>({text:R.restore(c.r,token.replace(/^ /,'')),score:logp-(contrast ? .5*(base.get(token)??prior.top.at(-1)[1]):0)}));
 return pool.filter(x=>x.text).sort((a,b)=>b.score-a.score)[0]?.text;
}
function reconstruct(k,row,c){
 if(k==='preVerify')return R.boundary(c.r,row.raw,row.stop);
 if(['rank','contrast','lexical'].includes(k))return rank(row,c,k==='contrast',k==='lexical');
 if(!row.legal)return null;
 const raw=row.raw.replace(/[\r\n]+$/u,'');
 if(['full','uncached','spec','repeat'].includes(k))return raw;
 const p=c.r.slots.find(x=>x.lock===null).prefix;
 const w=k==='preSplit'?p+raw:k==='preStop'?raw.replace(/^ /,''):['pre','preGrammar'].includes(k)?raw.trimStart().split(/\s/)[0]:['preBoundary','preBare'].includes(k)?raw.match(/^ ?([A-Za-z]+)[ .,!?]$/)?.[1]:raw;
 return R.restore(c.r,w);
}
function effort(c,text,ms,period,scan,local=true){
 const i=c.r.slots.findIndex(x=>x.lock===null),y=B.tokens(c.gold)[i],p=c.r.slots[i].prefix;
 let cost=1;
 for(let j=0;j<(y.startsWith(p)?y.length-p.length:1);j++){
  const q=structuredClone(c.r);q.slots[i].prefix+=y.slice(p.length,p.length+j);
  const l=local?candidates(q)[0]:null,age=j*period+A.windowMs(scan);
  const inTime=age<=3000&&ms<=age||!l&&!scan&&ms>age&&ms<(j+1)*period&&ms<3000;
  const chosen=inTime&&text&&A.feature(q,text)?.saving>=1?text:l;
  if(chosen){cost+=.25;if(chosen===c.gold)return cost+1;}
  if(!y.startsWith(p))return cost+p.length+y.length;
  cost++;
 }
 return cost;
}
const result={},groups={};
for(const k of ['literal','local',...Object.keys(arms).filter(x=>!['preRank','prePrior'].includes(x)),'rank','lexical',...extended?[]:['contrast']]){
 const list=cases.map(c=>{
  const row=(arms[k]||arms.preRank).find(x=>x.id===c.id);
  const prior=k==='contrast'?arms.prePrior.find(x=>x.id===c.id):null;
  const empty=['literal','local'].includes(k),text=empty?null:reconstruct(k,row,c),ms=empty?0:row.ms+(prior?.ms||0);
  if(!empty&&!['rank','contrast','lexical'].includes(k)&&((text===c.gold)!==row.exact||!!text!==row.legal))throw Error(k+c.id);
  return {group:c.group,ms,legal:+!!text,exact:+(text===c.gold),eligibleExact:+(text===c.gold&&A.feature(c.r,text)?.saving>=1),cached:empty?0:row.cached+(prior?.cached||0),tokens:empty?0:row.processed+row.generated+(prior?prior.processed+prior.generated:0),
   direct:effort(c,text,ms,500,0,k!=='literal'),scan:effort(c,text,ms,2500,1250,k!=='literal')};
 });
 const sum=key=>list.reduce((s,r)=>s+r[key],0);
 for(const r of list){
  const g=groups[r.group]??={};g[k]=(g[k]||0)+r.direct;
 }
 result[k]={medianMs:median(list.map(x=>x.ms)),...Object.fromEntries(['legal','exact','eligibleExact','cached','tokens','direct','scan'].map(key=>[key,sum(key)]))};
}
console.table(result);
for(const k of ['rank','preVerify']){
 let seed=106;
 const g=Object.values(groups),sample=()=>g[Math.floor((seed=(Math.imul(seed,1664525)+1013904223)>>>0)*g.length/4294967296)];
 const draws=Array.from({length:3000},()=>{
  let sum=0,base=0;
  for(let j=0;j<g.length;j++){const row=sample();sum+=row[k];base+=row.full;}
  return +(100*(1-sum/base)).toFixed(2);
 }).sort((a,b)=>a-b);
 console.log(k,'direct savings % vs full, group resampling interval',draws[74],draws[2924]);
}
if(!extended)console.log('spec accepted/drafted',...['accepted','drafted'].map(k=>arms.spec.reduce((s,x)=>s+(x[k]||0),0)));
if(!extended)for(const cancel of [false,true]){
 const rows=read('cancel').rows.filter(x=>x.cancel===cancel);
 console.log({cancel,medianMs:median(rows.map(r=>r.ms)),exact:rows.filter(r=>r.exact).length});
}
