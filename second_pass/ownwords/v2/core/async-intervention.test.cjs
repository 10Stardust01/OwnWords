'use strict';
const assert=require('node:assert/strict');
const {createController}=require('./controller.cjs');
const {createAsyncIntervention}=require('./async-intervention.cjs');
const B=require('./bridge.cjs');
const fixture=require('../../../../handover/fixtures/bridge.json').request;
const artifact='b'.repeat(64);
let id=0;
function setup(fn){
 const C=createController({artifact,idFactory:()=>String(++id)});
 C.edit(fixture.text,{task:'repair',slots:fixture.slots});
 const A=createAsyncIntervention({controller:C,readers:{count:{artifact,propose:fn}}});
 return {C,A};
}
const ok=r=>({...Object.fromEntries(B.ticketKeys.map(k=>[k,r[k]])),artifactSha256:artifact,status:'ok',
 proposals:[{candidateId:'p1',text:'I want chai.',logScore:null}],preference:null,elapsedMs:1});
(async()=>{
 let {C,A}=setup(async r=>ok(r));
 const one=await A.suggest();assert.equal(one.status,'ok');assert.equal(C.snapshot().text,fixture.text);
 assert.equal(C.snapshot().offers.length,1);
 assert.equal((await A.suggest()).status,'busy');
 assert(C.accept('p1',one.requestId,one.revision));assert.equal(C.snapshot().text,'I want chai.');
 let release;
 ({C,A}=setup(r=>new Promise(resolve=>{release=()=>resolve(ok(r));})));
 const pending=A.suggest();await Promise.resolve();
 assert.equal((await A.suggest()).status,'busy');C.edit('New literal text');release();
 assert.equal((await pending).status,'stale');assert.equal(C.snapshot().text,'New literal text');assert.equal(C.snapshot().offers.length,0);
 ({C,A}=setup(async r=>({...ok(r),artifactSha256:'a'.repeat(64)})));
 assert.equal((await A.suggest()).status,'error');assert.equal(C.snapshot().offers.length,0);
 ({C,A}=setup(async r=>({...ok(r),proposals:[{candidateId:'x',text:'You want chai.',logScore:null}]})));
 assert.equal((await A.suggest()).status,'error');
 ({C,A}=setup(async()=>{throw Error('reader down');}));
 assert.equal((await A.suggest()).status,'error');assert.equal(A.busy(),false);
 ({C,A}=setup(async r=>ok(r)));C.profile(['Private phrase']);
 assert.equal((await A.suggest()).status,'literal');
 console.log('Async orchestration: explicit acceptance, busy guard, stale edit, wrong identity, invalid lock, failure, and unsupported memory passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
