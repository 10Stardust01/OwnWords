'use strict';
// Give the conventional cached keyboard the same 81-way opportunity to tune abstention.
// Rank exactly as baseline.cjs, recomputing the normalizer over ALL saving completions.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
const {tokens,reference}=require('./baseline.cjs');
const feed=JSON.parse(fs.readFileSync(path.join(__dirname,'.cache','feed.json'),'utf8'));
const dir=path.resolve(process.argv[2]||path.join(__dirname,'.cache','fresh'));
fs.mkdirSync(dir,{recursive:true});
const predict=reference(feed.train,true),stats=new Map();
function add(context,word){
  if(!stats.has(context))stats.set(context,{count:0,next:new Map(),prefix:new Map()});
  const g=stats.get(context);
  g.count++;
  g.next.set(word,(g.next.get(word)||0)+1);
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
  for(let j=0;j<word.length-1;j++){
    const pre=word.slice(0,j),top=predict(pre,left,history,true);
    let den=mass('prefix',pre);
    for(const [token,bonus] of cache)if(token.startsWith(pre)&&token.length>j+1)den+=bonus;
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
const dev=[...examples(Object.entries(feed.dev).slice(190))].flatMap(x=>x.choices),grid=[];
for(const power of [0,.5,1])for(const cutoff of [0,.005,.01,.015,.02,.03,.04,.05,.06,.08,.10,.12,.15,.2,.25,.3,.4,.5,.6,.7,.8,.9,1,1.5,2,4,100]){
  grid.push({power,cutoff,...route(dev,{power,cutoff})});
}
const profiles={};
for(const [name,price] of Object.entries({cacheZero:0,cacheLight:.05,cacheFocused:.1,cacheSparse:.25,cacheMinimal:.5})){
  const cost=u=>u.actions+price*u.seen;
  profiles[name]={price,...grid.reduce((a,b)=>cost(a)<=cost(b)?a:b)};
}
console.log(profiles);
const records=[];
for(const {id,i,raw,choices} of examples(Object.entries(feed.test))){
  const row={id,i,raw};
  for(const [name,policy] of Object.entries(profiles))route(choices,policy,row[name]=[]);
  records.push(row);
}
const files={'cache-profile.cjs':crypto.createHash('sha256').update(fs.readFileSync(__filename)).digest('hex')};
fs.writeFileSync(path.join(dir,'cachedev.json'),JSON.stringify({profiles,files,grid},null,2)+'\n');
fs.writeFileSync(path.join(dir,'cache.jsonl.gz'),zlib.gzipSync(Buffer.from(records.map(x=>JSON.stringify(x)+'\n').join(''))));
