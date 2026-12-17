'use strict';
// Pure access mechanics. A renderer owns actual focus and dispatches deliberate gestures.
function createAccess({stepMs=1250,dwellMs=1500}={}){
 if(!Number.isFinite(stepMs)||stepMs<100||!Number.isFinite(dwellMs)||dwellMs<100)throw Error('invalid intervals');
 let groups=[],group=0,item=-1,scanning=false,next=0,passes=0,held=false,dwell=null,blocked=null;
 const current=()=>!scanning||!groups.length?null:item<0?{kind:'group',id:groups[group].id}:
 item===groups[group].items.length?{kind:'back',id:'back'}:{kind:'control',id:groups[group].items[item]};
 function configure(value){
  const ids=new Set();
  groups=value.filter(g=>g.items.length).map(g=>{
   if(ids.has(g.id))throw Error('duplicate group');ids.add(g.id);
   return {id:g.id,items:g.items.map(id=>{if(ids.has(id))throw Error('duplicate control');ids.add(id);return id;})};
  });
  group=0;item=-1;passes=0;scanning=false;held=false;dwell=null;blocked=null;
 }
 function start(now){scanning=!!groups.length;next=now+stepMs;return current();}
 function stop(){scanning=false;held=false;dwell=null;return null;}
 function tick(now){
  if(!scanning)return null;
  // One visible step per tick; do not skip unseen controls when a tab stalls.
  if(now>=next){
   next=now+stepMs;
   if(item<0)group=(group+1)%groups.length;
   else if(item<groups[group].items.length)item++;
   else if(++passes>=2){item=-1;passes=0;}
   else item=0;
  }
  return current();
 }
 function press(now){
  if(!scanning||held)return null;
  held=true;next=now+stepMs;
  const selected=current();if(!selected)return null;
  if(selected.kind==='group'){item=0;passes=0;return null;}
  if(selected.kind==='back'){item=-1;passes=0;return null;}
  item=-1;passes=0;return {id:selected.id,gesture:'switch'};
 }
 function release(){held=false;}
 function enterDwell(id,revision,now,{allowed=true}={}){
  if(!allowed||blocked===id||scanning)return false;
  dwell={id,revision,until:now+dwellMs};return true;
 }
 function exitDwell(id){if(dwell?.id===id)dwell=null;if(blocked===id)blocked=null;}
 function cancelDwell(){if(dwell)blocked=dwell.id;dwell=null;}
 function dwellTick(now,revision,id){
  if(!dwell)return null;
  if(dwell.revision!==revision||dwell.id!==id){cancelDwell();return null;}
  if(now<dwell.until)return null;
  const event={id:dwell.id,gesture:'dwell'};blocked=dwell.id;dwell=null;return event;
 }
 return Object.freeze({configure,start,stop,tick,press,release,current,enterDwell,exitDwell,cancelDwell,dwellTick});
}
module.exports={createAccess};
