/* Local decision to offer a word now or wait. Per-message learning uses sums only. */
(function(g,build){
 if(typeof module==='object'&&module.exports) module.exports=build(require('./eval/keyboard.js'),require('./eval/calibration.js'),require('./model/engine.js'));
 else g.Timing=build(g.OwnWordsKeyboard,g.OwnWordsCalibration,g.OwnWords);
})(globalThis,function(K,fit,M){
 'use strict';
 const score=(row,weights)=>Math.exp(Math.min(2.4,K.dot(row,weights)));
 function menu(env,prefix){
  const pool=K.usefulness(K.candidates(env,prefix),fit.coefficients,fit.lengthExponent);
  const k=prefix.length;
  return pool.slice(0,3).map(({item,probability,saving},rank)=>{
   const a=item.x,log=Math.log, p=probability;
   // Features depend only on the prefix, dialogue, fitted candidate model and rank.
   const x=[1,log(p+.00001),p,+!k,+(k===1),Math.min(k,5),log(saving),+(saving===1),
    log(1+pool.length),rank,...a.slice(0,11),...a.slice(14),+(pool.length===1),
    Math.min(k,3)*log(p+.00001),+!k*log(saving),+!k*p];
   return {w:item.word,text:item.text,x,p,s:saving};
  });
 }
 function factor(pair){
  const [actual=0,expected=0]=pair||[];
  return Math.min(1.65,Math.max(.50,(8+actual)/(8+expected)));
 }
 function choose(items,profile,stats={}){
   if(!profile||!profile.price)return items;
   return items.filter(c=>score(c.x,profile.weights)*factor(stats[c.x[3]?'start':'inside'])>profile.price);
 }
 function complete(o,profile,stats){
   const env=K.environment(o);
   return choose(menu(env,o.prefix||''),profile,stats).map(c=>c.text);
 }
 // Counterfactual return given the later policy. No interaction text survives this update.
 function replay(slates,word,profile,visit){
   let remaining=0;
   for(let j=slates.length-1;j>=0;j--){
     const candidates=slates[j], shown=choose(candidates,profile);
     for(const c of candidates)visit(c,c.w===word?remaining:0,j);
     remaining=profile.price*shown.length+1+(shown.some(c=>c.w===word)?0:remaining);
   }
   return remaining;
 }
 function update(stats,totals){
   const next={};
   for(const key of ['start','inside']){
     const prior=stats[key]||[0,0],cur=totals[key]||[0,0];
     next[key]=prior.map((x,i)=>.85*x+cur[i]);
   }
   return next;
 }
 function observe(totals,c,gain,profile,j){
   const pair=totals[j?'inside':'start']??=[0,0];
   pair[0]+=gain;pair[1]+=score(c.x,profile.weights);
 }
 function learn(stats,text,o,profile){
   if(!profile?.price)return stats;
   const words=M.tokenize(text).map(t=>t.toLowerCase().replaceAll('’',"'"));
   const totals={};
   for(let i=0;i<Math.min(32,words.length);i++){
    const w=words[i];if(!/^[a-z0-9']{1,24}$/.test(w))continue;
    const env=K.environment({...o,left:words.slice(0,i)});
    const slates=Array.from({length:w.length},(_,j)=>menu(env,w.slice(0,j)));
    replay(slates,w,profile,(c,gain,j)=>observe(totals,c,gain,profile,j));
   }
   return update(stats,totals);
 }
 return Object.freeze({menu,choose,complete,learn,replay,observe,update,factor,score});
});
