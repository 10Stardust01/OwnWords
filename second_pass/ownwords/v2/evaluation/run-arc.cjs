'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {spawn}=require('node:child_process'),{once}=require('node:events'),sleep=require('node:timers/promises').setTimeout;
const K=require('./four-way.cjs'),cfg=require('./windows-vulkan.json');
const root='.local/ow2',exe=root+'/vulkan/llama-server.exe',tpl=root+'/chat_template.jinja';
const hash=async p=>{const h=crypto.createHash('sha256');for await(const chunk of fs.createReadStream(p))h.update(chunk);return h.digest('hex')};
async function run(arm,collect){
 if(collect){
  assert.equal(await hash(exe),cfg.binary);assert.equal(await hash(tpl),cfg.tpl);
  assert(['base','incumbent'].includes(arm));
 }
 const deployed=arm==='incumbent'&&collect;
 assert(deployed||['word','reply','mixed','base','original'].includes(arm));
 const dir=root+'/final/'+arm,file=deployed?root+'/OwnWords-2B-Q4_K_M.gguf':dir+'/model.gguf';
 const rec=deployed?{arm,template:cfg.tpl,artifact:cfg.gguf}:JSON.parse(fs.readFileSync(dir+'/receipt.json'));
 assert.equal(rec.arm,arm);assert.equal(rec.template,cfg.tpl);
 if(!deployed)assert.equal(rec.adapter,arm==='base'?null:require('../release/'+arm+'-2b.json').adapterSHA256);
 assert.equal(await hash(file),rec.artifact);
 const alias='ownwords-local',port=18785;
 const args=cfg.flags.map(x=>x==='18783'?String(port):x==='ownwords-2b'?alias:x);
 const socket=require('node:net').createServer().listen(port,'127.0.0.1');
 await once(socket,'listening');socket.close();await once(socket,'close');
 const child=spawn(exe,['-m',file,'--chat-template-file',tpl,...args],{windowsHide:true,stdio:['ignore','pipe','pipe']});
 let boot='';const capture=b=>{boot+=b.toString()};child.stderr.on('data',capture);child.stdout.on('data',capture);
 const exit=once(child,'exit');
 try{
  for(let i=0;i<180;i++){
   assert(child.exitCode===null,'server exited');
   try{if((await fetch('http://127.0.0.1:'+port+'/health',{redirect:'error',signal:AbortSignal.timeout(1000)})).ok)break}catch{}
   await sleep(500);
  }
  for(const stream of [child.stderr,child.stdout]){stream.off('data',capture);stream.resume()}
  if(!boot.includes('offloaded'))console.log(boot.slice(0,550));
  console.log(arm,boot.split('\n').filter(x=>/Intel.*Arc|offloaded .* layers/.test(x)).slice(-3));
  assert(/Intel.*Arc/i.test(boot)&&/offloaded (\d+)\/\1 layers/.test(boot),'check Vulkan offload');
  if(collect)return await collect(rec,port,alias);
  if(process.env.OW_BOOT_ONLY==='1')return;
  for(const [label,input] of [['screened','screened.json'],['dev','format1']]){
   const out=dir+'/'+label+'.jsonl';
   if(fs.existsSync(out)){
    const log=require('./compare-four.cjs').readLog(out);
    assert.equal(log.arm,arm);assert.equal(log.artifact,rec.artifact);assert.equal(log.plan,K.suite(root+'/'+input).plan);
    continue;
   }
   await K.collect(root+'/'+input,out,arm,file,alias,port);
   console.log(label,await hash(out));
  }
 }finally{child.kill();await exit}
}
module.exports=run;
if(require.main===module)(async()=>{
 assert.equal(await hash(exe),cfg.binary);assert.equal(await hash(tpl),cfg.tpl);
 for(const arm of process.argv.slice(2))await run(arm);
})().catch(e=>{console.error(e);process.exitCode=1});
