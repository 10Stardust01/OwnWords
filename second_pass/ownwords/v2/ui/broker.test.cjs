'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),B=require('../core/bridge.cjs');
const {createBroker}=require('./broker.cjs'),{createNeuralReader}=require('../inference/neural-reader.cjs');
const artifact='b'.repeat(64),port=18765,upstreamPort=18766,origin='http://127.0.0.1:'+port;
const wait=(s,p)=>new Promise((resolve,reject)=>s.once('error',reject).listen(p,'127.0.0.1',resolve));
const mock=http.createServer(async(req,res)=>{let body='';for await(const c of req)body+=c;const payload=JSON.parse(body);assert.equal(payload.n,1);assert.equal(payload.model,'ownwords-2b');await new Promise(r=>setTimeout(r,100));res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({model:'ownwords-2b',choices:[{finish_reason:'stop',message:{role:'assistant',content:'pencil\n'}}]}));});
const reader=createNeuralReader({endpoint:'http://127.0.0.1:'+upstreamPort+'/v1/chat/completions',bindings:{adapted:{alias:'ownwords-2b',artifact}}});
const server=createBroker({dir:process.cwd(),port,artifact,reader});
(async()=>{await wait(mock,upstreamPort);await wait(server,port);const config=await (await fetch(origin+'/api/status')).json();assert.equal(config.artifact,artifact);const r={requestId:'test',revision:0,profileEpoch:0,modelEpoch:0,model:'adapted',task:'complete',context:[],text:'I need a p',slots:[],memory:[],limit:1,deadlineMs:3000,candidates:[]};
 const post=(overrides={},request=r,signal)=>fetch(origin+'/api/propose',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-OwnWords-Session':config.token,...overrides},body:JSON.stringify(request),signal});
 const abort=new AbortController();
 const disconnected=new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>reject(Error('upstream still connected')),2000);
  mock.once('request',(_,res)=>{
   res.once('close',()=>{clearTimeout(timeout);resolve(!res.writableEnded);});
   abort.abort();
  });
 });
 await assert.rejects(post({},r,abort.signal),{name:'AbortError'});
 assert(await disconnected,'broker should abort upstream before response');
 assert.equal((await post({Origin:'https://example.com'})).status,403);assert.equal((await post({'X-OwnWords-Session':'bad'})).status,403);assert.equal((await post({}, {...r,memory:['Private']})).status,400);assert.equal((await post({}, {...r,deadlineMs:1500})).status,400);
 const pending=post();await new Promise(r=>setTimeout(r,25));assert.equal((await post()).status,429);const result=await (await pending).json();assert(B.verifyResponse(r,result,artifact));assert.equal(result.proposals[0].text,'pencil');assert.equal((await fetch(origin+'/unknown')).status,404);console.log('Broker: origin, token, memory exclusion, deadline, single-flight, verified neural response, and route isolation passed.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{server.close();mock.close();});
