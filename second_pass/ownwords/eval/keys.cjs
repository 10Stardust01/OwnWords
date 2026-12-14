'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
const {performance}=require('node:perf_hooks');
const {tokens,reference}=require('./baseline.cjs');
const k=require('./keyboard.js');
const feed=JSON.parse(fs.readFileSync(path.join(__dirname,'.cache','feed.json'),'utf8'));
const data=feed.test;
const matched=reference(feed.train,true);
const dir=path.resolve(process.argv[2]||path.join(__dirname,'.cache','fresh'));
fs.mkdirSync(dir,{recursive:true});
const times={};
const methods={
  noContext:{mode:'static'},contextOnly:{mode:'adaptive',noMemory:true},
  calibrated:{mode:'adaptive'},reviewed:{mode:'adaptive',reviewed:true},cachedGain:{},
  cachedOne:{limit:1},cachedTwo:{limit:2},
  calibratedOne:{limit:1},calibratedTwo:{limit:2},calibratedGain:{},
  light:{scanCost:.05},focused:{scanCost:.1},sparse:{scanCost:.25},minimal:{scanCost:.5}
};
const rows=[],totals={},t0=performance.now();
for(const [id,lines] of Object.entries(data)){
  for(let i=1;i<lines.length;i++){
    const context=lines.slice(0,i),memory=context.filter((t,j)=>j%2===i%2);
    const history=context.map(tokens);
    const y=tokens(lines[i]);
    const rec={id,i,raw:lines[i]};
    for(const [mode,params] of Object.entries(methods)){
      const scans=[];
      let cost=1;
      for(let j=0;j<y.length;j++){
        const word=y[j],menus=[],left=y.slice(0,j).join(' ');
        let e=word.length;
        for(let t=0;t<word.length-1;t++){
          const prefix=word.slice(0,t);
          const begin=performance.now();
          let menu=mode.startsWith('cached') ? matched(prefix,y.slice(0,j),history,true).slice(0,params.limit||3)
                        : k.complete({context,memory:params.noMemory?[]:memory,left,prefix,limit:3,...params});
          if(mode.startsWith('calibrated')&&mode!=='calibrated')menu=menu.filter(w=>w.length>t+1);
          (times[mode]??=[]).push(performance.now()-begin);
          menus.push(menu);
          if(menu.some(v=>v.toLowerCase()===word)){
            e=t+1;break;
          }
        }
        cost+=e;
        scans.push(menus);
      }
      totals[mode]=(totals[mode]||0)+cost;
      rec[mode]=scans;
    }
    rows.push(rec);
  }
}
const timing={node:process.version,totalMs:performance.now()-t0,peakRSSKiB:process.resourceUsage().maxRSS,files:{}};
for(const f of ['keys.cjs','keyboard.js','calibration.js','fit.cjs','baseline.cjs','../model/weights.js','prepare.py']){
  timing.files[f]=crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,f))).digest('hex');
}
for(const [key,t] of Object.entries(times)){
  t.sort((a,b)=>a-b);
  timing[key]={calls:t.length,totalMs:t.reduce((a,b)=>a+b,0),medianMs:t[Math.floor(t.length/2)],p95Ms:t[Math.floor(t.length*.95)]};
}
fs.writeFileSync(path.join(dir,'keyboard.jsonl.gz'),zlib.gzipSync(Buffer.from(rows.map(x=>JSON.stringify(x)+'\n').join(''))));
fs.writeFileSync(path.join(dir,'keytimes.json'),JSON.stringify(timing,null,2)+'\n');
console.log(totals,timing);
