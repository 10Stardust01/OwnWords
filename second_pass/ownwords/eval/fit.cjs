'use strict';
const fs=require('node:fs'),path=require('node:path');
const model=require('./keyboard.js'),{tokens}=require('./baseline.cjs');
const data=JSON.parse(fs.readFileSync(path.join(__dirname,'.cache','feed.json'),'utf8')).dev;
const groups=Object.entries(data);
const fitGroups=groups.slice(0,190),selectGroups=groups.slice(190);
const examples=[];
function list(dialogues,fn){
  for(const [key,dialogue] of dialogues)for(let i=1;i<dialogue.length;i++){
    const context=dialogue.slice(0,i),memory=context.filter((v,j)=>i%2===j%2);
    const y=tokens(dialogue[i]);
    for(let j=0;j<y.length;j++){
      const t=y[j],env=model.environment({context,memory,left:y.slice(0,j)});
      const states=[];
      for(let k=0;k<t.length-1;k++)states.push(model.candidates(env,t.slice(0,k)).filter(o=>o.n>1));
      fn(t,states);
    }
  }
}
list(fitGroups,(t,states)=>{
  for(const options of states){
    const chosen=options.find(k=>k.word===t);
    if(chosen&&options.length>3)examples.push([chosen.x,options.map(k=>k.x)]);
  }
});
let rng=500;
const theta=examples[0][0].map(()=>0);
const averaged=theta.slice();
let steps=0;
for(let epoch=0;epoch<6;epoch++){
  for(let i=examples.length-1;i>0;i--){
    rng=(Math.imul(rng,1664525)+1013904223)>>>0;
    const j=rng%(i+1);[examples[i],examples[j]]=[examples[j],examples[i]];
  }
  for(const [gold,opts] of examples){
    const mass=opts.map(x=>Math.exp(model.dot(x,theta))),z=mass.reduce((a,b)=>a+b,0);
    const grad=gold.slice();
    for(let i=0;i<opts.length;i++){
      const p=mass[i]/z,x=opts[i];
      for(let j=0;j<grad.length;j++)grad[j]-=p*x[j];
    }
    for(let j=0;j<theta.length;j++){
      theta[j]+=0.09/(epoch+1)*(grad[j]-.0005*theta[j]);
      if(epoch>=4)averaged[j]+=theta[j];
    }
    if(epoch>=4)steps++;
  }
}
const coef=averaged.map(v=>Number((v/steps).toFixed(9)));
const costs=[0,.1,.25,.5,.75,1,1.5].map(exponent=>({exponent,actions:0}));
const replay=[];
list(selectGroups,(t,states)=>{
  replay.push({t,states});
  for(const trial of costs){
    let cost=t.length;
    for(let i=0;i<states.length;i++){
      const menu=model.ranked(states[i],coef,trial.exponent).slice(0,3);
      if(menu.some(w=>w.word===t)){cost=i+1;break}
    }
    trial.actions+=cost;
  }
});
const lengthExponent=costs.reduce((x,y)=>x.actions<=y.actions?x:y).exponent;
// A writer pays for every option exposed, including candidates dismissed
// before an exact match. Simulate the WHOLE trajectory, since withholding a
// candidate now can expose more menus at later keystrokes.
const trials=[];
const opportunities=replay.map(({t,states})=>({
  t,menus:states.map(s=>model.usefulness(s,coef,lengthExponent).slice(0,3))
}));
for(const power of [0,.5,1])for(const cutoff of [0,.005,.01,.015,.02,.03,.04,.05,.06,.08,.10,.12,.15,.2,.25,.3,.4,.5,.6,.7,.8,.9,1,1.5,2,4,100]){
  let actions=0,seen=0;
  for(const {t,menus} of opportunities){
    let cost=t.length;
    for(let j=0;j<menus.length;j++){
      let matched=false;
      for(const c of menus[j])if(c.probability*Math.pow(c.saving,power)>=cutoff){
        seen++;
        if(c.item.word===t)matched=true;
      }
      if(matched){cost=j+1;break}
    }
    actions+=cost;
  }
  trials.push({power,cutoff,actions,seen});
}
const review=[0,.05,.10,.25,.5,1].map(price=>{
  const cost=t=>t.actions+price*t.seen;
  const best=trials.reduce((a,b)=>cost(a)<=cost(b)?a:b);
  return {...best,price};
});
const record={coefficients:coef,lengthExponent,trainingDialogues:fitGroups.length,selectionDialogues:selectGroups.length,
  fitExamples:examples.length,selectionCosts:costs,review};
const js='/* Conditional word ranker. Keith Vertanen, Multilingual Turk original English dev split. CC BY 4.0. */\n'+
'(function(g,x){if(typeof module!=="undefined"&&module.exports)module.exports=x;else g.OwnWordsCalibration=x;})(globalThis,'+
JSON.stringify(record)+');\n';
const name=path.join(__dirname,'calibration.js');
if(process.argv.includes('--verify'))require('node:assert/strict').equal(fs.readFileSync(name,'utf8'),js);
else fs.writeFileSync(name,js);
console.log(record);
