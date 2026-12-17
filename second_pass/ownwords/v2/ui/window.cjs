'use strict';
const {windowMs}=require('../core/schedule.cjs');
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
  if(late&&(!f.due||f.scanMs)&&!f.requested)return;
  f.due=true;
  if(locked())return;
  const n=C.pending();
  // pending() already checked TTL, original artifact, current exact prefix,
  // locked words and at least two remaining characters. Preserve ties locally.
  if(n&&n.text!==f.local&&!f.r.memory.length&&f.price<1){
   const result=C.takePending(f.r.revision,false);
   if(result){f.published=true;render(result.request,'Neural');return;}
  }
  if(!f.local){
   if(f.requested&&!n){f.published=true;f.empty();}
   return;
  }
  if(!C.receive(f.localResponse))return;
  f.published=true;render(f.r,'Local');
 }
 function open(r,localResponse,scanMs,price,elapsedMs=0,requested=false,empty=()=>{}){
  reset();
  const f=frame={r,localResponse,local:localResponse.proposals[0]?.text,scanMs,price,due:false,published:false,requested,empty};
  const delay=requested?(C.pending()?0:3000):windowMs(scanMs);
  f.timer=wait(()=>decide(f),Math.max(0,delay-elapsedMs));
 }
 function settled(revision){
  if(frame?.requested&&frame.r.revision===revision)decide(frame);
 }
 return {open,reset,settled,arrive:()=>decide(frame,true)};
}
module.exports={createWindow};
