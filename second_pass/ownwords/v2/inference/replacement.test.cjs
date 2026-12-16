'use strict';
const assert=require('node:assert/strict');
const R=require('./replacement.cjs'),N=require('./neural-reader.cjs');
const {choose}=require('../core/arbitrate.cjs');
const C=require('../core/controller.cjs').createController({artifact:'a'.repeat(64)});
const slots=[{id:'0',lock:'Keep',prefix:'K',rejected:[]},{id:'1',lock:null,prefix:'T',rejected:['Tuesday','Tomorrow']}];
C.edit('Keep  Tuesday!',{task:'repair',slots});
const artifact='b'.repeat(64),r=C.beginBackground(artifact);
const full='Keep  Thursday!';
assert.equal(R.restore(r,'Thursday\r\n'),full);
assert.equal(R.boundary(r,' Thursday meeting','limit'),full);
assert.equal(R.boundary(r,' Thurs','limit'),null);
assert.equal(R.boundary(r,' Tuesday meeting','limit'),null);
assert.equal(R.boundary(r,' Thursday','word'),full);
assert.equal(R.boundary(r,' Thursday','error'),null);
assert.equal(R.supervised(r,'reply'),N.prompt(r));
assert(R.supervised(r,'word').endsWith('Replacement word:'));
for(const w of ['Tomorrow','Tuesday','thursday','Thursday!',full,'Thursday Friday',' Thursday','Thursday ','Thursday\nnow',null,{},'T\u0000'])assert.equal(R.restore(r,w),null);
assert.equal(choose(r,'Keep  the!',full),full);
assert.throws(()=>R.restore({...r,slots:[]},'Thursday'));
async function run(){
 for(const extra of [{},{reasoning_content:'why'},{function_call:{}},{tool_calls:[{}]}]){
  const reader=N.createNeuralReader({endpoint:'http://127.0.0.1:8888/v1/chat/completions',bindings:{adapted:{alias:'test',artifact}},replacementOnly:true,
   fetchImpl:async(_,args)=>{
    assert.equal(JSON.parse(args.body).messages[0].content,R.prompt(r));
    return {ok:true,json:async()=>({model:'test',choices:[{finish_reason:'stop',message:{role:'assistant',content:'Thursday',...extra}}]})};
   }});
  const res=await reader.propose(r);
  if(Object.keys(extra).length)assert.equal(res.status,'abstain');
  else{
   assert.equal(res.proposals[0].text,full);
   assert(C.stageBackground(r.requestId,res));
   const q=C.takePending(r.revision,false).request;
   assert(C.accept('neural-1',q.requestId,q.revision));
   assert.deepEqual(C.repairBans(full,1),slots[1].rejected);
   assert.equal(C.snapshot().display,null);
  }
 }
 console.log('Deterministic single-slot reconstruction, rejection history and transport checks passed.');
}
run().catch(e=>{console.error(e);process.exitCode=1});
