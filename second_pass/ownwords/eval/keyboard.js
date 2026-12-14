/* Additional completion layer for the OwnWords model. No host, storage or network access. */
(function (g,build){
  if(typeof module!=='undefined'&&module.exports){
    module.exports=build(require('../model/engine.js'),require('../model/weights.js'),require('./calibration.js'));
  }else g.OwnWordsKeyboard=build(g.OwnWords,g.OwnWordsWeights,g.OwnWordsCalibration);
})(globalThis,function(engine,W,fit){
  'use strict';
  const norm=w=>w.normalize('NFC').toLowerCase().replaceAll('’',"'");
  const vocab=W.vocab, K=vocab.length, ids=new Map(vocab.map((w,i)=>[w,i]));
  const gram=new Map(), prefix=new Map();
  function add(key,i,n){
    if(!gram.has(key))gram.set(key,{total:0,events:new Map()});
    const row=gram.get(key);
    row.total+=n;
    row.events.set(i,n+(row.events.get(i)||0));
  }
  // Forward token transitions from the same trained compact asset.
  for(let i=0;i<W.triples.length;i+=4){
    const a=W.triples[i],b=W.triples[i+1],c=W.triples[i+2],n=W.triples[i+3];
    if(c===0)continue;
    add(b,c,n);
    add(K+a*K+b,c,n);
  }
  for(let i=1;i<vocab.length;i++){
    for(let p=0;p<=vocab[i].length;p++){
      const k=vocab[i].slice(0,p);
      if(!prefix.has(k))prefix.set(k,[]);
      if(prefix.get(k).length<38)prefix.get(k).push(i);
    }
  }
  const array=a=>typeof a==='string'?[a]:Array.isArray(a)?a:[];
  function environment(o){
    const left=(Array.isArray(o.left)?o.left:engine.tokenize(o.left)).map(norm);
    const u=left.length>1?ids.get(left.at(-2)):0;
    const v=left.length?ids.get(left.at(-1)):0;
    const big=v===undefined?null:gram.get(v);
    const tri=u===undefined||v===undefined?null:gram.get(K+u*K+v);
    const forms=new Map(),ctx=new Map(),mem=new Map(),links=new Map();
    const adapt=o.mode!=='static'&&o.mode!=='frequency';
    function addHistory(a,d,self){
      const rows=array(a).slice(self?-100:-8);
      for(let i=0;i<rows.length;i++){
        const decay=1/(rows.length-i);
        const words=engine.tokenize(rows[i]);
        for(let j=0;j<words.length;j++){
          const word=norm(words[j]);
          if(!word)continue;
          if(self||!ids.has(word))forms.set(word,words[j]);
          d.set(word,decay);
          if(self && j>0 && norm(words[j-1])===left.at(-1))links.set(word,decay);
        }
      }
    }
    if(adapt){addHistory(o.context,ctx,false);addHistory(o.memory,mem,true);}
    const blocked=new Set(array(o.rejected instanceof Set?[...o.rejected]:o.rejected).map(x=>norm(engine.tokenize(x).join(' '))));
    const prev=new Set(left);
    return {left,forms,big,tri,ctx,mem,links,prev,blocked};
  }
  function candidates(env,raw){
    const pre=norm(raw);
    const {ctx,mem,links,prev,forms,blocked,big,tri,left}=env;
    const options=new Set((prefix.get(pre)||[]).map(i=>vocab[i]));
    for(const group of [big,tri])if(group)for(const i of group.events.keys()){
      const w=vocab[i];
      if(w.startsWith(pre))options.add(w);
    }
    for(const group of [ctx,mem,prev])for(const w of group.keys())if(w.startsWith(pre))options.add(w);
    const features=[];
    for(const word of options){
      if(blocked.has(word))continue;
      const i=ids.get(word);
      const f=W.counts[i]||0,b=big?.events.get(i)||0,t=tri?.events.get(i)||0;
      const rare=f<=25;
      const n=word.length-pre.length;
      const x=[
        Math.log1p(f)/5,Math.log1p(b)/3,Math.log1p(t)/2,Number(b>0),Number(t>0),
        Number(left.length===0)*Math.log1p(b)/3,Number(prev.has(word)),
        ctx.get(word)||0,mem.get(word)||0,rare?(ctx.get(word)||0):0,rare?(mem.get(word)||0):0,
        Math.min(10,word.length)/10,Number(pre.length>0)*(ctx.get(word)||0),
        Number(pre.length>0)*(mem.get(word)||0),Number(i===undefined),links.get(word)||0
      ];
      let text=forms.get(word)||W.caps[i]||word;
      if(!forms.has(word)&&(!left.length || /^i($|')/.test(word)))text=text.charAt(0).toUpperCase()+text.slice(1);
      if(raw&&raw!==pre)text=raw+text.slice(raw.length);
      features.push({word,text,x,n});
    }
    return features;
  }
  function dot(x,w){
    let sum=0;
    for(let j=0;j<w.length;j++)sum+=w[j]*x[j];
    return sum;
  }
  function ranked(options,coef,alpha){
    // The minimum remaining saving is one action. A final letter on its own
    // cannot be cheaper than a tap and belongs behind viable completions.
    return options.map(o=>({o,s:dot(o.x,coef)+alpha*Math.log(Math.max(1,o.n-1))
      -(o.n<=1?1000:0)}))
      .sort((a,b)=>b.s-a.s||(a.o.word<b.o.word?-1:a.o.word>b.o.word?1:0)).map(a=>a.o);
  }
  function usefulness(options,coef,alpha){
    const sorted=ranked(options.filter(o=>o.n>=2),coef,alpha);
    const mass=sorted.map(o=>Math.exp(dot(o.x,coef)));
    const normalizer=mass.reduce((s,p)=>s+p,0)||1;
    return sorted.filter(o=>o.n>=2).map((o,j)=>({
      item:o,probability:mass[j]/normalizer,saving:o.n-1
    }));
  }
  function pickProfile(price){
    if(!fit.review||!(price>0))return null;
    return fit.review.reduce((a,b)=>Math.abs(price-b.price)<Math.abs(price-a.price)?b:a);
  }
  function complete(o={}){
    if(o.mode==='frequency')return engine.complete(o);
    const limit=Number.isFinite(o.limit)?Math.max(0,Math.min(12,Math.floor(o.limit))):3;
    if(!limit)return [];
    const env=environment(o),raw=String(o.prefix||'');
    const profile=pickProfile(o.scanCost);
    const coef=fit.coefficients;
    const alpha=o.ranking==='likelihood'?0:fit.lengthExponent;
    const starts=o.reviewed===true?0:raw.length;
    let offered=[];
    for(let k=starts;k<=raw.length;k++){
      const options=candidates(env,raw.slice(0,k));
      if(profile&&profile.price>0){
        offered=usefulness(options,coef,alpha).slice(0,limit)
                .filter(v=>v.probability*Math.pow(v.saving,profile.power)>=profile.cutoff)
                .map(v=>v.item);
      }else offered=ranked(options,coef,alpha).slice(0,limit);
      // This is an explicit profile assumption. No previous menu is implicitly
      // treated as declined in standard operation.
      if(k<raw.length)for(const item of offered)env.blocked.add(item.word);
    }
    return offered.map(o=>o.text);
  }
  return Object.freeze({complete,environment,candidates,dot,ranked,usefulness});
});
