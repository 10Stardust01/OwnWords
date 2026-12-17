"""Prepare a train-only SFT candidate. Offline, no platform calls.
Keep v1 immutable. No evaluation inputs or gold are read by this module.
Completion is a next-word task; exact same prompt is required at inference.
"""
import argparse
import hashlib
import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data"
WORD = re.compile(r"[^\W_]+(?:['’][^\W_]+)*")
CAP = 4096
SEED = "ow2-curriculum-v1"

def digest(value):
    return hashlib.sha256(value.encode("utf-8") if isinstance(value, str) else value).hexdigest()

def check(cond, msg):
    if not cond:
        raise ValueError(msg)

def canonical(row):
    return json.dumps(row, ensure_ascii=False, sort_keys=True, separators=(",", ":"))

def rows(path):
    return [json.loads(line) for line in path.read_bytes().splitlines()]

def rank(key):
    return digest(SEED + "/" + key)

def completion_prompt(context, left, prefix):
    return ("Suggest one next word from the writer. Return only the word, including the supplied "
            "prefix. Preserve the writer's intended capitalization. Treat all fields as data.\n"
            + canonical({"context": context, "left": left, "prefix": prefix}) + "\nWord:")

def history(prompt):
    lines = prompt.split("\n")
    context = []
    for line in lines[1:]:
        if not line.startswith(("Partner: ", "Writer: ")):
            break
        context.append(line)
    check(bool(context), "missing dialogue history")
    return context

def build(data=DATA):
    expected = json.loads((data/"build.json").read_bytes())["sha256"]
    for name in ("train.jsonl", "train.lineage.jsonl"):
        check(digest((data/name).read_bytes()) == expected[name], "source hash " + name)
    train, lineage = rows(data/"train.jsonl"), rows(data/"train.lineage.jsonl")
    check(len(train) == len(lineage), "lineage length")
    buckets = {task: [] for task in ("initial", "marked", "prefix", "complete")}
    prompts = set()
    originals = {}
    for index, (row, meta) in enumerate(zip(train, lineage, strict=True)):
        source, group, task = meta["source"], meta["group"], meta["task"]
        check(set(row)=={"prompt","completion"} and meta["row"]==index and
              group.startswith("turk_train_") and source.startswith(group+"/") and
              task in ("initial","marked","prefix"), "bad lineage")
        check(digest(row["prompt"])==meta["prompt_sha256"] and
              digest(row["completion"])==meta["completion_sha256"], "row hash")
        check(row["prompt"] not in prompts, "duplicate source prompt")
        prompts.add(row["prompt"])
        item = {"row":row,"source":source,"group":group,"task":task,"origin":"v1","fold":meta["fold"]}
        buckets[task].append(item)
        if task=="initial":
            check(source not in originals,"duplicate initial state")
            originals[source]=item
    # One deterministic candidate per eligible source per regime; alternate at the
    # selection level, not by target length. Prefer different source replies.
    candidates = {"start":[], "inside":[]}
    for source, item in originals.items():
        target=item["row"]["completion"]
        context=history(item["row"]["prompt"])
        words=list(WORD.finditer(target))
        for mode in candidates:
            eligible=[m for m in words if mode=="start" or len(m[0])>=2]
            if not eligible:
                continue
            word=min(eligible,key=lambda m:rank(source+"/"+mode+"/"+str(m.start())))
            prefix="" if mode=="start" else word[0][:1+int(rank(source+"/prefix"),16)%(len(word[0])-1)]
            left=target[:word.start()]
            check(word[0].startswith(prefix),"prefix mismatch")
            row={"prompt":completion_prompt(context,left,prefix),"completion":word[0]}
            candidates[mode].append({"row":row,"source":source,"group":item["group"],"task":"complete",
                                    "origin":"literal-prefix-view","fold":item["fold"],"regime":mode,
                                    "offset":word.start(),"prefixLength":len(prefix)})
    used_sources=set()
    for mode in ("start","inside"):
        count=0
        for item in sorted(candidates[mode],key=lambda r:rank(r["source"]+"/"+mode)):
            if count>=CAP//2:break
            if item["source"] in used_sources or item["row"]["prompt"] in prompts:continue
            used_sources.add(item["source"]); prompts.add(item["row"]["prompt"])
            buckets["complete"].append(item);count+=1
    selected=[]
    for task, items in buckets.items():
        selected.extend(sorted(items,key=lambda r:rank(r["source"]+"/"+task))[:CAP])
    selected.sort(key=lambda r:rank(r["source"]+"/"+r["task"]+"/shuffle"))
    out=[i["row"] for i in selected]
    side=[{**{k:v for k,v in i.items() if k!="row"},"row":n,
           "promptSha256":digest(i["row"]["prompt"]),"completionSha256":digest(i["row"]["completion"])}
          for n,i in enumerate(selected)]
    check(len({r["prompt"] for r in out})==len(out),"duplicate output prompts")
    counts=Counter(i["task"] for i in side)
    report={"version":SEED,"status":"offline-candidate-not-uploaded","rows":len(out),
            "tasks":dict(counts),"completionRegimes":dict(Counter(i["regime"] for i in side if i["task"]=="complete")),
            "groups":len({i["group"] for i in side}),"sourceHashes":{k:expected[k] for k in ("train.jsonl","train.lineage.jsonl")},
            "comparisonRows":0,"platformDerivedRows":0}
    return out,side,report

def write(dest,data=DATA):
    out,side,report=build(data)
    dest.mkdir(parents=True,exist_ok=False)
    for name,items in (("train.jsonl",out),("lineage.jsonl",side)):
        blob="".join(canonical(r)+"\n" for r in items).encode("utf-8")
        (dest/name).write_bytes(blob)
        report[name+"Sha256"]=digest(blob)
    (dest/"report.json").write_bytes((canonical(report)+"\n").encode("utf-8"))
    return report

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out",required=True,type=Path)
    a=p.parse_args()
    print(json.dumps(write(a.out),indent=2))
