'use strict';
// Conventional keyboard reference, independent of the browser language model.
// Mirrors aac/memory.py with the cache strength selected on its development set.
const tokens = s => s.toLowerCase().replaceAll('’',"'").match(/[a-z0-9]+(?:'[a-z0-9]+)*/g) || [];
function top3(scores) {
  return [...scores].sort((a,b)=>b[1]-a[1] || (a[0]<b[0] ? -1 : a[0]>b[0] ? 1 : 0)).slice(0,3).map(x=>x[0]);
}
function reference(train,gainOnly=false) {
  const source = new Map();
  function add(path, word) {
    if (!source.has(path)) source.set(path,{count:0,values:new Map()});
    const group = source.get(path);
    group.count++;
    group.values.set(word,(group.values.get(word)||0)+1);
  }
  for (const dialog of Object.values(train)) for(const turn of dialog) {
    const ws = tokens(turn);
    ws.forEach((w,i)=>{
      add('',w);
      if (i>0) add(ws[i-1],w);
      if (i>1) add(ws[i-2]+' '+ws[i-1],w);
    });
  }
  const freq=source.get(''), index=new Map();
  for (const [w,f] of freq.values) {
    for (let i=0; i<=w.length;i++) {
      if(gainOnly && w.length<=i+1)continue;
      const p=w.slice(0,i);
      if(!index.has(p)) index.set(p,[]);
      index.get(p).push([w,f]);
    }
  }
  for(const [p,scores] of index) index.set(p,top3(scores));
  return function complete(prefix,left,history,cached=true) {
    const prev=left.length ? source.get(left.at(-1)) : null;
    const prev2=left.length>1 ? source.get(left.slice(-2).join(' ')) : null;
    const seen=new Map();
    if (cached) {
      for(let age=1;age<=history.length;age++) {
        for (const w of history.at(-age)) {
          if (w.length>=3 && !seen.has(w)) seen.set(w,0.03/age);
        }
      }
    }
    // Beyond these candidates context bonuses are zero. Further unigrams cannot win.
    const options=new Set(index.get(prefix)||[]);
    for(const entries of [prev?.values,prev2?.values,seen]) {
      if (entries) for(const w of entries.keys()) if(w.startsWith(prefix)) options.add(w);
    }
    function score(w) {
      let p=(freq.values.get(w)||0)/freq.count;
      for(const row of [prev,prev2]) {
        p=((row?.values.get(w)||0)+6*p)/((row?.count||0)+6);
      }
      return p+(seen.get(w)||0);
    }
    return top3([...options].filter(w=>!gainOnly||w.length>prefix.length+1).map(w=>[w,score(w)]));
  }
}
module.exports={reference,tokens};
