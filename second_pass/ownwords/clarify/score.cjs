'use strict';
// Read frozen predictions, then grade the three policies against the same targets.
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const zlib=require('node:zlib'), assert=require('node:assert/strict');
const W=require('../policy.js'), C=require('./clarify.js');
const at=p=>path.resolve(__dirname,p), bytes=p=>fs.readFileSync(at(p));
const hash=p=>crypto.createHash('sha256').update(bytes(p)).digest('hex');
const read=b=>b.toString('utf8').trimEnd().split('\n').map(x=>JSON.parse(x));
const words=t=>W.start(t).words, norm=t=>words(t).map(W.norm).join(' ');
const policies=['none','earliest','latest','suggested'];
const folder=process.argv[2]?path.resolve(process.argv[2]):__dirname;
const seed=7331, draws=3000;
function summarize(rows) {
  const hits=Object.fromEntries(policies.map(name=>[name,{}]));
  const groups=new Map();
  for(const r of rows){
    if(!groups.has(r.group))groups.set(r.group,[]);
    groups.get(r.group).push(r);
    for(const a of policies)
      for(const [k,v] of Object.entries(r[a]))hits[a][k]=(hits[a][k]||0)+Number(v);
  }
  const paired={};
  for(const baseline of ['none','earliest','latest']) {
    paired[baseline]={};
    for(const metric of ['literal1','literal3','normalized1','normalized3']){
      const clusters=Array.from(groups.values(),g=>[g.length,g.reduce((s,r)=>
        s+Number(r.suggested[metric])-Number(r[baseline][metric]),0)]);
      let state=seed;
      const diff=[];
      for(let i=0;i<draws;i++){
        let n=0,d=0;
        for(let j=0;j<clusters.length;j++){
          state=(Math.imul(1664525,state)+1013904223)>>>0;
          const [count,delta]=clusters[Math.floor(state*clusters.length/4294967296)];
          n+=count;d+=delta;
        }
        diff.push(100*d/n);
      }
      diff.sort((a,b)=>a-b);
      paired[baseline][metric]={pp:100*(hits.suggested[metric]-hits[baseline][metric])/rows.length,
        ci95:[diff[draws/40],diff[draws-1-draws/40]]};
    }
  }
  return {n:rows.length,dialogues:groups.size,actions:hits,suggestedMinus:paired};
}
const splits={};
for(const split of ['dev','test']){
  const file=path.join(folder,split+'.jsonl.gz');
  const [header,...logs]=read(zlib.gunzipSync(bytes(file)));
  for(const [name,value] of Object.entries(header.revisions))assert.equal(hash(name),value);
  const source='../data/'+split+'.inputs.jsonl', gold='../data/'+split+'.gold.jsonl';
  const manifest=JSON.parse(bytes('../data/build.json')).sha256;
  assert.equal(hash(source),header.inputs);
  assert.equal(header.inputs,manifest[path.basename(source)]);
  assert.equal(hash(gold),manifest[path.basename(gold)]);
  const targets=new Map(read(bytes(gold)).map(r=>[r.id,r.completion]));
  const inputs=read(bytes(source)).filter(r=>r.task==='marked'&&r.locks.filter(w=>w===null).length>=2);
  assert.deepEqual(logs.map(l=>l.id),inputs.map(r=>r.id));
  const rows=logs.map((l,n)=>{
    const r=inputs[n], target=targets.get(l.id), truth=words(target);
    const indices=r.locks.flatMap((w,i)=>w===null?[i]:[]);
    const s=W.start(r.draft);
    indices.forEach(i=>W.mark(s,i));
    assert.equal(l.group,r.group);
    assert.equal(l.earliest.index,indices[0]);
    assert.equal(l.latest.index,indices.at(-1));
    const proposals=l.beam.map(([text,probability])=>({words:words(text),probability}));
    assert.deepEqual(l.none,l.beam.slice(0,3).map(([text])=>text));
    assert.deepEqual(l.choice,C.recommend(s,proposals));
    assert.equal(l.suggested.index,l.choice?.index??null);
    if(!l.choice)assert.deepEqual(l.suggested.top,l.none);
    function grade({index,letter,top}) {
      const state=structuredClone(s);
      if(index!==null){
        assert(indices.includes(index));
        assert.equal(letter,W.units(W.norm(truth[index]))[1]);
        state.hints[index]+=letter;
      }
      assert(top.length<=3);
      for(const text of top){
        assert(W.legal(state,words(text)));
        assert.equal(W.textOf(state,words(text)),text);
      }
      const first=words(top[0]??'');
      return {hints:index!==null,abstain:top.length===0,literal1:top[0]===target,
        literal3:top.includes(target),normalized1:norm(top[0]??'')===norm(target),
        normalized3:top.some(t=>norm(t)===norm(target)),marked:indices.length,
        correctMarked1:indices.filter(i=>W.norm(first[i]??'')===W.norm(truth[i])).length};
    }
    return {group:r.group,changed:!!l.choice&&l.choice.index!==l.first,
      none:grade({index:null,top:l.none}),earliest:grade(l.earliest),latest:grade(l.latest),
      suggested:grade(l.suggested)};
  });
  splits[split]={log:hash(file),gold:hash(gold),...summarize(rows),
                 choseDifferent:rows.filter(r=>r.changed).length};
  console.log(split,JSON.stringify(splits[split]));
}
const result={seed,draws,scorer:hash('score.cjs'),splits};
if(process.argv[2])fs.writeFileSync(path.join(folder,'results.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
else assert.deepEqual(result,JSON.parse(bytes('results.json')));
