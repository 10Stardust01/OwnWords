'use strict';
const fs=require('fs'),assert=require('assert/strict'),B=require('../core/bridge.cjs'),K=require('./boundary-rank.cjs'),M=require('./repair-metrics.cjs');
const log=JSON.parse(fs.readFileSync(process.argv[2]||__dirname+'/arc-strict.json'));
assert(['strict','multi'].includes(log.mode));assert.equal(log.gguf,require('./windows-vulkan.json').gguf);
const counts=new Map();
for(const line of fs.readFileSync(__dirname+'/../../data/train.jsonl','utf8').trimEnd().split('\n')){
 for(const token of B.tokens(JSON.parse(line).completion).map(B.norm))counts.set(token,(counts.get(token)||0)+1);
}
const cases=log.mode==='strict'?K.fixtures():require('./format-eval.cjs').fixtures(process.argv[3],'train').filter(c=>Object.hasOwn(log.tokenLengths,c.id));
if(log.mode==='multi')assert.equal(new Set(cases.map(c=>c.group)).size,28);
const arms=['full','rank','strict'],result={};
assert.equal(log.rows.length,cases.length*3);
const annotated=cases.map(c=>{
 const {i,p}=K.target(c.r),w=B.tokens(c.gold)[i],n=log.tokenLengths[c.id];
 assert(Number.isInteger(n)&&n>=1);
 const labels=[log.mode==='multi'?'trainDiagnostic':c.id.endsWith('/case')?'draftCase':'original'];
 if(labels[0]!=='draftCase'){
  if(log.mode==='multi')assert(n>1);
  labels.push(n>1?'multi':'single',(counts.get(B.norm(w))||0)<=5?'rare':'common',
   w.startsWith(p)?'compatible':'incompatible',c.task);
  if(w!==w.toLowerCase())labels.push('capitalized');
 }
 const rows={};
 for(const arm of arms){
  const row=log.rows.find(x=>x.id===c.id&&x.arm===arm);assert(row&&Number.isFinite(row.ms)&&row.ms>=0);
  const text=K.decode(c.r,row);
  rows[arm]={...M.measure(c,text,row.ms),retry:+!!row.retry,fragment:+!!(text&&w.startsWith(B.tokens(text)[i])&&text!==c.gold)};
 }
 return {labels,rows};
});
for(const label of new Set(annotated.flatMap(x=>x.labels))){
 const items=annotated.filter(x=>x.labels.includes(label));
 const cells=Object.fromEntries(arms.map(k=>[k,items.map(x=>x.rows[k])]));
 const s=result[label]={};
 for(const arm of arms){
  const rows=cells[arm];
  s[arm]={...M.summary(rows),retry:rows.filter(x=>x.retry).length,properPrefixOfTarget:rows.filter(x=>x.fragment).length};
 }
 s.strictVsFull=M.paired(cells.full,cells.strict);
 s.strictVsRank=M.paired(cells.rank,cells.strict);
 s.rankVsFull=M.paired(cells.full,cells.rank);
}
console.log(JSON.stringify(result,null,2));
