'use strict';
// All action features are frozen on the marked state before reading any second letters.
const fs=require('fs'),path=require('path'),zip=require('zlib'),assert=require('assert/strict');
const base=path.resolve(__dirname,'../../second_pass/ownwords');
const W=require(base+'/policy.js'),C=require(base+'/clarify/clarify.js');
const H=ps=>-ps.reduce((s,p)=>s+(p>0?p*Math.log2(p):0),0);
function state(a){
 const r=W.start(a.draft);
 a.locks.forEach((x,i)=>{if(x===null)W.mark(r,i)});
 return r;
}
function plan(a){
 const r=state(a),slots=Object.keys(r.hints).map(Number);
 const beam=W.repairs(r,{context:a.context,limit:12,mode:'adaptive',ranking:'effort'});
 const probs=beam.map(b=>b.probability),entropy=C.recommend(r,beam)?.index??-1;
 const menu=beam.slice(0,3).map(b=>b.text);
 const prefix=new Set(W.start(a.context.join(' ')).words.map(W.norm));
 const features={};
 for(const j of [-1,...slots]){
  const letters=new Map(),words=new Map();
  let len=0,seen=0;
  if(j>=0)for(const b of beam){
   const w=W.norm(b.words[j]),p=b.probability,z=Array.from(w)[1]||'';
   words.set(w,(words.get(w)||0)+p);
   letters.set(z,(letters.get(z)||0)+p);
   len+=w.length*p;seen+=Number(prefix.has(w))*p;
  }
  const wh=H(Array.from(words.values())),lh=H(Array.from(letters.values()));
  features[j]=[slots.length,Math.log1p(r.words.length),H(probs),probs[0]||0,probs.slice(0,3).reduce((s,p)=>s+p,0),
   +(j>=0),+(j===slots[0]),+(j===slots.at(-1)),j<0?0:(j+1)/r.words.length,j<0?0:r.words[j].length,
   lh,wh,len,seen,Math.max(0,...letters.values()),Math.max(0,...words.values()),lh*len,lh*wh];
 }
 return {id:a.id,group:a.group,slots,entropy,features,menus:{'-1':menu}};
}
for(const split of ['dev','test']){
 const file=base+'/data/'+split+'.inputs.jsonl';
 const read=()=>fs.readFileSync(file,'utf8').trimEnd().split('\n').map(x=>JSON.parse(x));
 const cases=read().filter(a=>a.task==='marked'&&a.locks.filter(x=>x===null).length>=2);
 const rows=cases.map(plan);
 const hints=new Map(read().filter(a=>a.task==='prefix').map(a=>[a.id,a.prefixes]));
 for(const [i,a] of cases.entries()){
  const r=state(a),row=rows[i],supplied=hints.get(a.id.replace(/marked$/,'prefix'));
  for(const j of row.slots){
   const s=structuredClone(r);s.hints[j]=supplied[j];
   const proposals=W.repairs(s,{context:a.context,limit:3,mode:'adaptive',ranking:'effort'});
   for(const p of proposals)assert(W.legal(s,p.words));
   row.menus[j]=proposals.map(p=>p.text);
  }
 }
 const out=path.join(__dirname,split+'.jsonl.gz');
 const raw=Buffer.from(rows.map(r=>JSON.stringify(r)+'\n').join(''));
 if(process.argv.includes('--verify'))assert(raw.equals(zip.gunzipSync(fs.readFileSync(out))));
 else fs.writeFileSync(out,zip.gzipSync(raw));
 console.log(split,rows.length);
}
