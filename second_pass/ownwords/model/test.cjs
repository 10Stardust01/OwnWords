'use strict';
/** No DOM, no network or third-party dependencies. */
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const ow=require('./engine.js');
assert.equal(ow.stats.words,39367);
assert.equal(ow.stats.trigrams,31743);
assert.equal(ow.stats.dialogues,859);
assert.deepEqual(ow.tokenize("  I’m   holding 4 apples!"),["I’m","holding","4","apples"]);
const browser={};
for(const file of ['weights.js','engine.js'])
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,file),'utf8'),browser);
const canonical=word=>word.replace(/’/g,"'").toLowerCase();
const suggest=opts=>ow.suggest(opts);
const texts=opts=>suggest(opts).map(x=>x.text);
const cue='ily';
const duplicates=suggest({cue,memory:['I love you','I like you','I love you!']});
assert.equal(duplicates[0].text,'I love you!');
assert.ok(duplicates.every(v=>Number.isFinite(v.score)));
assert.deepEqual(texts({cue,mode:'static'}).slice(0,1),['I love you']);
assert.equal(texts({cue:'cyhm'})[0],'Can you help me');
assert.equal(texts({cue:'tysm'})[0],'Thank you so much');
assert.equal(texts({cue:'iwl'})[0],'I would like');
assert.deepEqual(texts({cue:'ilc',context:['Would you like tea or coffee?']})[0],'I like coffee');
assert.deepEqual(suggest({cue:''}),[]);
assert.deepEqual(suggest({cue:'ily',limit:0}),[]);
assert.deepEqual(suggest({cue:'ily',locks:{1:'wrong'}}),[]);
assert.deepEqual(suggest({cue:'ily',locks:{3:'wrong'}}),[]);
assert.deepEqual(suggest({cue:'ily',locks:{1:'two words'}}),[]);
assert.deepEqual(suggest({cue:['qxjq']}),[]);
assert.deepEqual(suggest({cue:'ily',locks:{1:'love'},rejected:{1:['LOVE!']}}),[]);
assert.deepEqual(suggest({cue:'icg',locks:{1:'can’t'},rejected:{1:["can't"]}}),[]);
assert.deepEqual(ow.complete({prefix:'qxbv'}),[]);
const before={cue:'iwc',memory:['I want coffee.']};
const after={...before,memory:[...before.memory,'I want chai!']};
assert.equal(texts(before)[0],'I want coffee.');
assert.equal(texts(after)[0],'I want chai!');
assert.equal(texts({...after,rejected:{2:['CHAI']}})[0],'I want coffee.');
assert.equal(texts({...after,mode:'static'})[0],texts({cue:'iwc'})[0]);
assert.equal(texts(before)[0],'I want coffee.');
assert.equal(ow.complete({left:'I want',prefix:'',memory:['I want lemongrass.']})[0],'lemongrass');
assert.ok(!ow.complete({left:'I want',prefix:'',memory:['I want lemongrass.'],rejected:['LEMONGRASS']}).includes('lemongrass'));
assert.ok(!ow.complete({left:'I want',prefix:''}).includes('lemongrass'));
assert.equal(texts({cue:['i','lo','you'],locks:{0:'i'}})[0],'i love you');
assert.deepEqual(texts({cue:'imy',locks:{0:'i',1:'miss',2:'Yóu'}}),['i miss Yóu']);
const exotic={cue:'my',memory:['Maëlle yodels!']};
assert.equal(texts(exotic)[0],'Maëlle yodels!');
assert.equal(texts({cue:'ily',memory:['I LOVE YOU!'],locks:{1:'love'}})[0],'I love YOU');
assert.ok(!ow.complete({prefix:'ca',rejected:["can’t"]}).some(w=>canonical(w)==="can't"));
assert.equal(JSON.stringify(browser.OwnWords.suggest(after)),JSON.stringify(suggest(after)));
assert.equal(JSON.stringify(browser.OwnWords.complete({left:"I",prefix:"w"})),
             JSON.stringify(ow.complete({left:"I",prefix:"w"})));
let examined=0;
for(const cue of ['ily','hay','tysm','icg','iam','iwc','iwtgh','cyhm','if','ccccc','ihghgh','tw','a','pc','imf','y'.repeat(49)]){
  const reference=suggest({cue,limit:12,mode:'likelihood'});
  assert.ok(reference.length>0 && reference.length<=12);
  const lock=reference[0].words[0];
  const deny=reference[0].words.at(-1);
  let opts={cue,limit:12,locks:{0:lock},rejected:cue.length>1?{[cue.length-1]:[deny]}:{}};
  for(const mode of ['frequency','static','likelihood','adaptive']){
    const out=suggest({...opts,mode});
    assert.ok(out.length<=12);
    assert.equal(new Set(out.map(s=>s.text.toLowerCase())).size,out.length);
    if(out.length)assert.ok(Math.abs(out.reduce((s,v)=>s+Math.exp(v.score),0)-1)<1e-9);
    for(const v of out){
      assert.ok(Number.isFinite(v.score));
      assert.equal(v.words.map(w=>canonical(w[0])).join(''),cue);
      assert.equal(v.words[0],lock);
      if(cue.length>1)assert.notEqual(canonical(v.words.at(-1)),canonical(deny));
      examined++;
    }
  }
}
console.log('OwnWords model tests passed, '+examined+' constrained proposals verified.');
