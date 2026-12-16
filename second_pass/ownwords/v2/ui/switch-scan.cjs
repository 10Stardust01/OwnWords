'use strict';
// Single-switch scanning for keyboard-emulating access devices. No dwell activation.
// Selection occurs only on a trusted matching F8 down/up; never on a timer.
function createSwitchScanner({groups,activate,guard,status,toggle,interval,doc=document,win=window,now=()=>performance.now()}){
 let enabled=false,groupId=null,control=null,inside=false,back=false,held=null,next=0,timer=null,painted=[];
 const key='F8';
 const visible=e=>e instanceof win.HTMLElement&&e.isConnected&&!e.disabled&&e.getClientRects().length>0&&!e.closest('[hidden],[inert]');
 const list=()=>groups().map(g=>({...g,items:g.items.filter(visible)})).filter(g=>g.items.length&&visible(g.el));
 const duration=()=>Math.max(500,Math.min(5000,Number(interval.value)||1250));
 function clear(){for(const e of painted)e.removeAttribute('data-switch-target');painted=[];}
 function group(){return list().find(g=>g.id===groupId)||null;}
 function current(){const g=group();if(!g)return null;if(!inside)return {kind:'group',id:g.id,el:g.el};if(back)return {kind:'back',id:g.id,el:g.el};if(g.items.includes(control))return {kind:'control',id:g.id,el:control};return null;}
 function reset(){const g=list()[0];groupId=g?.id??null;inside=false;control=null;back=false;next=now()+duration();}
 function paint(){clear();if(!enabled)return;let t=current();if(!t){reset();t=current();}if(!t){status.textContent='No available scan targets.';return;}t.el.setAttribute('data-switch-target',t.kind);painted.push(t.el);const rect=t.el.getBoundingClientRect();if(rect.top<0||rect.bottom>win.innerHeight)t.el.scrollIntoView({block:'nearest',behavior:'instant'});let name=t.el.getAttribute('aria-label')||t.el.labels?.[0]?.textContent.trim()||t.el.textContent.trim();status.textContent=t.kind==='group'?'Group: '+(group()?.label||t.id):t.kind==='back'?'Back to groups':'Select: '+name;}
 function same(a,b){return !!a&&!!b&&a.kind===b.kind&&a.id===b.id&&a.el===b.el;}
 function step(){if(!enabled||held||doc.hidden)return;if(now()<next)return;next=now()+duration();const gs=list();let g=group();if(!g){reset();paint();return;}if(!inside){groupId=gs[(gs.findIndex(x=>x.id===g.id)+1)%gs.length].id;}else if(back){inside=false;control=null;back=false;}else{let i=g.items.indexOf(control);if(i<0){inside=false;control=null;}else if(i===g.items.length-1){back=true;control=null;}else control=g.items[i+1];}paint();}
 function start(){if(enabled)return;enabled=true;held=null;reset();toggle.setAttribute('aria-pressed','true');toggle.textContent='Stop switch scan (F9)';paint();timer=win.setInterval(step,50);}
 function stop(){enabled=false;held=null;clear();win.clearInterval(timer);timer=null;toggle.setAttribute('aria-pressed','false');toggle.textContent='Start switch scan';status.textContent='Switch scan off.';}
 function invalidate(){if(!enabled)return;held=null;reset();paint();}
 function down(e){if(!enabled||!e.isTrusted)return;if(e.key==='F9'){e.preventDefault();stop();return;}if(e.key!==key)return;e.preventDefault();e.stopImmediatePropagation();if(e.repeat||held||doc.hidden)return;const target=current();if(!target){invalidate();return;}held={target,stamp:guard()};}
 function up(e){if(!enabled||e.key!==key||!e.isTrusted)return;e.preventDefault();e.stopImmediatePropagation();const h=held;held=null;next=now()+duration();if(!h||doc.hidden||h.stamp!==guard()||!same(h.target,current())){paint();return;}const g=group();if(!g){invalidate();return;}if(h.target.kind==='group'){inside=true;back=false;control=g.items[0];}else if(h.target.kind==='back'){inside=false;back=false;control=null;}else{inside=false;control=null;back=false;activate(h.target.el,e);reset();}paint();}
 // A scan tick can scroll the toggle out from under a press before click.
 // Stop is safe on down. Never let the matching click restart the timer.
 let stoppedPointer=null;
 toggle.addEventListener('pointerdown',e=>{
  if(!e.isTrusted||!e.isPrimary||e.button!==0)return;
  stoppedPointer=null;
  if(enabled){stoppedPointer=e.pointerId;stop();}
 });
 toggle.addEventListener('click',e=>{
  if(!e.isTrusted)return;
  const consumed=stoppedPointer!==null&&(e.pointerId===stoppedPointer||e.pointerId===undefined&&e.detail>0);
  stoppedPointer=null;
  if(!consumed){if(enabled)stop();else start();}
 });
 interval.addEventListener('change',()=>{if(enabled){held=null;next=now()+duration();paint();}});
 doc.addEventListener('keydown',down,true);doc.addEventListener('keyup',up,true);
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden&&enabled)stop();});win.addEventListener('blur',()=>{if(enabled)stop();});
 return Object.freeze({active:()=>enabled,held:()=>!!held,invalidate,stop});
}
module.exports={createSwitchScanner};
