const fs=require('node:fs'),B=require('../../core/bridge.cjs'),assert=require('node:assert/strict');
const gate={requests:0,legal:0,legalWithTargetCase:0},strictCaseFailures={},tally={},prompts=new Set(),pairs=new Set(),cues=new Map(),marks={},lens={};let tokens=0,changed=0,drafts=new Set(),edited=0,repairs=0,enhanced=0
for (const raw of fs.readFileSync(process.argv[2],'utf8').trim().split('\n')){
 const {original_prompt:p,original_completion:y,enhanced_prompt:a,enhanced_completion:b}=JSON.parse(raw);
 prompts.add(p);pairs.add(JSON.stringify([p,y])); if(a||b)enhanced++
 let t;
 if(p.includes('\nInitials:')){
 t='initials';const cue=p.split('\nInitials: ')[1].split('\n')[0].replaceAll(' ','');if(!cues.has(cue))cues.set(cue,[]);cues.get(cue).push(y)
 }else if(p.includes('\nDraft: ')){
 const d=p.split('\nDraft: ')[1].split('\n')[0],w=B.tokens(d),z=B.tokens(y);
 const slots=[...p.matchAll(/^(\d+): replace (.+?) with a different word starting with (.+)$/gm)];
 t=slots.some(a=>a[3].length>1)?'prefix repair':'marked repair'
 assert.deepEqual(B.separators(d),B.separators(y));assert.equal(w.length,z.length)
 drafts.add(d);repairs++;tokens+=w.length;
 const alter=w.flatMap((v,i)=>v===z[i]?[]:[i+1]);assert.deepEqual(slots.map(m=>+m[1]),alter);
 for (const [,num,old,cue] of slots) {assert.equal(w[num-1],old);assert(z[num-1].toLowerCase().startsWith(cue.toLowerCase()))}
 if(slots.some(([,num,old,cue])=>!z[num-1].startsWith(cue)))strictCaseFailures[t]=(strictCaseFailures[t]||0)+1
 const edit=new Map(slots.map(([,num,old,cue])=>[+num-1,cue]))
 const req={requestId:'audit',revision:0,modelEpoch:0,profileEpoch:0,model:'adapted',context:[],text:d,task:'repair',limit:1,candidates:[],memory:[],deadlineMs:3000,
    slots:w.map((word,i)=>({id:String(i),lock:edit.has(i)?null:word,prefix:edit.get(i)||Array.from(word)[0],rejected:edit.has(i)?[word]:[]}))}
 if(B.validRequest(req)){
  gate.requests++
  if(B.legalCandidate(req,y))gate.legal++
  for (const [i,cue] of edit)req.slots[i].prefix=z[i].slice(0,cue.length)
  if(B.validRequest(req)&&B.legalCandidate(req,y))gate.legalWithTargetCase++
 }
 marks[slots.length]=(marks[slots.length]||0)+1;changed+=alter.length
 }else{assert(p.startsWith('Suggest one next word'));t='completion'}
 tally[t]=(tally[t]||0)+1;(lens[t]??=[]).push(Array.from(y).length)
}
let amb=[[],[]];for(const [k,vs] of cues){const a=amb[+(k.length>3)];a.push([vs.length,new Set(vs).size]);}
const quant=v=>[.1,.5,.9,.95,1].map(q=>v.sort((a,b)=>a-b)[Math.ceil(q*v.length)-1])
console.log(JSON.stringify({tally,strictCaseFailures,gate,marks,prompts:prompts.size,examples:pairs.size,enhanced,drafts:drafts.size,repairs,tokens,changed,unchanged:tokens-changed,cues:amb.map(a=>[a.length,a.reduce((n,[k])=>n+k,0),a.filter(([k,v])=>v>1).length,a.reduce((n,[k,v])=>n+(v>1?k:0),0)]),quantiles:Object.fromEntries(Object.entries(lens).map(([k,v])=>[k,quant(v)]))},null,2))
