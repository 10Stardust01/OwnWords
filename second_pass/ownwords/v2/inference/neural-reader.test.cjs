'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const B=require('../core/bridge.cjs');
const {prompt,createNeuralReader}=require('./neural-reader.cjs');
const data=path.join(__dirname,'../../data');
const read=n=>fs.readFileSync(path.join(data,n),'utf8').trimEnd().split('\n').map(JSON.parse);
const train=read('train.jsonl'),lineage=read('train.lineage.jsonl');
const artifact='b'.repeat(64);
const fixture=require('../../../../handover/fixtures/bridge.json');
function requestFrom(row,m){
 const lines=row.prompt.split('\n');
 const context=lines.slice(1).filter(l=>l.startsWith('Writer: ')||l.startsWith('Partner: ')).map(l=>l.slice(l.indexOf(': ')+2));
 const r={...fixture.request,context,task:m.task==='initial'?'initial':'repair',text:m.draft||'',slots:[]};
 if(m.task==='initial'){
  const cues=lines.find(l=>l.startsWith('Initials: ')).slice(10).split(' ');
  r.slots=cues.map((prefix,i)=>({id:String(i),lock:null,prefix,rejected:[]}));
 }else{
  const ws=B.tokens(m.draft), gold=B.tokens(row.completion);
  r.slots=ws.map((w,i)=>({id:String(i),lock:m.wrong.includes(i)?null:w,
    prefix:gold[i].slice(0,m.task==='prefix'&&m.wrong.includes(i)?2:1).toLowerCase(),
    rejected:m.wrong.includes(i)?[w]:[]}));
 }
 return r;
}
// Verify every source prompt against the online formatter, not just a curated example.
let checked=0;
for(let i=0;i<train.length;i++){
 const r=requestFrom(train[i],lineage[i]);
 assert.equal(prompt(r),train[i].prompt,lineage[i].source);
 checked++;
}
assert.equal(checked,12460);
const base={...fixture.request,model:'base'};
const bindings={base:{alias:'ownwords-base',artifact},adapted:{alias:'ownwords-adapted',artifact:'c'.repeat(64)}};
const choice=text=>({finish_reason:'stop',message:{role:'assistant',content:text}});
let now=0,calls=[];
const make=(fn,endpoint='http://127.0.0.1:18854/v1/chat/completions')=>createNeuralReader({endpoint,bindings,clock:()=>now,fetchImpl:async(url,opt)=>{
 calls.push({url,opt,body:JSON.parse(opt.body)});return fn();
}});
(async()=>{
 for(const endpoint of ['https://127.0.0.1/v1/chat/completions','http://example.com/v1/chat/completions','http://127.0.0.1@evil.test/v1/chat/completions','http://127.0.0.1/v1/chat/completions?x=1']){
  assert.throws(()=>make(()=>{},endpoint),/loopback/);
 }
 const reader=make(()=>({ok:true,json:async()=>({model:'ownwords-base',choices:[choice('I want coffee.'),choice('I want chai.'),choice('I want chai!')]})}));
 const r=await reader.propose(base);
 assert(B.verifyResponse(base,r,artifact));assert.deepEqual(r.proposals.map(p=>p.text),['I want chai.']);
 assert.equal(calls[0].body.messages[0].content,prompt(base));
 assert.equal(calls[0].opt.redirect,'error');assert.equal(calls[0].body.n,3);
 const newline=make(()=>({ok:true,json:async()=>({model:'ownwords-base',choices:[choice('I want chai.\r\n'),choice('I want chai. '),choice('I want\nchai.')]})}));
 assert.deepEqual((await newline.propose(base)).proposals.map(p=>p.text),['I want chai.']);
 const wrong=make(()=>({ok:true,json:async()=>({model:'ownwords-adapted',choices:[choice('I want chai.')]})}));
 assert.equal((await wrong.propose(base)).status,'error');
 const late=make(()=>({ok:true,json:async()=>{now+=1600;return {model:'ownwords-base',choices:[choice('I want chai.')]};}}));
 assert.equal((await late.propose(base)).status,'timeout');
 const compare={...base,task:'compare',candidates:[{candidateId:'a',text:'A'},{candidateId:'b',text:'B'}]};
 assert.equal((await reader.propose(compare)).status,'abstain');
 console.log('Verified '+checked+' train-prompt parity cases and neural transport/filter contract; no real neural model loaded.');
})().catch(e=>{console.error(e);process.exitCode=1;});
