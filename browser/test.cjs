process.chdir(__dirname);
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const elements={},$=k=>elements[k]??={value:'',files:[],classList:{toggle(){}},addEventListener(){},replaceChildren(){this.child=null},append(x){this.child=x}};
$('auto-run').checked=true;
let neuralClear;const code=fs.readFileSync('automatic.js','utf8').replace("await import('./reader.js')","mock");
let revision=0,calls=0,release;
const draft=$('draft');draft.value='queen of spad';
const ctx={neuralClear,$,draft,auto:$('auto-run'),mock:{load:async()=>{},infer:async()=>{calls++;if(calls===1)await new Promise(resolve=>release=resolve);return 'spades'}},AbortController,URL,location:{href:'https://example.com'},document:$('doc'),window:$('window'),dialog:$('dialog'),ready:()=>true,policy:{value:'0.05'},updateAssistance(){},boundary:null,C:{snapshot:()=>({revision,text:draft.value,memory:[],profileEpoch:0,modelEpoch:0,context:['hi'],task:'complete',slots:[]})},B:require('../second_pass/ownwords/v2/core/bridge.cjs'),prompt:r=>r.text,button:label=>({label,setAttribute(){}}),setTimeout:(cb,t)=>setTimeout(cb,15),clearTimeout};
vm.runInNewContext(code,ctx);
const wait=()=>new Promise(r=>setTimeout(r,35));
(async()=>{await $('model-load').onclick();await wait();assert.equal(calls,1);revision++;draft.value='queen of spa';ctx.wakeModel();await wait();release();await wait();assert.equal(calls,2);assert.equal($('model-answer').child.label,'queen of spades');assert.equal(draft.value,'queen of spa');$('auto-run').checked=false;ctx.wakeModel();await wait();assert.equal(calls,2);assert.equal($('model-answer').child,null);revision++;draft.value='Thanks!';$('auto-run').checked=true;ctx.wakeModel();await wait();
assert.equal($('model-answer').child.label,'Thanks! spades');assert.equal(draft.value,'Thanks!');
ctx.policy.value='off';ctx.wakeModel();assert.equal($('model-answer').child,null);assert.match($('model-status').textContent,/Suggestions are off/);
console.log('PASS: auto, queued revision, no auto-apply, pause')})()
