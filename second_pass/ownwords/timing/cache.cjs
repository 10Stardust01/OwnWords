'use strict';
// Give the conventional cached keyboard the same 81-way opportunity to tune abstention.
// Rank exactly as baseline.cjs, recomputing the normalizer over ALL saving completions.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
const assert=require('node:assert/strict');
const {tokens,reference}=require('../eval/baseline.cjs');
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const fixture=fs.readFileSync(path.join(__dirname,'../eval/.cache/feed.json'));
assert.equal(sha(fixture),'afa1cf9f49bec97e6a1c739f02fdc3e57167c8439d0abcd8c64b87f1e798e1b4','Unexpected dialogue feed');
const feed=JSON.parse(fixture);
const verify=process.argv.includes('--verify');
const dir=path.resolve(process.argv.slice(2).find(arg=>arg!=='--verify')||__dirname);
if(!verify)fs.mkdirSync(dir,{recursive:true});
const predict=reference(feed.train,true),stats=new Map();
function add(context,word){
  if(!stats.has(context))stats.set(context,{count:0,next:new Map(),prefix:new Map()});
  const g=stats.get(context);
  g.count++;
  g.next.set(word,(g.next.get(word)||0)+1);
  // Candidate eligibility is unchanged. A completion needs at least two
  // untyped letters to save a tap, exactly as in timing.js.
  for(let i=0;i<word.length-1;i++){
    const pre=word.slice(0,i);
    g.prefix.set(pre,(g.prefix.get(pre)||0)+1);
  }
}
for(const conversation of Object.values(feed.train))for(const line of conversation){
  const words=tokens(line);
  for(let i=0;i<words.length;i++)for(let n=0;n<=Math.min(i,2);n++)add(words.slice(i-n,i).join(' '),words[i]);
}
function menus(word,left,history,cache){
  const all=stats.get(''),bg=left.length?stats.get(left.at(-1)):null,
        tg=left.length>=2?stats.get(left.slice(-2).join(' ')):null;
  const options=[];
  function mass(field,key){
    let value=(all[field].get(key)||0)/all.count;
    for(const group of [bg,tg])value=((group?.[field].get(key)||0)+6*value)/((group?.count||0)+6);
    return value;
  }
  // Exposure is different from eligibility. The keyboard cannot know the
  // intended word ends after the next letter. Show the same menu even at
  // k=0 for a one-letter word and k=len-1 for longer targets.
  for(let j=0;j<word.length;j++){
    const pre=word.slice(0,j),top=predict(pre,left,history,true);
    let den=mass('prefix',pre);
    for(const [token,bonus] of cache)if(token.startsWith(pre)&&token.length>j+1)den+=bonus;
    if(top.length)assert(den>0&&Number.isFinite(den));
    options.push(top.map(w=>({w,p:(mass('next',w)+(cache.get(w)||0))/den,s:w.length-j-1})));
  }
  return options;
}
function* examples(dialogues){
  for(const [id,lines] of dialogues)for(let i=1;i<lines.length;i++){
    const history=lines.slice(0,i).map(tokens),cache=new Map();
    history.forEach((sent,index)=>sent.forEach(w=>{if(w.length>=3)cache.set(w,.03/(i-index))}));
    const words=tokens(lines[i]);
    const choices=words.map((w,j)=>({w,slates:menus(w,words.slice(0,j),history,cache)}));
    yield {id,i,raw:lines[i],choices};
  }
}
function route(choices,policy,log){
  let actions=0,seen=0;
  for(const {w,slates} of choices){
    const trace=[];
    let cost=w.length;
    for(let j=0;j<slates.length;j++){
      const shown=slates[j].filter(v=>v.p*Math.pow(v.s,policy.power)>=policy.cutoff).map(v=>v.w);
      seen+=shown.length;
      if(log)trace.push(shown);
      if(shown.includes(w)){cost=j+1;break}
    }
    if(log)log.push(trace);
    actions+=cost;
  }
  return {actions,seen};
}
const calibration=Object.entries(feed.dev).slice(190);
assert.equal(calibration.length,90);
const dev=[...examples(calibration)].flatMap(x=>x.choices),grid=[];
for(const power of [0,.5,1])for(const cutoff of [0,.005,.01,.015,.02,.03,.04,.05,.06,.08,.10,.12,.15,.2,.25,.3,.4,.5,.6,.7,.8,.9,1,1.5,2,4,100]){
  grid.push({power,cutoff,...route(dev,{power,cutoff})});
}
assert.equal(grid.length,81);
const profiles={};
for(const [name,price] of Object.entries({cacheZero:0,cacheLight:.05,cacheFocused:.1,cacheSparse:.25,cacheMinimal:.5,cacheHigh:1})){
  // Omit the constant one confirmation per turn while tuning. Integer
  // cost units preserve the first grid entry when two thresholds tie.
  const cost=u=>100*u.actions+Math.round(100*price)*u.seen;
  profiles[name]={price,...grid.reduce((a,b)=>cost(a)<=cost(b)?a:b)};
}
console.log(profiles);
assert.equal(Object.keys(feed.test).length,280);
const records=[];
for(const {id,i,raw,choices} of examples(Object.entries(feed.test))){
  const row={id,i,raw};
  for(const [name,policy] of Object.entries(profiles))route(choices,policy,row[name]=[]);
  records.push(row);
}
assert.equal(records.length,1400);
const files=Object.fromEntries(['cache.cjs','../eval/baseline.cjs'].map(name=>
  [name,sha(fs.readFileSync(path.join(__dirname,name)))]));
const metadata=JSON.stringify({profiles,files,grid},null,2)+'\n';
const traces=Buffer.from(records.map(x=>JSON.stringify(x)+'\n').join(''));
const manifest=path.join(dir,'cachedev.json'),stream=path.join(dir,'cache.jsonl.gz');
if(verify){
  assert.equal(fs.readFileSync(manifest,'utf8'),metadata);
  assert(zlib.gunzipSync(fs.readFileSync(stream)).equals(traces),'Changed menu traces');
  console.log('Matched 81 development policies and 1,400 test turns.');
}else{
  fs.writeFileSync(manifest,metadata);
  fs.writeFileSync(stream,zlib.gzipSync(traces));
}
