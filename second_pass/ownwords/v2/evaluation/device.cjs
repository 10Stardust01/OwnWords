'use strict';
// node evaluation/device.cjs <llama-server> <model-folder> <0|99> <new log.json> [groups]
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawn}=require('node:child_process'),assert=require('node:assert/strict');
const B=require('../core/bridge.cjs'),N=require('../inference/neural-reader.cjs'),R=require('../inference/replacement.cjs');
const receipt=require('./2b-deployment-smoke-audit.json');
const [exe,dir,layers,output,groups='8']=process.argv.slice(2);
const model=path.join(dir,'OwnWords-2B-Q4_K_M.gguf'),template=path.join(dir,'chat_template.jinja');
const hash=async file=>{const h=crypto.createHash('sha256');for await(const b of fs.createReadStream(file))h.update(b);return h.digest('hex')};
const port=18783,url='http://127.0.0.1:'+port;
async function main(){
 assert(!fs.existsSync(output)&&['0','99'].includes(layers));
 const [gguf,tpl,binary]=await Promise.all([model,template,exe].map(hash));
 assert.equal(gguf,receipt.gguf.sha256);assert.equal(tpl,receipt.template.sha256);
 const flags=['--host','127.0.0.1','--port',String(port),'--alias','ownwords-2b','-c','2048','-np','1','-t','4','-ngl',layers,'--reasoning','off','--reasoning-budget','0','--no-webui'];
 if(layers!=='0')flags.push('--device','Vulkan0','--verbosity','4');
 const cases=require('./paired.cjs').fresh(3000).filter(x=>x.task!=='initial').slice(0,Number(groups)*3);
 const rows=[],report={gguf,tpl,binary,flags,device:require('os').cpus()[0].model,rows};
 const start=performance.now(),child=spawn(exe,['-m',model,'--chat-template-file',template,...flags],{windowsHide:true,stdio:['ignore','pipe','pipe']});
 let logs='';for(const stream of [child.stdout,child.stderr])stream.on('data',b=>{if(logs.length<200000)logs+=b});
 try{
  while(true){
   if(child.exitCode!==null||performance.now()-start>100000)throw Error('start failed '+logs.slice(-650));
   try{if((await fetch(url+'/health',{signal:AbortSignal.timeout(1200)})).ok)break}catch{}
   await new Promise(resolve=>setTimeout(resolve,120));
  }
  report.startupMs=Math.round(performance.now()-start);
  report.backend=logs.split('\n').filter(l=>/offloaded \d+\/|Vulkan0: Intel|using device Vulkan/.test(l));
  if(layers!=='0')assert(report.backend.some(l=>/offloaded [1-9]/.test(l)),logs.split('\n').filter(x=>/Vulkan|offload|device/i.test(x)).slice(-16).join('\n')||logs.slice(-350));
  console.log(report.startupMs,report.backend);
  async function predict({r,gold,task,id},variant,cold=false){
   const replacement=variant==='token',content=replacement?R.prompt(r):N.prompt(r);
   const t=performance.now();
   const response=await fetch(url+'/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:'ownwords-2b',messages:[{role:'user',content}],temperature:0,seed:11,n:1,max_tokens:96,stream:false}),signal:AbortSignal.timeout(60000)});
   assert(response.ok,'HTTP '+response.status);
   const data=await response.json(),ms=Math.round(performance.now()-t),choice=data.choices[0],raw=choice.message.content;
   const text=choice.finish_reason!=='stop'?null:replacement?R.restore(r,raw):raw.replace(/[\r\n]+$/u,'');
   const legal=!!text&&B.legalCandidate(r,text);
   rows.push({id,task,variant,cold,ms,raw,legal,exact:legal&&text===gold,tokens:data.usage.completion_tokens});
  }
  await predict(cases.at(-1),'full',true);
  for(const [i,c] of cases.entries()){
   const variants=c.task==='complete'?['full']:Math.floor(i/3)%2?['token','full']:['full','token'];
   for(const v of variants)await predict(c,v);
  }
  fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log(output,rows.length);
 }finally{child.kill()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
