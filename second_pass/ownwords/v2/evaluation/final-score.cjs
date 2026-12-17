'use strict';
// Read development logs only. No model access. Keep prompts, targets and responses private.
const fs=require('fs'),crypto=require('crypto'),assert=require('assert/strict');
const {compare,readLog}=require('./compare-four.cjs'),K=require('./four-way.cjs');
const B=require('../core/bridge.cjs'),A=require('../core/arbitrate.cjs');
const D='.local/ow2/',sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const out=process.argv[2],includeBase=process.argv.includes('--base');
const arms=[...Object.keys(K.arms),...(includeBase?['base']:[]),...(process.argv.includes('--original')?['original']:[])];
const reports={};
for(const label of ['screened','dev']){
 const s=K.suite(D+(label==='screened'?'screened.json':'format1'));
 const logs=arms.map(arm=>{
  const dir=D+'final/'+arm+'/';
  const file=arm==='incumbent'?D+'incumbent-'+label+'.jsonl':dir+label+'.jsonl';
  const log=readLog(file);assert.equal(log.arm,arm);assert.equal(log.alias,'ownwords-local');
  log.digest=sha(file);
  if(arm==='incumbent')assert.equal(log.digest,label==='dev'?'7a924e63f7aa006c6fc34598e46d8771a5d50e4c8047f9c80ac13ffbcd995657':'add52df818a0fa7a9b34198f90ec98f8134fface60937da1386056b40aade273');
  else{
   log.conversion=JSON.parse(fs.readFileSync(dir+'receipt.json'));
   assert.equal(log.artifact,log.conversion.artifact);
   assert.equal(log.conversion.arm,arm);
   assert.equal(log.conversion.adapter,arm==='base'?null:require('../release/'+arm+'-2b.json').adapterSHA256);
  }
  return log;
 });
 const report=reports[label]=compare(s,logs);
 for(const log of logs){
  const m=report.models[log.arm];
  assert.equal(m.artifact,reports.screened.models[log.arm].artifact);
  m.logSHA256=log.digest;m.conversion=log.conversion;
  if(s.retention){
   const inspect=(item,c)=>{
    const t=item.reason==='stop'?item.raw.replace(/[\r\n]+$/u,''):'';
    if(!B.legalCandidate(c.r,t))return item.reason==='stop'?'invalid':item.reason;
    if(t!==c.gold)return 'different';
    if(c.task==='complete'&&!(A.feature(c.r,t)?.saving>=1))return 'ineligible';
    return item.ms<=(c.task==='complete'?350:1500)?'timely':'late';
   };
   m.incumbentSuccessReview=s.retention.flatMap(c=>{
    const i=s.jobs.findIndex(x=>x.key===c.id),before=inspect(logs[0].rows[i],c);
    return ['timely','late','ineligible'].includes(before)?[{id:c.id,before,after:inspect(log.rows[i],c),ms:log.rows[i].ms}]:[];
   });
   assert.equal(m.incumbentSuccessReview.length,7);
  }
 }
}
fs.writeFileSync(out,JSON.stringify(reports,null,2)+'\n',{flag:'wx'});
