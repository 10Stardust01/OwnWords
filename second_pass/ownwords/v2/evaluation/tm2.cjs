'use strict';
const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto'),os=require('os');
const F=require('./format-eval.cjs'),B=require('../core/bridge.cjs'),N=require('../inference/neural-reader.cjs');
const audit=require('./tm2-locked-fixture-audit.json'),lock=require('../release/selection.json');
const D='.local/ow2/tm2/',sha=x=>crypto.createHash('sha256').update(x).digest('hex');
function read(file,hash){const b=fs.readFileSync(file);assert.equal(sha(b),hash);return b.toString()}
function inputs(){
 const rows=JSON.parse(read(D+'fixture.json',audit.fixture_sha256));
 const m=JSON.parse(read(D+'manifest.json',audit.manifest_sha256));
 assert.equal(m.seed,audit.seed);assert.equal(m.fixture_sha256,audit.fixture_sha256);
 assert.equal(rows.length,1120);assert.equal(new Set(rows.map(x=>x.id)).size,1120);
 const groups=Map.groupBy(rows,f=>f.group);assert.equal(groups.size,280);
 for(const g of groups.values())assert.deepEqual(g.map(f=>f.task).sort(),['complete','initial','marked','prefix']);
 for(const g of Map.groupBy(rows,f=>f.tag+'/'+f.stratum).values())assert.equal(g.length,80);
 return rows;
}
function check(rows){
 const norm=s=>B.norm(s).replace(/\s+/g,' ').trim();
 const counts={};
 for(const arm of ['incumbent','word','mixed','reply']){
  const f='train-'+arm+'.jsonl';
  const src=arm==='incumbent'?read(os.homedir()+'/Documents/OwnWords-SFT-upload/train.jsonl',require('./tm2-prospective-lock-plan.json').source_materials_sha256.primary):read('.local/ow2/format1/'+f,require('../training/paired-format-manifest.json').files[f].sha256);
  const train=src.trim().split('\n').map(x=>JSON.parse(x)),p=new Set(train.map(x=>norm(x.prompt))),a=new Set(train.map(x=>norm(x.completion)));
  counts[arm]={prompt:rows.filter(x=>p.has(norm(x.prompt))).length,reply:rows.filter(x=>x.task==='initial'&&a.has(norm(x.reference))).length};
 }
 return counts;
}
function request(f){
 const comp=f.task==='complete',init=f.task==='initial',args=comp?JSON.parse(f.prompt.split('\n')[1]):null;
 const context=(comp?args.context:f.prompt.split('\n').slice(1).filter(l=>/^(Writer|Partner): /.test(l))).map(x=>x.replace(/^(Writer|Partner): /,''));
 const slots=comp?[]:f.initials.map((p,j)=>({id:String(j),lock:init||j===f.slot?null:B.tokens(f.draft)[j],prefix:!init&&j===f.slot?f.prefix:p,rejected:!init&&j===f.slot?[f.wrong]:[]}));
 const r={requestId:f.id,revision:0,modelEpoch:0,profileEpoch:0,model:'adapted',context,text:comp?args.left+args.prefix:init?'':f.draft,task:comp?'complete':init?'initial':'repair',slots,limit:1,candidates:[],memory:[],deadlineMs:3000};
 const strip=x=>x.replace(/(Writer|Partner): /g,'');
 assert(B.validRequest(r));assert(strip(N.prompt(r))===strip(f.prompt));assert(B.legalCandidate(r,f.reference));return r;
}
const artifacts={base:'89159591d56f5c229d17d2e3e6912e420a369446bcf97c5fea395387f6a187dd',incumbent:lock.gguf};
async function main(){
 const rows=inputs();console.log(check(rows));rows.forEach(request);
 assert.deepEqual(F.protocol,lock.evalProtocol);
 const jobs=rows.map(f=>({key:f.id,hash:sha(f.prompt),prompt:f.prompt}));
 if(process.argv[2]!=='--execute')return;
 for(const arm of Object.keys(artifacts))await require('./run-arc.cjs')(arm,async(rec,port,alias)=>{
  const path=D+arm+'.jsonl';assert.equal(artifacts[arm],rec.artifact);
  const header={arm,artifact:rec.artifact,plan:sha(JSON.stringify(jobs)),protocol:F.protocol};
  if(!fs.existsSync(path))fs.writeFileSync(path,JSON.stringify(header)+'\n',{flag:'wx'});
  const [h,...prior]=fs.readFileSync(path,'utf8').trim().split('\n').map(x=>JSON.parse(x));
  assert.deepEqual(h,header);prior.forEach((x,i)=>{assert.equal(x.key,jobs[i].key);assert.equal(x.hash,jobs[i].hash)});
  await F.collect(jobs.slice(prior.length),arm,rec.artifact,port,alias,(x,n)=>{
   fs.appendFileSync(path,JSON.stringify(x)+'\n');if(n%100===0)console.log(arm,n+prior.length);
  });
 });
}
module.exports={inputs,check,request,sha,D,artifacts};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
