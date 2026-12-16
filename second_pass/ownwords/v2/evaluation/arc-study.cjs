'use strict';
// Run independently of the writer. Synthetic fixtures only.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const {spawn,execFileSync}=require('child_process'),B=require('../core/bridge.cjs'),N=require('../inference/neural-reader.cjs'),R=require('../inference/replacement.cjs');
const [dir,file,mode='normal']=process.argv.slice(2);
const exe=path.resolve(dir,'vulkan/llama-server.exe'),model=path.resolve(dir,'OwnWords-2B-Q4_K_M.gguf'),tpl=path.resolve(dir,'chat_template.jinja');
const old=require('./windows-vulkan.json'),url='http://127.0.0.1:18785';
const flags=old.flags.map(x=>x==='18783'?'18785':x);
if(mode==='spec')flags.push('--spec-type','ngram-simple','--spec-ngram-simple-size-n','2','--spec-ngram-simple-size-m','4');
async function post(route,data){
 const res=await fetch(url+'/'+route,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(30000)});
 const obj=await res.json();if(!res.ok)throw Error(JSON.stringify(obj).slice(0,350));return obj;
}
async function main(){
 assert(['normal','spec','boundary','lookup','extension','verify','cancel','strict','multi'].includes(mode)&&!fs.existsSync(file));
 for(const [k,p] of Object.entries({gguf:model,tpl,binary:exe})){
  const h=crypto.createHash('sha256');for await(const b of fs.createReadStream(p))h.update(b);assert.equal(h.digest('hex'),old[k]);
 }
 try{await fetch(url+'/health');throw Error('port busy')}catch(e){if(e.message==='port busy')throw e}
 const child=spawn(exe,['-m',model,'--chat-template-file',tpl,...flags],{windowsHide:true,stdio:['ignore','pipe','pipe']});
 let log='';for(const stream of [child.stdout,child.stderr])stream.on('data',x=>{if(log.length<150000)log+=x});
 const report={mode,flags,gguf:old.gguf,binary:old.binary,tpl:old.tpl,rows:[]};
 try{
  for(let i=0;;i++){
   if(i>400||child.exitCode!==null)throw Error(log.slice(-500));
   try{if((await fetch(url+'/health')).ok)break}catch{}
   await new Promise(r=>setTimeout(r,200));
  }
  report.backend=log.split('\n').filter(s=>/offloaded 25\/25|using device Vulkan0/.test(s));
  assert(report.backend.length>=2);
  const extended=mode==='extension';
  const cases=require('./paired.cjs').fresh(3000).filter(c=>c.task==='marked'||c.task==='prefix').slice(extended?16:0,extended||mode==='verify'?48:16);
  async function query(c,variant,cache=true){
   const {r,id,gold}=c,i=r.slots.findIndex(s=>s.lock===null),prefix=r.slots[i].prefix;
   const left=r.text.slice(0,[...r.text.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)][i].index);
   const pre=variant.startsWith('pre'),full=variant==='full',limited=variant.endsWith('Grammar');
   const boundary=variant==='preBoundary'||variant==='preBare',split=variant==='preSplit';
   const start=performance.now();
   const user=pre||full?N.prompt(['preBare','prePrior'].includes(variant)?{...r,context:[]}:r):variant==='aligned'?N.prompt(r)+'\nReturn only the replacement word, including the prefix. No other text.\nWord:':R.prompt(r);
   const req={model:'ownwords-2b',messages:[{role:'user',content:user}],temperature:0,seed:11,cache_prompt:cache,stream:false};
   let data,raw,stop;
   if(limited){
    assert(/^[a-zA-Z]+$/.test(prefix));
    req.grammar='root ::= '+(pre&&left.endsWith(' ')?'" " ':'')+JSON.stringify(prefix)+' [a-zA-Z]*';
   }
   if(pre){
    const {prompt}=await post('apply-template',{messages:req.messages});
    assert(prompt.endsWith('<|im_start|>assistant\n<think>\n\n</think>\n\n'),prompt.slice(-65));
    delete req.messages;
    if(boundary)req.grammar='root ::= '+(left.endsWith(' ')?'" " ':'')+'[a-zA-Z]+ [ .,!?]';
    if(['preRank','prePrior'].includes(variant))Object.assign(req,{n_probs:12,n_predict:1});
    if(variant==='preVerify')req.n_predict=3;
    const suffix=r.text.slice(left.length+B.tokens(r.text)[i].length);
    const stopSeq=suffix.match(/^\s*\S+/)?.[0];
    data=await post('completion',{n_predict:16,...req,prompt:prompt+(split?left+prefix:left.trimEnd()),stop:variant==='preStop'?[stopSeq]:boundary?[]:[' ','.',',','!','?','\n'].slice(!split&&left.endsWith(' ')?1:0)});
    raw=data.content;stop=data.stop_type;
    // Use only the first complete word of an unconstrained continuation.
    // Additional suffix output is ignored for this offline upper-bound probe.
   }else{
    data=await post('v1/chat/completions',{...req,max_tokens:96});
    raw=data.choices[0].message.content;stop=data.choices[0].finish_reason;
   }
   const ms=Math.round(performance.now()-start),t=data.timings;
   const word=variant==='preStop'?raw.replace(/^ /,''):boundary?raw.match(/^ ?([A-Za-z]+)[ .,!?]$/)?.[1]:split?prefix+raw:pre?(raw.trimStart().split(/\s/)[0]):raw;
   const text=variant==='preVerify'?R.boundary(r,raw,stop):['limit','length'].includes(stop)?null:full?raw.replace(/[\r\n]+$/u,''):R.restore(r,word);
   const legal=!!text&&B.legalCandidate(r,text);
   return {id,variant,cache,ms,raw,stop,legal,exact:legal&&text===gold,processed:t.prompt_n,cached:t.cache_n,generated:t.predicted_n,drafted:t.draft_n,accepted:t.draft_n_accepted,top:data.completion_probabilities?.[0]?.top_logprobs?.map(x=>[x.token,x.logprob])};
  }
  await query(cases.at(-1),'full');
  if(mode==='cancel'){
   // Simulate replacement of an obsolete request by a new edit after 100 ms.
   const reader=N.createNeuralReader({endpoint:url+'/v1/chat/completions',bindings:{base:{alias:'ownwords-2b',artifact:old.gguf}}});
   for(let i=0;i<8;i++)for(const cancel of i%2?[true,false]:[false,true]){
    const ac=new AbortController(),c=cases[i*2+1],first=reader.propose(cases[i*2].r,{signal:ac.signal});
    await new Promise(resolve=>setTimeout(resolve,100));
    const t=performance.now();
    if(cancel)ac.abort();
    const result=await reader.propose(c.r),ms=Math.round(performance.now()-t),obsolete=await first;
    report.rows.push({id:c.id,cancel,ms,obsolete:obsolete.status,status:result.status,exact:result.proposals[0]?.text===c.gold});
   }
  }
  if(['strict','multi'].includes(mode))await require('./boundary-rank.cjs').run(post,report,path.join(dir,'format1'));
  for(let g=0;!['cancel','strict','multi'].includes(mode)&&g<cases.length/2;g++){
   const arms=mode==='verify'?['preVerify']:extended?['full','preRank']:mode==='lookup'?['preStop','preRank','prePrior','repeat']:mode==='spec'?['full']:mode==='boundary'?['preBoundary','preBare','preSplit']:['full','uncached','token','aligned','tokenGrammar','pre','preGrammar'];
   for(let a=0;a<arms.length;a++){
    const arm=arms[(g+a)%arms.length];
    for(const c of cases.slice(g*2,g*2+2)){
     if(arm==='repeat')await query(c,'full');
     const row=await query(c,['repeat','uncached'].includes(arm)?'full':arm,arm!=='uncached');
     row.variant=arm;report.rows.push(row);
    }
   }
   console.log(g,report.rows.length);
  }
  report.process=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-Command','Get-Process -Id '+child.pid+' | Select-Object PeakWorkingSet64,CPU | ConvertTo-Json'],{windowsHide:true,encoding:'utf8'}));
  fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 }finally{child.kill()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
