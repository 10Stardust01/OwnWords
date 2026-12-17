'use strict';
const fs=require('fs'),crypto=require('crypto'),assert=require('assert/strict');
const F=require('./format-eval.cjs'),N=require('../inference/neural-reader.cjs');
const ledger=require('../../adaption/ledger.json'),manifest=require('../training/paired-format-manifest.json');
const original=require('../release/artifact-audit.json');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const arms={incumbent:{run:original.source_run,training:null}};
for(const item of ledger.reconciliations.find(x=>x.matched_format).matched_format.arms){
 assert.equal(item.file_sha256,manifest.files['train-'+item.arm+'.jsonl'].sha256);
 arms[item.arm]={run:item.run_id,training:item.file_sha256};
}
function suite(dir){
 if(dir.endsWith('.json')){
  const data=fs.readFileSync(dir);
  assert.equal(sha(data),'92c82a657e398924a957ca5cea353cf06c5ad958abc0f7c054b63ee48b7e11a1');
  const external=JSON.parse(data),jobs=F.plan(external);
  return {jobs,external,plan:sha(JSON.stringify(jobs))};
 }
 const cases=F.fixtures(dir),dev=require('./paired.cjs').fresh(3000);
 const repairs=dev.filter(c=>c.r.task==='repair'),retention=dev.filter(c=>c.r.task!=='repair');
 const jobs=[...F.plan(repairs),...retention.map(({id,r})=>{
  const prompt=N.prompt(r);return {key:id,hash:sha(prompt),prompt};
 }),...F.plan(cases)];
 assert.equal(new Set(jobs.map(j=>j.key)).size,646);
 return {jobs,cases,repairs,retention,plan:sha(JSON.stringify(jobs))};
}
async function collect(dir,out,arm,file,alias,port){
 assert(arm==='original'||arm==='base'||Object.hasOwn(arms,arm));assert(!fs.existsSync(out));const {jobs,plan}=suite(dir);
 const hash=crypto.createHash('sha256');for await(const b of fs.createReadStream(file))hash.update(b);
 const artifact=hash.digest('hex');if(arm==='incumbent')assert.equal(artifact,original.files['OwnWords-2B-Q4_K_M.gguf'].sha256);
 if(alias==='ownwords-local'&&Number(port)===18783){
  const response=await fetch('http://127.0.0.1:18784/api/status',{redirect:'error',signal:AbortSignal.timeout(3000)});
  assert(response.ok);assert.equal((await response.json()).artifact,artifact,'launcher artifact differs from selected model');
 }
 const header={version:1,plan,protocol:F.protocol,artifact,arm,alias,...(arm==='base'?base:arm==='original'?arms.incumbent:arms[arm])};
 const tmp=out+'.partial';
 fs.writeFileSync(tmp,JSON.stringify(header)+'\n',{flag:'wx'});
 await F.collect(jobs,arm,artifact,Number(port),alias,(item,n)=>{
  fs.appendFileSync(tmp,JSON.stringify(item)+'\n');
  if(n%50===0||n===jobs.length)console.log(arm,n,jobs.length);
 });
 fs.copyFileSync(tmp,out,fs.constants.COPYFILE_EXCL);
}
const base={run:'Qwen/Qwen3.5-2B@15852e8c16360a2fea060d615a32b45270f8a8fc',training:null};
if(require.main===module){
 const [dir,out,arm,file,alias='ownwords-local',port='18783']=process.argv.slice(2);
 if(arm==='plan'){
  const {jobs,plan}=suite(dir);
  fs.writeFileSync(out,JSON.stringify({version:1,jobs,plan,protocol:F.protocol,arms,base:original.reference}),{flag:'wx'});
 }else collect(dir,out,arm,file,alias,port).catch(e=>{console.error(e.message);process.exitCode=1});
}
module.exports={suite,arms,collect,base};
