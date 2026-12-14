'use strict';
// Offline paired accounting on existing predictions only. A left-to-right marking
// order makes the rightmost mark the last one touched. The current app selects
// the suggested hint target automatically. One extra action per differing target
// is a hypothetical surcharge, not an observation of keyboard or scanning effort.
const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib');
const assert=require('node:assert/strict'), crypto=require('node:crypto');
const read=file=>fs.readFileSync(path.join(__dirname,file));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const rows=b=>b.toString('utf8').trimEnd().split('\n').map(x=>JSON.parse(x));
const results=JSON.parse(read('results.json')).splits;
for(const split of ['dev','test']){
  const raw=read(split+'.jsonl.gz'), gold=read('../data/'+split+'.gold.jsonl');
  const record=results[split];
  assert.equal(sha(raw),record.log);
  assert.equal(sha(gold),record.gold);
  const targets=new Map(rows(gold).map(r=>[r.id,r.completion]));
  const [header,...logs]=rows(zlib.gunzipSync(raw));
  assert.equal(header.split,split);
  assert.equal(logs.length,record.n);
  const changed=logs.filter(r=>r.suggested.index!==r.latest.index).length;
  const output={split,n:logs.length,changed,unchanged:logs.length-changed};
  for(const k of [1,3]){
    let gained=0,lost=0,both=0,neither=0;
    for(const {id,suggested,latest} of logs){
      assert(targets.has(id));
      assert(Number.isInteger(suggested.index) && Number.isInteger(latest.index));
      if(suggested.index===latest.index)assert.deepEqual(suggested,latest);
      const hit=arm=>arm.top.slice(0,k).includes(targets.get(id));
      if(hit(suggested)){if(hit(latest))both++;else gained++}
      else if(hit(latest))lost++;
      else neither++;
    }
    const metric='literal'+k, net=gained-lost;
    assert.equal(both+gained,record.actions.suggested[metric]);
    assert.equal(both+lost,record.actions.latest[metric]);
    // If every miss has the same fallback cost F above a hit, the difference
    // in total actions saved by following the suggested position is net*F
    // minus changed under a one-action surcharge. Other costs cancel by assumption.
    output[metric]={gained,lost,both,neither,net,
      breakEvenActionsPerMissAtOneExtraActionPerChange:net>0?changed/net:null};
  }
  console.log(JSON.stringify(output,null,2));
}
