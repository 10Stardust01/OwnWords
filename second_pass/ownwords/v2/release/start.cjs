'use strict';
// Offline launcher. Only the broker serves the browser. No telemetry.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),net=require('node:net');
const {spawn}=require('node:child_process'),assert=require('node:assert/strict');
const {createBroker}=require('../ui/broker.cjs'),{createNeuralReader}=require('../inference/neural-reader.cjs');
const [dir,exe,accel='cpu',assets=path.join(__dirname,'writer')]=process.argv.slice(2);
const url='http://127.0.0.1:18783',alias='ownwords-local';
async function hash(file){
 const h=crypto.createHash('sha256');for await(const chunk of fs.createReadStream(file))h.update(chunk);return h.digest('hex');
}
function free(port){
 return new Promise((resolve,reject)=>{
  const server=net.createServer();server.on('error',reject);
  server.listen(port,'127.0.0.1',()=>server.close(resolve));
 });
}
async function run(){
 assert(dir&&exe&&['cpu','arc'].includes(accel),'node release/start.cjs MODEL_DIR LLAMA_SERVER [cpu|arc] [UI_DIR]');
 assert(fs.existsSync(path.join(assets,'bundle.js')),'Build the writer first');
 const manifest=JSON.parse(fs.readFileSync(path.join(dir,'model.json'),'utf8'));
 assert(manifest.protocol==='ownwords-repair-v1'&&/^[a-zA-Z0-9._-]+\.gguf$/.test(manifest.model));
 const model=path.resolve(dir,manifest.model),tpl=path.resolve(dir,'chat_template.jinja');
 const [artifact,template]=await Promise.all([hash(model),hash(tpl)]);
 assert.equal(artifact,manifest.sha256);assert.equal(template,manifest.template);
 await Promise.all([free(18783),free(18784)]);
 const args=['-m',model,'--chat-template-file',tpl,'--host','127.0.0.1','--port','18783','--alias',alias,
  '-np','1','-c','2048','-t','4','-ngl',accel==='arc'?'99':'0','--reasoning','off','--reasoning-budget','0','--no-webui','--log-disable'];
 if(accel==='arc')args.push('--device','Vulkan0');
 const child=spawn(path.resolve(exe),args,{windowsHide:true,stdio:'ignore'});
 let failure=null,broker,closing=false;
 function stop(){if(closing)return;closing=true;broker?.close();broker?.closeAllConnections();child.kill();}
 child.once('error',err=>{failure=err});
 child.once('exit',()=>{failure=new Error('Model server exited. Use the offline editor or restart with cpu.');if(!closing&&broker)console.error(failure.message);});
 process.once('exit',stop);process.once('SIGINT',stop);process.once('SIGTERM',stop);
 try{
  const t=performance.now();
  for(;;){
   if(failure||closing||performance.now()-t>90000)throw failure||Error('Model unavailable');
   try{if((await fetch(url+'/health',{redirect:'error',signal:AbortSignal.timeout(1000)})).ok)break}catch{}
   await new Promise(resolve=>setTimeout(resolve,150));
  }
  const loadMs=Math.round(performance.now()-t);
  const response=await fetch(url+'/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',
   body:JSON.stringify({model:alias,messages:[{role:'user',content:'Reply OK.'}],max_tokens:8,temperature:0,stream:false}),signal:AbortSignal.timeout(60000)});
  assert(response.ok);
  const warm=await response.json();assert(!failure&&!closing&&warm.model===alias&&warm.choices?.[0]?.message?.role==='assistant');
  const reader=createNeuralReader({endpoint:url+'/v1/chat/completions',bindings:{adapted:{alias,artifact}}});
  // Fail closed after a child exit, even if another service reuses the port.
  broker=createBroker({dir:assets,port:18784,artifact,reader:{propose:(r,options)=>{
   if(failure||closing)throw Error('No verified process');return reader.propose(r,options);
  }}});
  broker.on('error',()=>{console.error('Writer unavailable');stop();process.exitCode=1;});
  broker.listen(18784,'127.0.0.1',()=>console.log(JSON.stringify({writer:'http://127.0.0.1:18784/',artifact,loadMs,warmMs:Math.round(performance.now()-t)-loadMs})));
 }catch(e){stop();throw e;}
}
run().catch(e=>{console.error(e.message);process.exitCode=1});
