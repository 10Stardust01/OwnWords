'use strict';
const assert=require('node:assert/strict');
const {fresh,historical,run,summary}=require('./paired.cjs');
const {prompt}=require('../inference/neural-reader.cjs');
(async()=>{
 const cases=fresh(30000);
 assert.equal(cases.length,96);
 assert.equal(new Set(cases.map(x=>x.group)).size,24);
 const old=historical(30000);
 assert.equal(old.cases.length+old.excluded.length,3888);
 assert(old.cases.length>3500);
 const cfg={base:{endpoint:'http://127.0.0.1:8001/v1/chat/completions',alias:'base',artifact:'a'.repeat(64)},adapted:{endpoint:'http://127.0.0.1:8002/v1/chat/completions',alias:'adapted',artifact:'b'.repeat(64)}};
 const lookup=new Map(cases.map(c=>[prompt(c.r),c.gold]));
 let calls=0;
 const rows=await run(cases,cfg,async(url,opt)=>{
  const body=JSON.parse(opt.body);calls++;
  assert.equal(body.n,1);assert.equal(body.temperature,0);
  assert(lookup.has(body.messages[0].content));
  const value=body.model==='base'?'invalid\nresponse':lookup.get(body.messages[0].content);
  return {ok:true,json:async()=>({model:body.model,choices:[{finish_reason:'stop',message:{role:'assistant',content:value}}]})};
 });
 assert.equal(calls,192);
 assert.equal(summary(rows).all.base.exact,0);
 assert.equal(summary(rows).all.base.rawInvalid,1);
 assert.equal(summary(rows).all.adapted.exact,1);
 assert.equal(summary(rows).all.pairedWins,96);
 console.log('96 synthetic cases, '+old.cases.length+' historical valid cases, '+old.excluded.length+' exclusions; mock paired transport/scoring passed, NOT model results.');
})().catch(e=>{console.error(e);process.exitCode=1;});
