'use strict';
// No gold files are read. Freeze all decisions before retrieving any longer clue.
const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib');
const crypto=require('node:crypto'), assert=require('node:assert/strict');
const W=require('../policy.js'), C=require('./clarify.js');
const at=p=>path.join(__dirname,p);
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(at(p))).digest('hex');
const out=process.argv[2]?path.resolve(process.argv[2]):__dirname;
fs.mkdirSync(out,{recursive:true});
const revisions=Object.fromEntries(['run.cjs','clarify.js','../policy.js','../model/engine.js',
    '../model/weights.js'].map(file=>[file,hash(file)]));
const opts=context=>({mode:'adaptive',ranking:'effort',context,memory:[],limit:12});
function state(r) {
  const s=W.start(r.draft);
  r.locks.forEach((lock,i)=>{if(lock===null)W.mark(s,i)});
  assert.deepEqual(W.args(s).cue.map(W.norm),r.prefixes);
  assert.deepEqual(s.words,r.locks.map((w,i)=>w??r.rejected[i]));
  return s;
}
function three(candidates) {
  return candidates.slice(0,3).map(p=>p.text);
}
for(const split of ['dev','test']) {
  const file='../data/'+split+'.inputs.jsonl';
  const inputs=fs.readFileSync(at(file),'utf8').trimEnd().split('\n').map(line=>JSON.parse(line));
  const marked=inputs.filter(r=>r.task==='marked' && r.locks.filter(w=>w===null).length>=2);
  const plans=marked.map(r=>{
    assert(!('completion' in r || 'gold' in r));
    const s=state(r), beam=W.repairs(s,opts(r.context)), choice=C.recommend(s,beam);
    return {id:r.id,group:r.group,first:r.locks.indexOf(null),choice,none:three(beam),
            beam:beam.map(v=>[v.text,v.probability])};
  });
  const extended=new Map(inputs.filter(r=>r.task==='prefix').map(r=>[r.id,r.prefixes]));
  const logs=plans.map((plan,n)=>{
    const r=marked[n];
    function hinted(index) {
      if(index===null)return {index,letter:null,top:plan.none};
      const s=state(r);
      assert(Number.isInteger(index)&&W.active(s,index));
      const hint=extended.get(r.id.replace(/marked$/,'prefix'))[index];
      assert(W.units(hint).length===2&&hint.startsWith(W.norm(s.hints[index])));
      s.hints[index]=hint;
      const proposals=W.repairs(s,opts(r.context));
      assert.equal(C.recommend(s,proposals),null);
      return {index,letter:W.units(hint)[1],top:three(proposals)};
    }
    return {...plan,earliest:hinted(plan.first),latest:hinted(r.locks.lastIndexOf(null)),
            suggested:hinted(plan.choice?.index??null)};
  });
  const header={split,revisions,inputs:hash(file),node:process.version};
  const output=[header,...logs].map(x=>JSON.stringify(x)).join('\n')+'\n';
  fs.writeFileSync(path.join(out,split+'.jsonl.gz'),zlib.gzipSync(output),{flag:'wx'});
  console.log(split,logs.length,'suggestions',logs.filter(r=>r.choice).length);
}
