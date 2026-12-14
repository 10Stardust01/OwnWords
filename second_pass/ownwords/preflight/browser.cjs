'use strict';
// Input only. Gold labels never enter this process.
const fs=require("node:fs"), path=require("node:path"), crypto=require("node:crypto");
const ow=require("../model/engine.js");
const digest=p=>crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const file=path.join(__dirname,"inputs.jsonl");
const rows=fs.readFileSync(file,"utf8").trimEnd().split("\n").map(line=>JSON.parse(line));
const provenance={inputs:digest(file),model:digest(path.join(__dirname,"../model/weights.js")),
    engine:digest(path.join(__dirname,"../model/engine.js")),node:process.version};
for(const r of rows){
  if("completion" in r || "gold" in r)throw Error("unexpected label");
  for(const mode of ['static','adaptive']){
    for(const ranking of ['likelihood','effort']){
      const options={cue:r.prefixes,locks:r.locks,rejected:r.rejected,context:r.context,
                     memory:[],mode,ranking,limit:1};
      const t=performance.now();
      const result=ow.suggest(options);
      const ms=performance.now()-t;
      console.log(JSON.stringify({id:r.id,mode,ranking,out:result[0]?.text??"",
        stop:result.length?"stop":"abstain",ms,...provenance}));
    }
  }
}
