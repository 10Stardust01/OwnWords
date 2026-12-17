'use strict';
const fs=require('fs'),assert=require('assert/strict');
const {suite,arms}=require('./four-way.cjs'),F=require('./format-eval.cjs'),M=require('./repair-metrics.cjs');
const B=require('../core/bridge.cjs'),A=require('../core/arbitrate.cjs');
const primary={incumbent:'reply',reply:'reply',word:'word',mixed:'reply',base:'reply',original:'reply'};
function readLog(path){
 const [header,...rows]=fs.readFileSync(path,'utf8').trimEnd().split('\n').map(x=>JSON.parse(x));
 return {...header,rows};
}
function check(s,log){
 const {arm,rows}=log;
 assert((arm==='original'||arm==='base'||Object.hasOwn(arms,arm))&&B.digest(log.artifact)&&log.version===1&&log.plan===s.plan);
 if(arm==='incumbent'){
  const receipt=require('../release/original-2b.json');
  assert.equal(log.artifact,log.runtime?.startsWith('adapter:')?receipt.adapterSHA256:receipt.ggufSHA256,'wrong incumbent artifact');
 }
 const expected=arm==='base'?require('./four-way.cjs').base:arm==='original'?arms.incumbent:arms[arm];
 assert.equal(log.training,expected.training);assert.equal(log.run,expected.run);
 assert.deepEqual(log.protocol,F.protocol);assert.equal(rows.length,s.jobs.length);
 const index=new Map();
 rows.forEach((r,i)=>{
  assert.equal(r.key,s.jobs[i].key);assert.equal(r.hash,s.jobs[i].hash);
  assert(Number.isFinite(r.ms)&&r.ms>=0&&typeof r.raw==='string'&&['stop','length','timeout','invalid'].includes(r.reason));
  index.set(r.key,r);
 });
 return index;
}
function summarize(rows){
 const s=M.summary(rows);
 return {...s,eligible:rows.filter(x=>x.eligible).length,wrongEligible:rows.filter(x=>x.eligible&&!x.exact).length,
  timeouts:rows.filter(x=>x.reason==='timeout').length,truncated:rows.filter(x=>x.reason==='length').length,
  byCue:Object.fromEntries(['marked','prefix'].map(task=>[task,M.summary(rows.filter(x=>x.task===task))]))};
}
function repair(cases,index,mode,allowAlternate=false){
 return cases.map(c=>{
  const v=index.get(c.id+'/'+mode);
  let text=F.parse(c.r,mode,v.raw,v.reason);
  if(!text&&allowAlternate&&c.r.slots.length>1){
   const alt=F.parse(c.r,mode==='word'?'reply':'word',v.raw,v.reason);
   if(A.feature(c.r,alt)?.saving>=1)text=alt;
  }
  return {...M.measure(c,text,v.ms),eligible:v.ms<=3000&&A.feature(c.r,text)?.saving>=1,task:c.task,reason:v.reason,
   fast:M.effort(c,text,v.ms,250),slow:M.effort(c,text,v.ms,1000)};
 });
}
function retention(cases,index,task){
 const rows=cases.filter(c=>c.task===task).map(c=>{
  const v=index.get(c.id),t=v.reason==='stop'?v.raw.replace(/[\r\n]+$/u,''):'';
  const legal=B.legalCandidate(c.r,t);
  const echo=task==='initial'&&legal&&B.tokens(t).map(B.norm).join('')===c.r.slots.map(x=>B.norm(x.prefix)).join('');
  const usable=legal&&!echo&&(task==='initial'||A.feature(c.r,t)?.saving>=1);
  return {legal,echo,usable,exact:legal&&t===c.gold,ms:v.ms,onTime:usable&&t===c.gold&&v.ms<=(task==='complete'?350:1500)};
 });
 const a=rows.map(r=>r.ms).sort((x,y)=>x-y),n=a.length;
 return {n,medianMs:(a[Math.floor(n/2)]+a[Math.floor((n-1)/2)])/2,p95Ms:a[Math.ceil(n*.95)-1],
  ...Object.fromEntries(['legal','echo','usable','exact','onTime'].map(k=>[k,rows.filter(x=>x[k]).length]))};
}
function compare(s,logs,partial=false){
 assert(logs.some(x=>x.arm==='incumbent'),'incumbent required');
 assert.equal(new Set(logs.map(x=>x.arm)).size,logs.length,'duplicate arm');
 assert.equal(new Set(logs.map(x=>x.artifact)).size,logs.length,'duplicate artifact');
 assert.equal(new Set(logs.map(x=>x.runtime||'gguf')).size,1,'do not mix adapter and GGUF timings');
 const missing=Object.keys(arms).filter(k=>!logs.some(x=>x.arm===k));
 if(!partial)assert.equal(missing.length,0,'four distinct checkpoints required');
 const result={plan:s.plan,runtime:logs[0].runtime||'gguf',partial:missing.length!==0,missing,models:{},comparisons:{}};
 const cells={};
 const sets=s.external?{taskmaster1:s.external}:{validation:s.cases,synthetic:s.repairs};
 result.scope=s.external?'Exposed Taskmaster-1, 200 groups, normalized prompt and full answer screened':'Validation is incumbent-exposed. Do not use it to select against incumbent. Synthetic cases are development diagnostics.';
 for(const log of logs){
  const index=check(s,log),arm=log.arm;
  const model=result.models[arm]={run:log.run,artifact:log.artifact,primary:primary[arm],
   retention:s.retention?{initial:retention(s.retention,index,'initial'),completion:retention(s.retention,index,'complete')}:null};
  for(const mode of ['reply','word']){
   const name=arm+'/'+mode,rows=cells[name]={};
   model[mode]={};
   // Post-hoc diagnostic. The primary cells and comparisons always remain strict.
   model[mode].alternateDiagnostic={};
   for(const [label,items] of Object.entries(sets)){
    rows[label]=repair(items,index,mode);
    model[mode][label]=summarize(rows[label]);
    const alt=repair(items,index,mode,true),before=rows[label];
    const gained=alt.filter((v,i)=>v.eligible&&!before[i].eligible);
    model[mode].alternateDiagnostic[label]={extraEligible:gained.length,extraEligibleExact:gained.filter(v=>v.exact).length,
     direct:M.summary(alt).direct,scan:M.summary(alt).scan};
   }
  }
 }
 for(const [which,cases] of Object.entries(sets)){
  const out=result.comparisons[which]={};
  const pairs=[...Object.keys(cells).filter(k=>k!=='incumbent/reply').map(k=>['incumbent/reply',k]),
    ['reply/reply','word/word'],['word/word','mixed/word'],['reply/reply','mixed/reply']];
  if(which!=='validation'&&cells['base/reply'])for(const key of Object.keys(cells))
   if(!key.startsWith('base/'))pairs.push(['base/'+key.split('/')[1],key]);
  for(const [a,b] of pairs)if(cells[a]&&cells[b]&&!(which==='validation'&&a==='incumbent/reply'&&!b.startsWith('incumbent/')))
   out[b+' vs '+a]=M.paired(cells[a][which],cells[b][which]);
  const local=cases.map(c=>M.measure(c,null,0));
  out.baselines={literal:cases.reduce((n,c)=>n+M.effort(c,null,0,500,0,false),0),local:M.summary(local).direct};
  out.effort={};
  for(const [name,cell] of Object.entries(cells)){
   const rows=cell[which],total=k=>rows.reduce((s,x)=>s+x[k],0);
   out.effort[name]={at250:total('fast'),at500:total('direct'),at1000:total('slow'),scan:total('scan'),
    gainVsLocalPct:+(100*(1-total('direct')/out.baselines.local)).toFixed(3),
    gainIntervalPct:M.paired(local,rows).directSavingsPct};
  }
 }
 return result;
}
if(require.main===module){
 const [dir,out,...paths]=process.argv.slice(2);
 const partial=paths[0]==='--partial';if(partial)paths.shift();
 const summary=compare(suite(dir),paths.map(readLog),partial);
 fs.writeFileSync(out,JSON.stringify(summary,null,2)+'\n',{flag:'wx'});
}
module.exports={compare,readLog};
