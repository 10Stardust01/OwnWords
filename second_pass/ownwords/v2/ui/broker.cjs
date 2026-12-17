'use strict';
// Same-origin loopback broker; no drafts, keys or response content are logged.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const B=require('../core/bridge.cjs');
const {createNeuralReader}=require('../inference/neural-reader.cjs');
function createBroker({dir,port=8765,artifact,reader}){
 if(!B.digest(artifact)||typeof reader?.propose!=='function'||!Number.isInteger(port)||port<1||port>65535)throw Error('invalid broker configuration');
 const host='127.0.0.1:'+port,origin='http://'+host,token=crypto.randomBytes(32).toString('hex');
 const files={'/':'editor.html','/editor.html':'editor.html','/editor.css':'editor.css','/bundle.js':'bundle.js'};
 let busy=false;
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  const json=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));};
  if(req.headers.host!==host||req.headers.origin&&req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site')return json(403,{error:'forbidden'});
  if(req.method==='GET'&&req.url==='/api/status')return json(200,{artifact,token});
  if(req.method==='GET'&&Object.hasOwn(files,req.url)){
   try{const name=files[req.url],mime=name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html';res.writeHead(200,{'Content-Type':mime+'; charset=utf-8'});res.end(fs.readFileSync(path.join(dir,name)));}catch{res.end();}return;
  }
  if(req.method!=='POST'||req.url!=='/api/propose')return json(404,{error:'not found'});
  if(req.headers.origin!==origin||req.headers['x-ownwords-session']!==token||req.headers['content-type']!=='application/json')return json(403,{error:'forbidden'});
  if(busy)return json(429,{error:'busy'});
  busy=true;
  try{
   const chunks=[];let bytes=0;
   for await(const chunk of req){bytes+=chunk.length;if(bytes>32768){json(413,{error:'too large'});return;}chunks.push(chunk);}
   let r;try{r=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return json(400,{error:'invalid request'});}
   if(!B.validRequest(r)||r.model!=='adapted'||r.limit!==1||r.deadlineMs!==3000||r.memory.length||!(r.task==='complete'&&B.completionBounds(r.text).prefix.length||r.task==='repair'&&r.slots.filter(x=>x.lock===null).length===1))return json(400,{error:'invalid request'});
   const client=new AbortController();
   res.once('close',()=>{if(!res.writableEnded)client.abort();});
   if(res.destroyed)return;
   const result=await reader.propose(r,{signal:client.signal});
   if(client.signal.aborted||res.destroyed)return;
   if(!B.verifyResponse(r,result,artifact))return json(502,{error:'invalid reader response'});
   return json(200,result);
  }catch{if(!res.headersSent)json(502,{error:'reader unavailable'});}finally{busy=false;}
 });
 server.requestTimeout=5000;server.headersTimeout=5000;
 return server;
}
if(require.main===module){
 const [dir,artifactFile,alias,endpoint='http://127.0.0.1:8080/v1/chat/completions',portText='8765']=process.argv.slice(2);
 if(!dir||!artifactFile||!alias)throw Error('Usage: node broker.cjs BUILD_DIR LOCAL_MODEL_FILE MODEL_ALIAS [LOOPBACK_ENDPOINT] [PORT]');
 const h=crypto.createHash('sha256'),stream=fs.createReadStream(artifactFile);
 stream.on('data',chunk=>h.update(chunk));stream.on('error',()=>{console.error('Cannot read model artifact');process.exitCode=1;});
 stream.on('end',()=>{const artifact=h.digest('hex'),port=Number(portText),reader=createNeuralReader({endpoint,replacementOnly:process.argv[7]==='--replacement-only',bindings:{adapted:{alias,artifact}}});const server=createBroker({dir,port,artifact,reader});server.listen(port,'127.0.0.1',()=>console.log('OwnWords: http://127.0.0.1:'+port+'/ (configured local model file hash '+artifact+')'));});
}
module.exports={createBroker};
