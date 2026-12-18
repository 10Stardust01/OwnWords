import {Wllama} from '@wllama/wllama';
import {sha256} from '@noble/hashes/sha256';
import {bytesToHex} from '@noble/hashes/utils';
const hash='105a898a01756cc299dc88c2dfbf2584bd9e156cf9bcd371895437e92f699950';
const url='https://huggingface.co/Div0110/OwnWords-2B/resolve/6b881739dd603512666da534f96f838d45caf231/OwnWords-2B-Q4_K_M.gguf';
let engine;
export async function unload(){const w=engine;engine=null;if(w)await w.exit();}
export async function load(file,status,signal,cpu){
 if(!file){
  status('Connecting to Hugging Face…');
  const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal});
  if(!res.ok||!res.body)throw Error('Download failed. Choose the local GGUF instead.');
  const reader=res.body.getReader();
  let n=0;
  file=await new Response(new ReadableStream({async pull(c){
   const {done,value}=await reader.read();
   if(done){c.close();return;}
   n+=value.length;
   if(n>1400000000){await reader.cancel();c.error(Error('Unexpected file size.'));return;}
   status('Downloading '+Math.floor(n/1000000)+' MB of about 1,290 MB…');c.enqueue(value);
  }})).blob();
 }
 signal.throwIfAborted();
 if(file.size<1200000000||file.size>1400000000)throw Error('Choose the published OwnWords-2B-Q4_K_M.gguf file.');
 const h=sha256.create();let n=0;
 for(let i=0;i<file.size;i+=4194304){
  signal.throwIfAborted();
  h.update(new Uint8Array(await file.slice(i,i+4194304).arrayBuffer()));
  status('Verifying model · '+Math.floor(i/file.size*100)+'%');
 }
 if(bytesToHex(h.digest())!==hash)throw Error('Checksum mismatch. Use the published GGUF linked below.');
 signal.throwIfAborted();status('Verified. Starting the model on this device…');
 engine=new Wllama({default:new URL('./wllama.wasm',import.meta.url).href},{suppressNativeLog:true,logger:{debug(){},log(){},warn(){},error(){}}});
 await engine.loadModel([file],{n_ctx:1024,n_batch:128,n_threads:1,n_gpu_layers:cpu?0:undefined,default_template_kwargs:{enable_thinking:false}});
 return file;
}
export async function infer(prompt,cap){
 const out=await engine.createChatCompletion({messages:[{role:'user',content:prompt}],max_tokens:cap,stream:false,temperature:0,seed:42,chat_template_kwargs:{enable_thinking:false}});
 const c=out.choices[0];
 return c?.finish_reason==='stop'&&!c.message?.tool_calls?.length?c.message.content.trim():'';
}
