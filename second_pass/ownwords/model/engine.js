/* OwnWords offline count model. No network, storage, or UI dependencies. */
(function (g, load) {
  if (typeof module !== "undefined" && module.exports) module.exports = load(require("./weights.js"));
  else g.OwnWords = load(g.OwnWordsWeights);
})(globalThis, function (W) {
  "use strict";
  if (!W || W.version !== 1) throw new Error("Load model/weights.js before model/engine.js");
  const {vocab: V, counts: N} = W, K = V.length;
  const ids = new Map(V.map((w,i) => [w,i]));
  const words = s => String(s ?? "").match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{M}\p{N}]+)*/gu) || [];
  const canon = s => String(s ?? "").normalize("NFC").toLowerCase().replace(/’/g,"'");
  const capital = s => s.slice(0,1).toUpperCase()+s.slice(1);
  const countLimit=(limit) => Math.max(0,Math.min(12, Number.isFinite(limit) ? Math.floor(limit) : 3));
  const arr = a => typeof a === "string" ? [a] : Array.isArray(a) ? a : [];
  const ln = Math.log;
  const prefix = new Map();
  for(let i=1; i<K; i++) {
    const w=V[i];
    for(let j=0; j<=w.length; j++){
      const head=w.slice(0,j);
      if(!prefix.has(head)) prefix.set(head,[]);
      prefix.get(head).push(i);
    }
  }
  // Two sentence boundaries allow identical forward and reverse estimates.
  function model(rev) {
    const big = Array.from({length:K},()=>new Map()), tri = new Map();
    const preds=new Float64Array(K);
    const t=W.triples;
    for(let i=0;i<t.length;i+=4){
      const u=t[i+(rev?2:0)], v=t[i+1], w=t[i+(rev?0:2)], n=t[i+3];
      if(v===0 && w===0) continue;
      const key=u*K+v;
      if(!tri.has(key)) tri.set(key,new Map());
      tri.get(key).set(w,n);
      big[v].set(w,(big[v].get(w)||0)+n);
    }
    let edges=0;
    for(const m of big){
      for(const w of m.keys()){preds[w]++; edges++}
    }
    const base=N.map((n,i)=>.42*preds[i]/edges + .58*n/(W.words+W.utterances));
    const backs=big.map((m,i)=>.74*m.size/N[i]);
    const tops=big.map(m=>[...m.keys()].sort((a,b)=>m.get(b)-m.get(a)||a-b));
    const gram=(u,v)=>u<0||v<0?null:tri.get(u*K+v);
    const context=(u,v)=>{
      let pair=v<0?null:big[v], denom=v<0?1:N[v], scale=v<0?1:backs[v];
      let triple=gram(u,v), z=triple?(u===0&&v===0?W.utterances:big[u].get(v)):1;
      let lower=triple?.size ? .82*triple.size/z : 1;
      return w=>{
        if(w<0) return .000001;
        const b=pair?.get(w), c=triple?.get(w);
        const p=(b?(b-.74)/denom:0)+scale*base[w];
        return (c?(c-.82)/z:0)+lower*p;
      };
    };
    return {base,context,tops,gram};
  }
  const fwd=model(false), back=model(true);
  function setup(o){
    const personal=o.mode!=="static" && o.mode!=="frequency";
    const recent=personal?arr(o.context).slice(-8):[];
    const saved=personal?arr(o.memory).slice(-100):[];
    const cache=new Map(), forms=new Map(), special=new Map(), remembered=[];
    const key=id=>id>=0?V[id]:special.get(id);
    const unknown=new Map();
    function index(w) {
      if(ids.has(w))return ids.get(w);
      if(!unknown.has(w)){const i=-1-unknown.size;unknown.set(w,i);special.set(i,w)}
      return unknown.get(w);
    }
    function accumulate(seq,explicit){
      for(let j=0;j<seq.length;j++){
        const text=seq[j];
        if(typeof text!=="string")continue;
        const age=seq.length-1-j;
        const tokens=words(text);
        const row=tokens.map(t=>index(canon(t)));
        if(explicit&&row.length)remembered.push({row,text,tokens,age});
        for(let p=0;p<row.length;p++){
          const i=row[p];
          const rare=i<0||N[i]<=25;
          const v=(explicit?.065:.045)*(rare?1:.40)/(1+age*(explicit?.48:.8));
          cache.set(i,Math.min(.19,(cache.get(i)||0)+v));
          if(i<0||explicit) forms.set(i,tokens[p]);
        }
      }
    }
    accumulate(recent,false);accumulate(saved,true);
    const spell=(id,j)=>{
      let w=forms.get(id) || W.caps[id] || key(id);
      if(!forms.has(id)){
        if(/^i($|')/.test(w))w=capital(w);
        if(j===0)w=capital(w);
      }
      return w;
    };
    return {key,index,cache,spell,remembered};
  }
  function blocked(a) {
    const items=a instanceof Set?[...a]:arr(a);
    return new Set(items.map(w=>canon(words(w).join(" "))));
  }
  function complete(o={}){
    const limit=countLimit(o.limit);
    if(!limit)return [];
    const pre=canon(o.prefix),left=(Array.isArray(o.left)?o.left:words(o.left)).map(canon);
    const {cache,index,key,spell,remembered}=setup(o);
    const u=left.length<2?0:index(left.at(-2)), v=left.length<1?0:index(left.at(-1));
    const scores=fwd.context(u,v);
    const deny=blocked(o.rejected);
    // Explicitly accepted continuations have higher priority than generally recent words.
    const follow=new Map();
    for(const r of remembered){
      for(let j=0;j<r.row.length;j++){
        if((j===0?0:r.row[j-1])!==v)continue;
        const two=left.length>=2 && j>=2 && r.row[j-2]===u;
        const w=r.row[j],boost=(two?.95:v===0?.38:.28)/(1+.8*r.age);
        follow.set(w,Math.max(follow.get(w)||0,boost));
      }
    }
    const candidate=new Set((prefix.get(pre)||[]).slice(0,72));
    const seen=fwd.tops[v]||[];
    for(const i of seen)if(key(i).startsWith(pre))candidate.add(i);
    for(const i of cache.keys())if(key(i).startsWith(pre))candidate.add(i);
    const list=[];
    for(const i of candidate){
      const w=key(i);
      if(!w||deny.has(w))continue;
      let p=o.mode==="frequency"?(N[i]||0):scores(i)+(cache.get(i)||0);
      if(o.ranking!=="likelihood"&&o.mode!=="likelihood"&&o.mode!=="frequency")
        p*=Math.pow(Math.max(.35,w.length-pre.length-1),.48);
      p+=follow.get(i)||0;
      list.push([p,i]);
    }
    return list.sort((a,b)=>b[0]-a[0]||a[1]-b[1]).slice(0,limit).map(([p,i])=>{
      const w=spell(i,left.length);
      return pre && o.prefix!==pre && w.toLowerCase().startsWith(pre) ? o.prefix+w.slice(pre.length):w;
    });
  }
  function suggest(o={}){
    const limit=countLimit(o.limit);
    const cue=(Array.isArray(o.cue)?o.cue:Array.from(String(o.cue??"").replace(/\s/g,""))).map(canon);
    const n=cue.length;
    if(!n||n>96||!limit||cue.some(c=>!c||c!==canon(words(c).join(""))))return [];
    const {cache,remembered,spell,index,key}=setup(o);
    const freq=o.mode==="frequency", effort=!freq&&o.mode!=="likelihood"&&o.ranking!=="likelihood";
    const locks=o.locks||{}, banned=cue.map((_,j)=>blocked(o.rejected?.[j]));
    const valid=(i,j)=>i!==0&&key(i).startsWith(cue[j])&&!banned[j].has(key(i));
    const fixed=cue.map((_,j)=>{
      const s=locks[j];
      if(s==null||s==="")return null;
      if(typeof s!=="string"||words(s).length!==1)return 0;
      return index(canon(words(s)[0]));
    });
    if(Object.keys(locks).some(k=>locks[k] && (!Number.isInteger(+k)||+k<0||+k>=n)))return [];
    if(fixed.some((i,j)=>i!==null&&!valid(i,j)))return [];
    const local=cue.map((c,j)=>{
      if(fixed[j]!==null)return [fixed[j]];
      const choices=new Set();
      for(const i of prefix.get(c)||[]){
        if(valid(i,j))choices.add(i);
        if(choices.size===18)break;
      }
      for(const i of cache.keys())if(valid(i,j))choices.add(i);
      const anchor=j===n-1 ? 0 : fixed[j+1];
      if(!freq&&anchor!=null) {
        let added=0;
        for(const i of back.tops[anchor]||[])if(valid(i,j)){
          choices.add(i);
          if(++added===9)break;
        }
      }
      return [...choices];
    });
    if(local.some(v=>!v.length))return [];
    let beam=[{row:[],v:0,u:0,value:0}];
    const size=freq?12:24;
    for(let j=0;j<n;j++) {
      const next=[];
      for(const item of beam){
        const {row,u,v,value}=item;
        const pool=local[j];
        const evalP=fwd.context(u,v);
        const candidates=new Set(pool);
        if(fixed[j]===null&&!freq){
          let used=0;
          for(const i of fwd.tops[v]||[])if(valid(i,j)){
            candidates.add(i);if(++used>=12)break;
          }
          const exact=fwd.gram(u,v);
          if(exact)for(const i of exact.keys())if(valid(i,j))candidates.add(i);
        }
        for(const i of candidates){
          const p=freq?N[i]||.001:evalP(i)+(cache.get(i)||0);
          let score=value+ln(p);
          // One-step lookahead for an explicitly retained right neighbor or sentence end.
          let look=0;
          if(!freq){
            const w=j===n-1?0:fixed[j+1];
            if(w!=null)look=ln(fwd.context(v,i)(w));
            if(i===v) score-=2.1;
          }
          next.push({value:score,priority:score+look,u:v,v:i,parent:row});
        }
      }
      next.sort((a,b)=>b.priority-a.priority||a.v-b.v);
      beam=next.slice(0,size);
      for(const item of beam)item.row=item.parent.concat(item.v);
    }
    for(const item of beam){
      if(!freq){
        let reverse=0,u=0,v=0;
        for(let j=n-1;j>=-1;j--){
          const i=j<0?0:item.row[j];
          reverse+=ln(back.context(u,v)(i)+(cache.get(i)||0));
          u=v;v=i;
        }
        item.value=.67*item.priority+.33*reverse;
      }
    }
    beam.sort((a,b)=>b.value-a.value);
    let peak=beam[0].value;
    const recalled=new Map();
    for(const r of remembered){
      if(r.row.length!==n||!r.row.every((i,j)=>valid(i,j)&&(fixed[j]===null||fixed[j]===i)))continue;
      recalled.set(r.row.join(","),r);
    }
    if(recalled.size){
      beam=beam.filter(b=>!recalled.has(b.row.join(",")));
      // Map updates preserve insertion order, even when newer spelling wins.
      const last=Math.min(...Array.from(recalled.values(),r=>r.age));
      for(const r of recalled.values())beam.push({row:r.row,recalled:r,value:peak+3.5-1.8*ln(1+r.age-last)-.20*ln(1+r.age)});
      beam.sort((a,b)=>b.value-a.value);
      peak=beam[0].value;
    }
    beam=beam.slice(0,24);
    const temp=freq?1:1.3;
    const prob=beam.map(b=>Math.exp(Math.max(-80,(b.value-peak)/temp)));
    const picks=[];
    if(!effort||beam.length<=1){
      for(let i=0;i<Math.min(limit,beam.length);i++)picks.push(i);
    }else{
      // Approximate posterior over complete feasible drafts. Greedy weighted coverage.
      const afford=beam.map(b=>b.row.map((i,j)=>2+Math.max(0,key(i).length-cue[j].length)));
      const gains=beam.map(b=>beam.map((y,k)=>{
        let value=0;
        for(let j=0;j<n;j++)if(b.row[j]===y.row[j])value+=afford[k][j];
        return value;
      }));
      const best=new Float64Array(beam.length);
      while(picks.length<Math.min(limit,beam.length)){
        let winner=-1,high=-1;
        for(let i=0;i<beam.length;i++){
          if(picks.includes(i))continue;
          let gain=0;
          for(let j=0;j<beam.length;j++)gain+=prob[j]*Math.max(0,gains[i][j]-best[j]);
          if(gain>high){winner=i;high=gain}
        }
        picks.push(winner);
        for(let j=0;j<beam.length;j++)best[j]=Math.max(best[j],gains[winner][j]);
      }
    }
    const mass=picks.reduce((a,i)=>a+prob[i],0);
    return picks.map(i=>{
      const item=beam[i],r=item.recalled;
      const ws=item.row.map((x,j)=>fixed[j]!=null?locks[j]:r?r.tokens[j]:spell(x,j));
      const text=r&&r.tokens.every((s,j)=>s===ws[j])?r.text:ws.join(" ");
      return {words:ws,text,score:ln(prob[i]/mass),probability:prob[i]/mass,remembered:!!r};
    });
  }
  return Object.freeze({suggest,complete,tokenize:words,stats:Object.freeze({
    words:W.words,vocabulary:V.length-1,utterances:W.utterances,dialogues:W.dialogues,
    source:W.source,trigrams:W.triples.length/4})});
});
