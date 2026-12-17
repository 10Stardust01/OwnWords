'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const B=require('../core/bridge.cjs'),R=require('../inference/replacement.cjs'),M=require('./repair-metrics.cjs');
const manifest=require('../training/paired-format-manifest.json');
const arms=['reply','word','mixed'],formats=['word','reply'];
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const protocol={version:1,manifest:sha(JSON.stringify(manifest)),temperature:0,seed:11,max_tokens:96,cache_prompt:false,stream:false,n:1};
const key=(id,format)=>id+'/'+format;
function fixtures(dir,split='validation'){
 assert(['validation','train'].includes(split));
 function read(name){
  const bytes=fs.readFileSync(path.join(dir,name));assert.equal(sha(bytes),manifest.files[name].sha256,name);
  return bytes.toString().trimEnd().split('\n').map(s=>JSON.parse(s));
 }
 const lineage=read(split+'-lineage.jsonl'),word=read(split+'-word.jsonl'),reply=read(split+'-reply.jsonl');
 const train=new Set(read((split==='validation'?'train':'validation')+'-lineage.jsonl').map(x=>x.group));
 const bytes=fs.readFileSync(path.join(__dirname,'../../data/train.lineage.jsonl'));
 assert.equal(sha(bytes),manifest.sources[1]);
 const meta=bytes.toString().trimEnd().split('\n').map(s=>JSON.parse(s));
 assert.equal(lineage.length,split==='validation'?251:2416);
 return lineage.map(({group,task,sourceRow},j)=>{
  const m=meta[sourceRow],id=String(sourceRow),gold=reply[j].completion,prompt=reply[j].prompt;
  assert(m.group===group&&task===m.task&&!train.has(group)&&m.wrong.length===1);
  const i=m.wrong[0],prefix=prompt.match(/ starting with (\S+)\nReply:$/)[1];
  const r={requestId:id,revision:0,profileEpoch:0,modelEpoch:0,task:'repair',model:'adapted',text:m.draft,
   context:prompt.split('\n').slice(1,-4).map(x=>x.replace(/^(Writer|Partner): /,'')),
   slots:B.tokens(m.draft).map((w,k)=>({id:String(k),lock:k===i?null:w,prefix:k===i?prefix:Array.from(w)[0],rejected:k===i?[w]:[]})),
   memory:[],candidates:[],limit:1,deadlineMs:3000};
  assert.equal(R.supervised(r,'reply'),prompt);assert.equal(R.supervised(r,'word'),word[j].prompt);
  assert.equal(R.restore(r,word[j].completion),gold);
  return {id,group,task,r,gold};
 });
}
function plan(cases){
 return cases.flatMap(({r,id},i)=>(i%2?formats.slice().reverse():formats).map(format=>{
  const prompt=R.supervised(r,format);
  return {key:key(id,format),prompt,hash:sha(prompt)};
 }));
}
function parse(r,format,raw,reason){
 if(reason!=='stop'||typeof raw!=='string')return null;
 const text=format==='word'?R.restore(r,raw):raw.replace(/[\r\n]+$/u,'');
 return B.legalCandidate(r,text)?text:null;
}
function score(cases,logs){
 assert.equal(logs.length,3);assert.equal(new Set(logs.map(x=>x.artifact)).size,3,'distinct model artifacts required');
 const jobs=plan(cases),cells={},summary={},paired={};
 assert.equal(new Set(jobs.map(x=>x.key)).size,jobs.length);
 for(const arm of arms){
  const log=logs.find(x=>x.arm===arm);
  assert(log&&B.digest(log.artifact)&&log.training===manifest.files['train-'+arm+'.jsonl'].sha256);
  assert.deepEqual(log.protocol,protocol);assert.equal(log.rows.length,jobs.length);
  const index=new Map(log.rows.map((row,i)=>{
   assert(row.key===jobs[i].key&&row.hash===jobs[i].hash&&Number.isFinite(row.ms)&&row.ms>=0);
   assert(['stop','length','timeout','invalid'].includes(row.reason)&&typeof row.raw==='string');
   return [row.key,row];
  }));
  for(const format of formats){
   const name=arm+'/'+format;
   const rows=cells[name]=cases.map(c=>{
    const item=index.get(key(c.id,format)),text=parse(c.r,format,item.raw,item.reason);
    return {...M.measure(c,text,item.ms),reason:item.reason,task:c.task};
   });
   summary[name]={...M.summary(rows),timeouts:rows.filter(x=>x.reason==='timeout').length,
    byTask:Object.fromEntries(['marked','prefix'].map(task=>[task,M.summary(rows.filter(x=>x.task===task))]))};
  }
 }
 for(const [a,b] of [['reply/reply','word/word'],['reply/reply','mixed/reply'],['word/word','mixed/word'],['reply/reply','mixed/word']])
  paired[b+' vs '+a]=M.paired(cells[a],cells[b]);
 return {protocol,summary,paired,artifacts:logs.map(({arm,artifact,alias})=>({arm,artifact,alias}))};
}
async function collect(jobs,arm,artifact,port,alias,onRow=()=>{}){
 assert((['incumbent','original','base'].includes(arm)||arms.includes(arm))&&B.digest(artifact)&&Number.isInteger(port)&&port>0&&port<=65535&&/^[a-zA-Z0-9._-]+$/.test(alias));
 const request=async prompt=>{
  const {temperature,seed,max_tokens,cache_prompt,stream,n}=protocol;
  const t=performance.now();
  try{
   const res=await fetch('http://127.0.0.1:'+port+'/v1/chat/completions',{method:'POST',redirect:'error',
    headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(3000),
    body:JSON.stringify({model:alias,messages:[{role:'user',content:prompt}],temperature,seed,max_tokens,cache_prompt,stream,n})});
   assert(res.ok,'HTTP '+res.status);
   const obj=await res.json();assert.equal(obj.model,alias);assert.equal(obj.choices.length,1);
   const {message:m,finish_reason:reason}=obj.choices[0];
   const ok=m?.role==='assistant'&&typeof m.content==='string'&&!m.tool_calls?.length&&!m.function_call&&!m.reasoning&&!m.reasoning_content&&!m.refusal;
   return {raw:ok?m.content:'',reason:ok&&['stop','length'].includes(reason)?reason:'invalid',ms:Math.round(performance.now()-t)};
  }catch(e){if(e.name!=='TimeoutError'&&e.name!=='AbortError')throw e;return {raw:'',reason:'timeout',ms:Math.round(performance.now()-t)};}
 };
 await request('Warm up. Return OK.');await request('Warm up. Return OK.');
 const rows=[];
 for(const {key,hash,prompt} of jobs){
  const item={key,hash,...await request(prompt)};rows.push(item);onRow(item,rows.length);
 }
 return {protocol,arm,artifact,alias,training:arms.includes(arm)?manifest.files['train-'+arm+'.jsonl'].sha256:null,rows};
}
async function main(){
 const [mode,dir,out,...args]=process.argv.slice(2);
 assert(!fs.existsSync(out),'new destination required');
 const cases=fixtures(dir);let result;
 if(mode==='plan')result=plan(cases);
 else if(mode==='score')result=score(cases,args.map(p=>JSON.parse(fs.readFileSync(p))));
 else{
  assert.equal(mode,'collect');
  const [arm,file,port,alias]=args,h=crypto.createHash('sha256');
  for await(const b of fs.createReadStream(file))h.update(b);
  result=await collect(plan(cases),arm,h.digest('hex'),Number(port),alias);
 }
 fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={fixtures,plan,parse,score,protocol,collect};
