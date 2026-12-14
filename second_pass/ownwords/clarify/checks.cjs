'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('./clarify.js'),W=require('../policy.js');
const choice=(a,b,p)=>({words:[a,'a',b],probability:p});
const top=[choice('Find','cake',.5),choice('Fill','cake',.25),choice('Fine','cup',.25)];
const r=W.start('Feed a cat.');
W.mark(r,2);
assert.equal(C.recommend(r,top),null);
W.mark(r,0);
const before=JSON.stringify([r,top]);
const x=C.recommend(r,top);
assert.equal(x.index,2);
assert(Math.abs(x.bits-0.8112781244591328)<1e-12);
assert.equal(JSON.stringify([r,top]),before);
assert.deepEqual(C.recommend(r,[...top,top[2]]),x);
assert.equal(C.recommend(r,[top[0],top[1]]),null);
assert.equal(C.recommend(r,Array(12).fill(top[0]).concat(top[2])),null);
assert.equal(C.recommend(r,[top[0],choice('Fit','cup',NaN)]),null);
assert.equal(C.recommend(r,[]),null);
assert.equal(C.recommend(r,[choice('Fill','coat',.5),choice('Fast','cup',.5)]).index,0);
assert.equal(C.recommend(r,[choice('F','cake',.5),choice('Fill','camp',.5)]).bits,1);
for(const hint of ['Fe','', 'Z']) {
  r.hints[0]=hint;
  assert.equal(C.recommend(r,top),null);
}
r.hints[0]='F';
const browser={};
vm.runInNewContext(fs.readFileSync(require.resolve('./clarify.js'),'utf8'),browser);
assert.equal(JSON.stringify(browser.Clarify.recommend(r,top)),JSON.stringify(x));
const example=W.start('Did you with the bad news first, or the good?');
W.mark(example,0);W.mark(example,2);
const requests=W.repairs(example,{limit:12,memory:[],context:[],mode:'adaptive'});
const pick=C.recommend(example,requests);
assert(pick && [0,2].includes(pick.index) && Number.isFinite(pick.bits));
assert.deepEqual(requests.slice(0,3).map(x=>x.text),
  W.repairs(example,{limit:3,memory:[],context:[],mode:'adaptive'}).map(x=>x.text));
console.log('Passed entropy, end of word, tie, deduplication, edited hints, browser and decoder checks.');
