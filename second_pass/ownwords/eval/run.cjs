'use strict';
// Capture predictions. No estimated test labels are passed to the inference functions.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
const {performance}=require('node:perf_hooks');
const {reference,tokens}=require('./baseline.cjs');
const feed=JSON.parse(fs.readFileSync(path.join(__dirname,'.cache','feed.json'),'utf8'));
const dir=path.resolve(process.argv[2]||path.join(__dirname,'.cache','fresh'));
const baseOnly=process.argv.includes('--reference-only');
const small=process.argv.includes('--smoke');
fs.mkdirSync(dir,{recursive:true});
const counter=reference(feed.train);
const baselineNames=new Set(['ngram','cached']);
const times={},initialMemory=process.memoryUsage(),started=performance.now();
const ow=baseOnly?null:require('../model/engine.js');
const loadedMs=performance.now()-started;
function hash(f) {return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')}
function timed(group,fn){
  const before=performance.now(),result=fn();
  (times[group]??=[]).push(performance.now()-before);
  return result;
}
function store(name,rows){
  const b=Buffer.from(rows.map(x=>JSON.stringify(x)+'\n').join(''));
  fs.writeFileSync(path.join(dir,name+'.jsonl.gz'),zlib.gzipSync(b));
}
const normalized=s=>s.toLowerCase().replaceAll('’',"'");
function modelState(arm,history,personal){
  const context=['context','personal','likelihood','forward','forwardML'].includes(arm)?history:[];
  const memory=['personal','likelihood','forward','forwardML'].includes(arm)?personal:[];
  const mode=['frequency','static'].includes(arm)?arm:'adaptive';
  return {context,memory,mode,ranking:(arm==='likelihood'||arm==='forwardML')?'likelihood':'effort',limit:3};
}
function keyboard(y,history,personal,arm){
  const prior=history.map(tokens);
  const state=modelState(arm,history,personal);
  return y.map((w,i)=>{
    const left=y.slice(0,i),scans=[];
    // No simulated selection can save actions if just one character remains.
    for(let j=0;j<w.length-1;j++){
      const pref=w.slice(0,j);
      const option=timed(arm,()=>baselineNames.has(arm)
        ? counter(pref,left,prior,arm==='cached')
        : ow.complete({...state,prefix:pref,left:left.join(' ')}));
      scans.push(option);
      if(option.some(x=>normalized(x)===w))break;
    }
    return scans;
  });
}
function suggest(req,label){
  return timed(label,()=>ow.suggest(req)).map(c=>[c.text,c.words]);
}
function choose(rows,y,cues,locks={},bad={}){
  let draft=null,err=Infinity;
  for(const [text,words] of rows){
    if(words.length!==cues.length || !words.every((w,j)=>normalized(w).startsWith(cues[j])
      && (locks[j]===undefined||w===locks[j]) && !(bad[j]||[]).map(normalized).includes(normalized(w))))continue;
    const errors=words.reduce((sum,w,j)=>sum+Number(normalized(w)!==y[j]),0);
    if(errors<err){err=errors; draft=words;}
  }
  return draft;
}
function phrase(y,history,personal,arm){
  const state=modelState(arm,history,personal);
  const cue=y.map(w=>w[0]);
  const first=suggest({...state,cue:cue.join('')},arm+'.first');
  const chosen=choose(first,y,cue);
  const row={first};
  if(!chosen)return row;
  // Only a simulated human identifies wrong slots. The program never sees the answer.
  const misses=chosen.flatMap((w,j)=>normalized(w)===y[j]?[]:[j]);
  if(!misses.length)return row;
  for(const depth of [1,2]){
    const locks={},rejected={};
    const signals=chosen.map((word,j)=>{
      if(!misses.includes(j)){locks[j]=word;return cue[j]}
      rejected[j]=[word];
      if(y[j].length<depth)locks[j]=y[j]; // entered end-of-word
      return y[j].slice(0,depth);
    });
    const name=depth===1?'mark':'hint';
    const out=Object.keys(locks).length===y.length?[]:suggest({...state,cue:signals,locks,rejected},arm+'.'+name);
    row[name]={locks,rejected,signals,out};
  }
  return row;
}
const trainSet=new Set(Object.values(feed.train).flat().map(t=>tokens(t).join(' ')));
const vocab=new Set([...trainSet].flatMap(t=>t.split(' ')));
for(const split of ['dev','test']){
  const cap=small?3:Infinity;
  const dialogs=Object.entries(feed[split]).slice(0,cap);
  const rows=[];
  for(const [id,lines] of dialogs)for(let i=1;i<lines.length;i++){
    const raw=lines[i],y=tokens(raw),history=lines.slice(0,i);
    const personal=history.filter((_,j)=>j%2===i%2);
    const r={id,i,raw,history,pastOwn:personal,seen:trainSet.has(y.join(' ')),oov:y.some(w=>!vocab.has(w))};
    for(const a of ['ngram','cached'])r[a]=keyboard(y,history,personal,a);
    if(ow){
      r.forward=keyboard(y,history,personal,'forward');
      r.forwardML=keyboard(y,history,personal,'forwardML');
      const arms=split==='dev'?['personal']:['frequency','static','context','likelihood','personal'];
      for(const a of arms) r[a]=phrase(y,history,personal,a);
    }
    rows.push(r);
  }
  const counts=Object.fromEntries(['ngram','cached',...(ow?['forward','forwardML']:[])].map(a=>[a,rows.reduce((s,r)=>s+1+r[a].reduce((n,seq,j)=>{
    const word=tokens(r.raw)[j];
    return n+((seq.at(-1)||[]).some(w=>normalized(w)===word)?seq.length:word.length);
  },0),0)]));
  console.log(split,rows.length,counts,'including one confirmation per reply');
  store(split,rows);
}
if(ow){
  // Same-initial collision at a change of name preference. Every input in these synthetic streams is authored for this experiment.
  const names=[['mira','maya'],['joel','jade'],['tess','tori'],['eden','elsa'],['pia','paul'],['rui','robin'],['ania','alex'],['kai','kate'],['layla','leo'],['dev','dana'],['sue','sofia'],['vic','vera']];
  const pairs=[...names,...names.map(([a,b])=>[b,a])];
  const scenarios=[];
  for(const [a,b] of pairs){
    const A='call '+a+' tonight',B='call '+b+' tonight';
    const phases=[
      ['cold',A,[]],['repeat',A,[A]],['transfer','text '+a+' later',[A]],['switch',B,[A]],
      ['corrected',B,[A,B]],['updated',B,[B]],['carry','text '+b+' later',[B]],['reset',B,[]]
    ];
    for(const [phase,truth,history] of phases){
      const cue=tokens(truth).map(w=>w[0]).join('');
      const record={a,b,phase,truth,history,cue};
      for(const [label,mem] of [['empty',[]],['current',history],['stale',phase==='cold'?[]:[A]]]){
        record[label]=suggest({...modelState('personal',[],mem),cue},'session');
      }
      scenarios.push(record);
    }
  }
  store('sessions',scenarios);
}
const files={};
for(const f of ['../model/weights.js','../model/engine.js','baseline.cjs','run.cjs']){
  const file=path.join(__dirname,f);
  if(fs.existsSync(file))files[f]=hash(file);
}
const info={node:process.version,platform:process.platform,arch:process.arch,files,loadedMs,
            initialRSS:initialMemory.rss,peakRSSKiB:process.resourceUsage().maxRSS,
            processor:require('os').cpus()[0].model,processingMs:performance.now()-started};
for(const [k,v] of Object.entries(times)){
  v.sort((a,b)=>a-b);
  info[k]={calls:v.length,totalMs:v.reduce((a,b)=>a+b,0),medianMs:v[Math.floor(v.length*.5)],p95Ms:v[Math.floor(v.length*.95)]};
}
fs.writeFileSync(path.join(dir,'runtime.json'),JSON.stringify(info,null,2)+'\n');
console.log(JSON.stringify(info));
