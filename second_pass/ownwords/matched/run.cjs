'use strict';
// Only label-free inputs and local model code enter this process.
const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib'), crypto=require('node:crypto');
const at=p=>path.resolve(__dirname,p);
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const digest=p=>hash(fs.readFileSync(at(p)));
const runtime=digest('../model/engine.js'), weights=digest('../model/weights.js');
const model=require('../model/engine.js');
const folder=process.argv[2] ? path.resolve(process.argv[2]) : __dirname;
fs.mkdirSync(folder,{recursive:true});
for (const split of ['dev','test']) {
  const raw=fs.readFileSync(at('../data/'+split+'.inputs.jsonl'));
  const rows=raw.toString('utf8').trimEnd().split('\n').map(s=>JSON.parse(s));
  const protocol={inputs:hash(raw),runtime,runner:digest('run.cjs'),node:process.version,
                  ranking:'effort',limit:1,memory:false};
  for (const mode of ['static','adaptive']){
    const lines=[JSON.stringify({model:weights,mode,protocol})];
    for(const r of rows){
      if('completion' in r || 'gold' in r) throw Error('Unexpected label');
      const best=model.suggest({cue:r.prefixes,locks:r.locks,rejected:r.rejected,
        context:r.context,memory:[],mode,ranking:protocol.ranking,limit:protocol.limit})[0];
      lines.push(JSON.stringify({id:r.id,out:best?.text??'',stop:best?'stop':'abstain'}));
    }
    const dest=path.join(folder,split+'.'+mode+'.jsonl.gz');
    fs.writeFileSync(dest,zlib.gzipSync(lines.join('\n')+'\n'),{flag:'wx'});
    console.log(dest,rows.length);
  }
}
if(digest('../model/engine.js')!==runtime || digest('../model/weights.js')!==weights)
  throw Error('Model changed during run. Rerun in a new output directory.');
