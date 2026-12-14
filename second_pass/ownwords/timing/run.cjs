'use strict';
const fs=require('fs'),path=require('path'),z=require('zlib'),assert=require('assert/strict');
const K=require('../eval/keyboard.js'),{tokens}=require('../eval/baseline.cjs'),T=require('../timing.js');
const data=JSON.parse(fs.readFileSync(path.join(__dirname,'../eval/.cache/feed.json'),'utf8'));
const profiles=require('./values.js');
const prices=[.05,.1,.25,.5,1];
function* prepare(items){
 for(const [id,lines] of items)for(let i=1;i<lines.length;i++){
  const context=lines.slice(0,i),memory=context.filter((_,j)=>j%2===i%2);
  const raw=lines[i],y=tokens(raw);
  const words=y.map((w,j)=>{
   const env=K.environment({context,memory,left:y.slice(0,j)});
   return [w,Array.from({length:w.length},(_,k)=>T.menu(env,w.slice(0,k)))];
  });
  yield {id,i,raw,words};
 }
}
function play(words,fn){
 const log=[];let actions=1,seen=0;
 for(const [w,slates] of words){
  const visits=[];log.push(visits);
  for(const menu of slates){
   const shown=fn(menu).map(c=>c.w);visits.push(shown);actions++;seen+=shown.length;
   if(shown.includes(w))break;
  }
 }
 return {actions,seen,log};
}
const dev=[...prepare(Object.entries(data.dev).slice(190))].flatMap(r=>r.words);
const grid=[];
const thresh=p=>m=>m.filter(c=>c.p*Math.pow(c.s,p.power)>=p.cutoff);
for(const power of [0,.5,1])for(const cutoff of [0,.005,.01,.015,.02,.03,.04,.05,.06,.08,.10,.12,.15,.2,.25,.3,.4,.5,.6,.7,.8,.9,1,1.5,2,4,100]){
 const {actions,seen}=play(dev,thresh({power,cutoff}));
 grid.push({power,cutoff,actions:actions-1,seen});
}
const tuned={};
for(const p of prices)tuned[p]=grid.reduce((a,b)=>a.actions+p*a.seen<=b.actions+p*b.seen?a:b);
const out=[];
for(const {id,i,raw,words} of prepare(Object.entries(data.test))){
 const r={id,i,raw,fixed:play(words,m=>m).log};
 for(const price of prices){
  const model=profiles[price],name=String(price);
  // Reset at every dialogue. No speaker IDs are carried across dialogues.
  const previous=out.at(-2),before=previous?.id===id?previous.after[name]:{};
  r['threshold'+name]=play(words,thresh(tuned[price])).log;
  r['fitted'+name]=play(words,m=>T.choose(m,model)).log;
  r['online'+name]=play(words,m=>T.choose(m,model,before)).log;
  const sums={};
  // Only simulate confirmation after every policy has committed its predictions.
  for(const [word,menus] of words.slice(0,32)){
   if(word.length<=24)T.replay(menus,word,model,(c,v,j)=>T.observe(sums,c,v,model,j));
  }
  (r.after??={})[name]=T.update(before,sums);
 }
 out.push(r);
}
function save(file,bytes){
 const dest=path.join(__dirname,file);
 if(process.argv.includes('--verify')){
  const unpack=x=>file.endsWith('.gz')?z.gunzipSync(x):x;
  assert.ok(unpack(fs.readFileSync(dest)).equals(unpack(bytes)),file);
 }
 else fs.writeFileSync(dest,bytes);
}
save('thresholds.json',Buffer.from(JSON.stringify(tuned,null,2)+'\n'));
save('menus.jsonl.gz',z.gzipSync(Buffer.from(out.map(r=>JSON.stringify(r)+'\n').join(''))));
console.log(out.length,'test replies replayed');
