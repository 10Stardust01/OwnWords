'use strict';
const {choose,windowMs}=require('../core/arbitrate.cjs');
// Exactly one immutable publication per intentional editing boundary.
// Even virtual cursor users who do not emit focus events keep the same offer.
function createWindow({C,locked,ready,render,wait=setTimeout,clear=clearTimeout}){
 let frame=null;
 function reset(){
  if(frame)clear(frame.timer);
  frame=null;
 }
 function decide(f,late=false){
  if(!f||frame!==f||f.published||!ready()||C.snapshot().revision!==f.r.revision)return;
  if(late&&(!f.due||f.scanMs))return;
  f.due=true;
  if(locked())return;
  const n=C.pending();
  const choice=choose(f.r,f.local,n?.text,{age:n?.age,scanMs:f.scanMs,price:f.price});
  if(!choice)return;
  if(choice!==f.local){
   const result=C.takePending(f.r.revision,false);
   if(result){f.published=true;render(result.request,'Neural');return;}
  }
  if(!f.local||!C.receive(f.localResponse))return;
  f.published=true;render(f.r,'Local');
 }
 function open(r,localResponse,scanMs,price,elapsedMs=0){
  reset();
  const f=frame={r,localResponse,local:localResponse.proposals[0]?.text,scanMs,price,due:false,published:false};
  f.timer=wait(()=>decide(f),Math.max(0,windowMs(scanMs)-elapsedMs));
 }
 return {open,reset,arrive:()=>decide(frame,true)};
}
module.exports={createWindow};
