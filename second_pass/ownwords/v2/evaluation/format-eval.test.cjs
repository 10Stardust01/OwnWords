'use strict';
const F=require('./format-eval.cjs'),K=require('./boundary-rank.cjs'),B=require('../core/bridge.cjs');
const manifest=require('../training/paired-format-manifest.json'),assert=require('node:assert/strict');
const cases=process.argv[2]?F.fixtures(process.argv[2]):K.fixtures().filter(c=>c.group==='fresh-05');
const jobs=F.plan(cases);
assert.equal(jobs.length,2*cases.length);
for(const job of jobs)assert.deepEqual(Object.keys(job),['key','prompt','hash']);
const logs=['reply','word','mixed'].map((arm,i)=>({
 protocol:F.protocol,artifact:String(i+1).repeat(64),training:manifest.files['train-'+arm+'.jsonl'].sha256,arm,alias:'mock-'+arm,
 rows:jobs.map(({key,hash},j)=>{
  const c=cases[Math.floor(j/2)],w=B.tokens(c.gold)[K.target(c.r).i];
  return {key,hash,raw:key.endsWith('/word')?w:c.gold,reason:'stop',ms:220};
 })
}));
const scores=F.score(cases,logs);
assert.equal(Object.keys(scores.summary).length,6);
for(const v of Object.values(scores.summary))assert.equal(v.eligibleExact,cases.length);
for(const mutate of [a=>a.rows.pop(),a=>a.rows.reverse(),a=>a.rows[0].hash='x',a=>a.training='bad',a=>a.artifact=logs[1].artifact,a=>a.protocol.seed=0]){
 const bad=structuredClone(logs);mutate(bad[0]);assert.throws(()=>F.score(cases,bad));
}
const r=K.fixtures().find(c=>c.id==='fresh-05/marked').r;
assert.equal(K.verified(r,' wi',' with','limit'),null);
assert.equal(K.verified(r,' wi',' without the','limit'),'Send the email without the attachment.');
assert.equal(K.verified(r,' wi',' without','limit'),null);
assert.equal(K.verified(r,' wi',' with the','limit'),null);
assert.equal(K.verified(r,' wi',' Without the','eos'),null);
assert.equal(K.verified(r,' wi'," without'","limit"),null);
assert.equal(F.parse(r,'word','without extra','stop'),null);
assert.equal(F.parse(r,'word','without','length'),null);
assert.equal(F.parse(r,'reply','Send my email without the attachment.','stop'),null);
assert.equal(F.parse(r,'reply','Send the email with the attachment.','stop'),null);
console.log('Mock only. Verified six output cells, pairing, identities, eligibility and boundaries on',cases.length,'cases.');
async function transport(){
 const received=[];
 const server=require('node:http').createServer(async(req,res)=>{
  let body='';for await(const part of req)body+=part;
  received.push(JSON.parse(body));
  res.end(JSON.stringify({model:'test',choices:[{message:{role:'assistant',content:'without'},finish_reason:'stop'}]}));
 });
 await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
 try{
  const log=await F.collect(jobs.slice(0,2),'word','a'.repeat(64),server.address().port,'test');
  assert.equal(log.rows.length,2);assert.equal(received.length,4);
  for(const [j,body] of received.slice(2).entries()){
   assert.deepEqual(body.messages,[{role:'user',content:jobs[j].prompt}]);
   assert.equal(body.cache_prompt,false);assert.equal(body.temperature,0);
  }
 }finally{server.close();}
}
transport().catch(e=>{console.error(e);process.exitCode=1});
