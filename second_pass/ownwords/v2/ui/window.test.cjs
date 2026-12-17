'use strict';
const assert=require('node:assert/strict');
const {createController}=require('../core/controller.cjs');
const {createWindow}=require('./window.cjs');
const B=require('../core/bridge.cjs'),A=require('../core/arbitrate.cjs');
const local='a'.repeat(64),remote='b'.repeat(64);
function response(r,text,artifactSha256=remote){
 return {...Object.fromEntries(B.ticketKeys.map(k=>[k,r[k]])),artifactSha256,
 status:text?'ok':'abstain',proposals:text?[{candidateId:'one',text,logScore:null}]:[],preference:null,elapsedMs:1};
}
function fixture(scan=0){
 let now=0,id=0,due,locked=false;
 const C=createController({artifact:local,clock:()=>now,idFactory:()=>String(++id)});
 const calls=[],W=createWindow({C,ready:()=>true,locked:()=>locked,
  render:(r,source)=>calls.push({r,source}),clear:()=>{},wait:(cb,ms)=>{due=()=>{now+=ms;cb()}}});
 C.editLiteral('I need a p');
 const r=C.beginBackground(remote);
 function open(word='paper',requested=false){
  const q=C.request({limit:1});
  W.open(q,response(q,word,local),scan,.25,0,requested);
  return due;
 }
 function arrive(){const ok=C.stageBackground(r.requestId,response(r,'pencil'));W.arrive();return ok;}
 return {C,W,calls,r,open,arrive,lock:value=>locked=value,advance:t=>now+=t};
}
assert.deepEqual([0,750,1250,2000,3000].map(A.windowMs),[120,525,875,1100,1100]);
{
 const f=fixture();f.open('paper',true);
 f.W.settled(f.r.revision-1);assert.equal(f.calls.length,0);
 f.W.settled(f.r.revision);assert.equal(f.calls[0].source,'Local');
 f.arrive();assert.equal(f.calls.length,1);
 const g=fixture(),q=g.C.request({limit:1});let count=0;
 g.W.open(q,response(q,null,local),0,.25,0,true,()=>count++);
 g.W.settled(q.revision);g.W.settled(q.revision);assert.equal(count,1);
}
{
 const C=createController({artifact:local});
 function mark(text,prefix){
  const words=B.tokens(text);
  C.edit(text,{task:'repair',slots:words.map((w,i)=>({id:String(i),lock:i===1?null:w,prefix:i===1?prefix:w[0],rejected:i===1?[w]:[]}))});
  return C.snapshot().revision;
 }
 const before='Call  Karen, please!',after='Call  Kávita, please!';
 const old=mark(before,'K');const current=mark(before,'Kávita');
 const lease=C.beginBackground(remote);
 assert(!C.ownSpelling(old));assert(C.ownSpelling(current));
 assert.equal(C.snapshot().text,after);assert.equal(C.snapshot().display,null);
 assert(!C.stageBackground(lease.requestId,response(lease,'Call  Kávital, please!')));
 assert.deepEqual(C.repairBans(after,1),['Karen']);
 assert(!C.ownSpelling(mark(after,'karen')));
 assert(C.ownSpelling(mark(after,"K'Lee")));
 assert.equal(C.snapshot().text,"Call  K'Lee, please!");
 C.openReview();assert(!C.ownSpelling(C.snapshot().revision));
}
for(const scan of [0,1250]){
 const f=fixture(scan);
 f.open()();const old=f.calls[0].r;assert(f.arrive());
 assert(f.C.recheck());f.open('paper',true)();
 assert.equal(f.calls[1].source,'Neural');
 assert(!f.C.accept('one',old.requestId,old.revision));
 assert.equal(f.C.snapshot().text,'I need a p');
 f.C.openReview();assert(!f.C.recheck());
 const g=fixture(scan);g.open()();assert(g.C.recheck());
 g.open('paper',true);g.arrive();assert.equal(g.calls[1].source,'Neural');
 g.C.profile(['Private']);assert(!g.C.recheck());
}
{
 const {C,W,open,arrive,calls,r}=fixture();
 const tick=open();tick();assert(arrive());assert(!arrive());
 assert.equal(C.snapshot().offers[0].text,'paper');
 assert(!C.takePending(r.revision,false));
 C.editLiteral('I need a pe',{appendBackground:true});
 const next=open('pear');tick();W.arrive();assert.equal(calls.length,1);
 next();assert.deepEqual(calls.map(c=>c.source),['Local','Neural']);
 assert(!C.accept('one',calls[0].r.requestId,r.revision));
 const q=calls[1].r;
 assert(C.accept('neural-1',q.requestId,q.revision));
 assert.equal(C.snapshot().text,'I need a pencil');assert.equal(C.snapshot().display,null);
}
for(const scan of [0,1250]){
 const f=fixture(scan);f.arrive();f.open()();assert.equal(f.calls[0].source,'Neural');
 const g=fixture(scan);g.open(null)();g.arrive();assert.equal(g.calls.length,scan?0:1);
 const h=fixture(scan);h.lock(true);h.open()();h.arrive();assert.equal(h.calls.length,0);
 h.lock(false);assert(h.C.pending());assert.equal(h.calls.length,0);
}
for(const reset of [
 f=>f.advance(3001), f=>f.C.editLiteral('I need a pr',{appendBackground:true}),
 f=>f.C.editLiteral('I need a pe'), f=>f.C.openReview(),f=>f.C.profile(['Session only']),
 f=>f.C.context(['New context']), f=>f.C.invalidate(), f=>f.C.nextMessage(),f=>f.C.changeModel('base',local)
]){
 const f=fixture();const tick=f.open(null);f.arrive();reset(f);tick();
 assert(!f.C.pending());assert.equal(f.calls.length,0);
}
{
 const {C,r}=fixture();
 assert(!C.stageBackground(r.requestId,response(r,'pencil',local)));
 assert(!C.pending());
 assert.equal(A.choose(r,'paper','pencil',{price:1}),'paper');
 assert.equal(A.choose(r,'paper','pencil',{quality:{complete:[.9,.3]}}),'paper');
 assert.equal(A.choose(r,null,'pencil',{age:3001}),null);
 assert.equal(A.choose(r,null,'pencil',{price:.5,scanMs:1250}),null);
 assert.equal(A.choose(r,null,'pencil',{price:.5}),'pencil');
}
// Exercise the actual F8 adapter with a fake DOM and a controllable scan tick.
{
 class El{
  isConnected=true;value='750';textContent='test';
  addEventListener(k,fn){this[k]=fn}
  setAttribute(k,v){this[k]=v}
  getAttribute(k){return this[k]}
  removeAttribute(k){delete this[k]}
  getBoundingClientRect(){return {top:0,bottom:20}}
  getClientRects(){return [1]}
  closest(){return null}
 }
 const doc=new El(),toggle=new El(),group=new El();
 let button=new El(),time=0,rev=0,count=0,step;
 const win=Object.assign(new El(),{HTMLElement:El,innerHeight:100,setInterval:fn=>{step=fn},clearInterval:()=>{}});
 const scan=require('./switch-scan.cjs').createSwitchScanner({doc,win,toggle,interval:new El(),status:new El(),
  groups:()=>[{id:'offers',el:group,items:[button]}],now:()=>time,guard:()=>rev,activate:()=>count++});
 const e={key:'F8',isTrusted:true,preventDefault(){},stopImmediatePropagation(){}};
 toggle.click(e);doc.keydown(e);doc.keyup(e);
 doc.keydown(e);assert(scan.held());time=900;step();assert.equal(button['data-switch-target'],'control');
 rev++;doc.keyup(e);assert.equal(count,0);
 doc.keydown(e);button=new El();doc.keyup(e);assert.equal(count,0);
 doc.keydown(e);doc.keyup(e);doc.keydown(e);doc.keyup(e);assert.equal(count,1);
 doc.keydown(e);win.blur();doc.keyup(e);assert(!scan.active());assert.equal(count,1);
 const pointer={isTrusted:true,isPrimary:true,button:0,pointerId:7,detail:1};
 toggle.click(e);toggle.pointerdown(pointer);assert(!scan.active());
 time+=1000;step();toggle.click(pointer);assert(!scan.active());
 toggle.pointerdown(pointer);toggle.click(pointer);assert(scan.active());
 toggle.pointerdown(pointer);assert(!scan.active()); // lost click
 toggle.click({...e,detail:0,pointerId:-1});assert(scan.active());
}
console.log('Arbitration windows, stale and duplicate responses, clocks, access locks and effort gates passed.');
