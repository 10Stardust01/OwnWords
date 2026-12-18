'use strict';
const assert=require('node:assert/strict'),K=require('./four-way.cjs'),F=require('./format-eval.cjs'),B=require('../core/bridge.cjs');
const {compare}=require('./compare-four.cjs');
const samples=require('./paired.cjs').fresh(3000,{casePreserving:true}),repairs=samples.filter(x=>x.r.task==='repair');
const retention=samples.filter(x=>x.r.task!=='repair');
const s=process.argv[2]?K.suite(process.argv[2]):{plan:'mock',repairs,cases:[],retention,jobs:[...F.plan(repairs),...retention.map(c=>({key:c.id,hash:'test'}))]};
if(!process.argv[2])s.cases=repairs;
const refs=new Map();
for(const c of [...s.cases,...s.repairs]){
 refs.set(c.id+'/reply',c.gold);refs.set(c.id+'/word',B.tokens(c.gold)[c.r.slots.findIndex(x=>x.lock===null)]);
}
for(const c of retention)refs.set(c.id,c.gold);
const logs=Object.entries(K.arms).map(([arm,a],i)=>({...a,arm,protocol:F.protocol,version:1,artifact:String(i+1).repeat(64),plan:s.plan,
 rows:s.jobs.map(({key,hash})=>({key,hash,raw:refs.get(key),reason:'stop',ms:250}))}));
logs[0].artifact=require('../release/original-2b.json').ggufSHA256;
const report=compare(s,logs);
const base={...logs[0],...K.base,arm:'base',artifact:'b'.repeat(64)};
assert.throws(()=>compare(s,[...logs.slice(0,3),base]));
const five=compare(s,[...logs,base]);
assert.equal(five.comparisons.synthetic['incumbent/reply vs base/reply'].lost,0);
assert(!Object.hasOwn(five.comparisons.validation,'incumbent/reply vs base/reply'));
assert.throws(()=>compare(s,[...logs,{...base,training:'bad'}]));
assert.equal(report.models.mixed.retention.completion.exact,24);
assert.equal(report.models.incumbent.retention.initial.exact,24);
assert.equal(report.models.reply.reply.validation.exact,s.cases.length);
assert(!Object.hasOwn(report.comparisons.validation,'reply/reply vs incumbent/reply'));
assert.equal(report.comparisons.validation['mixed/word vs word/word'].lost,0);
assert.equal(report.comparisons.synthetic['reply/reply vs incumbent/reply'].lost,0);
const ext=compare({...s,external:repairs,retention:null},logs);
assert.equal(ext.comparisons.taskmaster1['reply/reply vs incumbent/reply'].lost,0);
assert.throws(()=>compare(s,[{...logs[0],runtime:'adapter'},...logs.slice(1)]));
assert.throws(()=>compare(s,logs.slice(0,3)));
assert.deepEqual(compare(s,logs.slice(0,1),true).missing.sort(),['mixed','reply','word']);
for(const mutate of [x=>x.rows.pop(),x=>x.rows.reverse(),x=>x.training='x',x=>x.run='y',x=>x.artifact=logs[1].artifact]){
 const bad=structuredClone(logs);mutate(bad[0]);assert.throws(()=>compare(s,bad));
}
console.log('Four-way scoring, retention, invalid run bindings and missing-arm checks passed on mock outputs only.');
