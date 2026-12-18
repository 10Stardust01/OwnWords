'use strict';
// Matched, local-only diagnostic; no training calls, no external data transmission.
const fs=require('node:fs');
const crypto=require('node:crypto');
const path=require('node:path');
const B=require('../core/bridge.cjs');
const {prompt,createNeuralReader}=require('../inference/neural-reader.cjs');
const DATA=path.join(__dirname,'../../data');
const FRESH=path.join(__dirname,'fresh.json');
const TRAIN_HASH='d0bd8116408da76f33b96b4ecb45089922bb967fb118f9ac903a9abc5adb177f';
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').map(JSON.parse);
const word=/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{M}\p{N}]+)*/gu;
function req(id,task,context,text,slots,deadlineMs){
 return {requestId:id,revision:0,profileEpoch:0,modelEpoch:0,model:'base',task,context,text,slots,memory:[],limit:1,deadlineMs,candidates:[]};
}
function slots(prefixes,locks,rejected){
 return prefixes.map((prefix,i)=>({id:String(i),lock:locks[i]??null,prefix,rejected:rejected[i]==null?[]:[rejected[i]]}));
}
// Lowercased hints are part of the original research prompts. Never
// rewrite them in recorded replays or change the editor's case contract.
function caseConflict(r,gold){
 if(r.task!=='repair'||!B.validRequest(r)||B.legalCandidate(r,gold))return false;
 const words=B.tokens(gold);
 // Only for classifying an archived label. No adjusted cue is sent to a reader.
 const slots=r.slots.map((s,i)=>{
  if(s.lock!==null||!words[i])return s;
  const prefix=words[i].slice(0,s.prefix.length);
  return prefix.toLowerCase()===s.prefix.toLowerCase()?{...s,prefix}:s;
 });
 return B.legalCandidate({...r,slots},gold);
}
function fresh(deadlineMs,{casePreserving=false}={}){
 const out=[];
 for(const c of JSON.parse(fs.readFileSync(FRESH)).cases){
  const words=Array.from(c.target.matchAll(word)), w=words[c.slot];
  if(!w||B.norm(w[0])===B.norm(c.wrong))throw Error('bad fixture '+c.id);
  const init=words.map(x=>B.norm(x[0]).slice(0,1));
  const locks=words.map((x,i)=>i===c.slot?null:x[0]), reject=words.map((_,i)=>i===c.slot?c.wrong:null);
  const draft=c.target.slice(0,w.index)+c.wrong+c.target.slice(w.index+w[0].length);
  const hinted=init.map((x,i)=>i===c.slot?B.norm(w[0]).slice(0,2):x);
  // Explicit opt-in for synthetic contract tests. Only the marked slot
  // receives a case-preserving cue when constructing the new fixture.
  const repairInit=init.slice();
  if(casePreserving){
   repairInit[c.slot]=w[0].slice(0,1);
   hinted[c.slot]=w[0].slice(0,2);
  }
  const add=(task,r,gold)=>out.push({id:r.requestId,group:c.id,tag:c.tag,task,r,gold});
  add('initial',req(c.id+'/initial','initial',c.context,'',slots(init,[],[]),deadlineMs),c.target);
  add('marked',req(c.id+'/marked','repair',c.context,draft,slots(repairInit,locks,reject),deadlineMs),c.target);
  add('prefix',req(c.id+'/prefix','repair',c.context,draft,slots(hinted,locks,reject),deadlineMs),c.target);
  add('complete',req(c.id+'/complete','complete',c.context,c.target.slice(0,w.index)+w[0].slice(0,Math.min(2,w[0].length-1)),[],deadlineMs),w[0]);
 }
 for(const x of out)if(!B.validRequest(x.r)||(!B.legalCandidate(x.r,x.gold)&&(casePreserving||!caseConflict(x.r,x.gold))))throw Error('invalid fresh target '+x.id);
 return out;
}
function historical(deadlineMs){
 const manifest=JSON.parse(fs.readFileSync(path.join(DATA,'build.json')));
 for(const n of ['test.inputs.jsonl','test.gold.jsonl'])
  if(hash(path.join(DATA,n))!==manifest.sha256[n])throw Error('historical hash mismatch '+n);
 const input=read(path.join(DATA,'test.inputs.jsonl')),gold=new Map(read(path.join(DATA,'test.gold.jsonl')).map(x=>[x.id,x.completion]));
 if(input.length!==gold.size||new Set(input.map(x=>x.id)).size!==input.length)throw Error('nonunique or unmatched historical data');
 const out=[],excluded=[],caseConflicts=[];
 for(const x of input){
  const g=gold.get(x.id);
  const r=req(x.id,x.task==='initial'?'initial':'repair',x.context,x.draft||'',slots(x.prefixes,x.locks,x.rejected),deadlineMs);
  if(typeof g!=='string'||!B.validRequest(r)||prompt(r)!==x.prompt){excluded.push(x.id);continue;}
  if(!B.legalCandidate(r,g)){
   if(caseConflict(r,g))caseConflicts.push(x.id);
   excluded.push(x.id);continue;
  }
  out.push({id:x.id,group:x.group,tag:'historical',task:x.task,r,gold:g});
 }
 return {cases:out,excluded,caseConflicts};
}
function auditTrain(cases,p){
 if(hash(p)!==TRAIN_HASH)throw Error('expected frozen training SHA-256');
 const train=read(p), prompts=new Set(train.map(r=>r.prompt));
 const collisions=cases.filter(c=>prompts.has(prompt(c.r))).map(c=>c.id);
 if(collisions.length)throw Error('exact train prompt overlap: '+collisions.join(','));
 return {rows:train.length,sha256:TRAIN_HASH,exactPromptCollisions:0};
}
function metrics(rows){
 if(!rows.length)return null;
 const n=rows.length,counts={};
 for(const r of rows)counts[r.status]=(counts[r.status]||0)+1;
 const lat=rows.map(r=>r.elapsedMs).sort((a,b)=>a-b);
 return {n,exact:rows.filter(r=>r.exact).length/n,legalProposal:rows.filter(r=>r.status==='ok').length/n,
  rawInvalid:rows.filter(r=>r.rawInvalid).length/n,statuses:counts,
  meanMs:lat.reduce((a,b)=>a+b,0)/n,p95Ms:lat[Math.ceil(n*.95)-1]};
}
function summary(rows){
 const result={};
 for(const t of ['all','initial','marked','prefix','complete']){
  const s=rows.filter(x=>t==='all'||x.task===t);
  if(!s.length)continue;
  const base=metrics(s.map(x=>x.base)),adapted=metrics(s.map(x=>x.adapted));
  result[t]={base,adapted,exactDelta:adapted.exact-base.exact,
   pairedWins:s.filter(x=>x.adapted.exact&&!x.base.exact).length,
   pairedLosses:s.filter(x=>x.base.exact&&!x.adapted.exact).length};
 }
 return result;
}
async function run(cases,config,fetchImpl=globalThis.fetch){
 const rows=[];
 for(const [i,c] of cases.entries()){
  const result={id:c.id,group:c.group,task:c.task,tag:c.tag};
  // Alternate first arm to reduce systematic order bias. Same prompt and one
  // greedy candidate, no sampling, no personal memory in either arm.
  for(const arm of i%2===0?['base','adapted']:['adapted','base']){
   const binding=config[arm];let rawInvalid=false;
   const reader=createNeuralReader({endpoint:binding.endpoint,bindings:{[arm]:{alias:binding.alias,artifact:binding.artifact}},
    fetchImpl:async(url,opt)=>{
     const resp=await fetchImpl(url,opt);
     if(!resp.ok)return resp;
     return {ok:true,json:async()=>{
      const data=await resp.json();
      rawInvalid=Array.isArray(data.choices)&&data.choices.some(x=>x?.finish_reason==='stop'&&!B.legalCandidate(c.r,x?.message?.content));
      return data;
     }};
    }});
   const r={...c.r,model:arm},p=await reader.propose(r);
   if(!B.verifyResponse(r,p,binding.artifact))throw Error('invalid reader envelope');
   result[arm]={status:p.status,elapsedMs:p.elapsedMs,exact:p.proposals[0]?.text===c.gold,rawInvalid};
  }
  rows.push(result);
 }
 return rows;
}
async function main(){
 const [configPath,trainPath,outputPath,suite='fresh']=process.argv.slice(2);
 if(!configPath||!trainPath||!outputPath||!['fresh','historical'].includes(suite))throw Error('Usage: node paired.cjs config.json frozen-train.jsonl output.json [fresh|historical]');
 if(fs.existsSync(outputPath))throw Error('output exists; use a new path');
 const config=JSON.parse(fs.readFileSync(configPath));
 if(!Number.isSafeInteger(config.deadlineMs)||config.deadlineMs<1)throw Error('deadlineMs required');
 for(const arm of ['base','adapted']){
  if(!config[arm]?.artifactFile)throw Error('local artifact file required for '+arm);
  const h=crypto.createHash('sha256');
  for await(const chunk of fs.createReadStream(config[arm].artifactFile))h.update(chunk);
  if(h.digest('hex')!==config[arm].artifact)throw Error('artifact hash mismatch '+arm);
 }
 if(config.base.artifact===config.adapted.artifact)throw Error('base and adapted artifacts identical');
 const selected=suite==='fresh'?{cases:fresh(config.deadlineMs),excluded:[]}:historical(config.deadlineMs);
 const audit=auditTrain(selected.cases,trainPath);
 const rows=await run(selected.cases,config);
 const report={suite,sourceHash:suite==='fresh'?hash(FRESH):hash(path.join(DATA,'test.inputs.jsonl')),
  audit,deadlineMs:config.deadlineMs,artifacts:{base:config.base.artifact,adapted:config.adapted.artifact},
  aliases:{base:config.base.alias,adapted:config.adapted.alias},excluded:selected.excluded,
  independentGroups:new Set(rows.map(x=>x.group)).size,
  decoding:'single greedy candidate, temperature 0, seed 11, max_tokens 96; server settings must match',
  limitation:'Exact reference agreement and legal candidate rates, not communication effort or clinical validation; alias-to-file binding depends on server configuration. Fresh is synthetic, historical was exposed in development.',
  summary:summary(rows),rows};
 fs.writeFileSync(outputPath,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify(report.summary,null,2));
}
module.exports={fresh,historical,auditTrain,metrics,summary,run};
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
