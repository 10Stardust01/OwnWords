'use strict';
// Fitted policy iteration using only the 90 development dialogues reserved for selection.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const K=require('../eval/keyboard.js'),{tokens}=require('../eval/baseline.cjs'),T=require('../timing.js');
const data=JSON.parse(fs.readFileSync(path.join(__dirname,'../eval/.cache/feed.json'),'utf8'));
const examples=[];
for(const lines of Object.values(data.dev).slice(190))for(let i=1;i<lines.length;i++){
 const context=lines.slice(0,i),memory=context.filter((_,j)=>j%2===i%2);
 const y=tokens(lines[i]);
 y.forEach((w,j)=>{
  const env=K.environment({context,memory,left:y.slice(0,j)});
  examples.push([w,Array.from({length:w.length},(_,k)=>T.menu(env,w.slice(0,k)))]);
 });
}
function solve(A,b){
 for(let i=0;i<b.length;i++){
  const a=A[i][i];b[i]/=a;for(let j=i;j<b.length;j++)A[i][j]/=a;
  for(let k=0;k<b.length;k++)if(k!==i){
   const p=A[k][i];b[k]-=p*b[i];
   for(let j=i;j<b.length;j++)A[k][j]-=p*A[i][j];
  }
 }
 return b;
}
// Quasi-Poisson mean regression. The nonnegative reward can exceed one.
function fit(rows,init){
 const w=init.slice(),n=w.length;
 for(let step=0;step<9;step++){
  const g=w.map(v=>-8*v),H=w.map((_,i)=>{const row=new Float64Array(n);row[i]=8;return row});
  for(const [x,y] of rows){
   const mu=T.score(x,w);
   for(let i=0;i<n;i++){
    const xi=x[i];if(!xi)continue;
    g[i]+=xi*(y-mu);
    for(let j=0;j<=i;j++)H[i][j]+=xi*mu*x[j];
   }
  }
  for(let i=0;i<n;i++)for(let j=0;j<i;j++)H[j][i]=H[i][j];
  const delta=solve(H,g);
  for(let i=0;i<n;i++)w[i]+=delta[i]*.82;
  if(Math.max(...delta.map(Math.abs))<.00001)break;
 }
 return w;
}
const profiles={};
for(const price of [.05,.1,.25,.5,1]){
 let weights;
 for(let epoch=0;epoch<4;epoch++){
  const rows=[];
  // Start with the policy that waits until the literal word is complete.
  for(const [word,slates] of examples){
   if(!weights)slates.forEach(options=>options.forEach(c=>rows.push([c.x,c.w===word?c.s:0])));
   else T.replay(slates,word,{price,weights},(c,y)=>rows.push([c.x,y]));
  }
  weights=fit(rows,weights||rows[0][0].map((_,i)=>+(i===1||i===6)));
 }
 profiles[price]={price,weights:weights.map(v=>+v.toFixed(9))};
}
const text='/* Fitted continuation values. Derived from Vertanen Turk English development dialogues, CC BY 4.0. */\n'+
'(function(g,x){if(typeof module!=="undefined"&&module.exports)module.exports=x;else g.OwnWordsValues=x;})(globalThis,'+JSON.stringify(profiles)+');\n';
const file=path.join(__dirname,'values.js');
if(process.argv.includes('--verify'))assert.equal(fs.readFileSync(file,'utf8'),text);
else fs.writeFileSync(file,text);
console.log('Fitted',Object.keys(profiles),'from',examples.length,'development word trajectories.');
