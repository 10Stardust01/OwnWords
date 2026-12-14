"""Merge *reviewed* Adaptive Data mistakes into the balanced offline curriculum.

No remote calls. A generated wrong draft is input evidence, never the label.
The user-approved pilot has 25 expected prompts. Files supplied here are local.
"""
import argparse
from collections import Counter
from pathlib import Path
import json
import sys
from curriculum import DATA, build, canonical, check, digest, rank, rows

sys.path.insert(0,str(DATA))
from audit_canary import intake
from build import make_row, violations

def integrate(returned, review, prompt_key="prompt", draft_key="completion"):
    expected=json.loads((DATA/"build.json").read_bytes())["sha256"]
    for name in ("canary.jsonl","canary.keys.jsonl"):
        check(digest((DATA/name).read_bytes())==expected[name],"pilot source hash "+name)
    original, lineage, report=build()
    accepted, log=intake(returned,review,prompt_key,draft_key)
    counts=Counter(n["status"] for n in log)
    mechanically_valid=sum(counts[k] for k in ("accepted","awaiting_review","review_mismatch",
                            "review_rejected","duplicate_training_prompt"))
    gate={"expected":25,"mechanicallyValid":mechanically_valid,"accepted":len(accepted),
          "dispositions":dict(counts),"status":"pass" if mechanically_valid>=20 and len(accepted)>=15
          and not counts["unknown_prompt"] and not counts["duplicate"] and not counts["review_mismatch"] else "fail"}
    if gate["status"]!="pass":
        return None,None,{"pilotGate":gate,"status":"not-eligible"},log
    train=rows(DATA/"train.jsonl")
    meta=rows(DATA/"train.lineage.jsonl")
    sources={m["source"]:(r,m) for r,m in zip(train,meta,strict=True) if m["task"]=="initial"}
    lookup={digest(r[prompt_key]):r[draft_key] for r in returned}
    keys={r["key"]:r for r in rows(DATA/"canary.keys.jsonl")}
    existing={r["prompt"] for r in train}
    new=[]
    for note in log:
        if note["status"]!="accepted":continue
        key=keys[note["key"]]
        source=key["source"]
        src,m=sources[source]
        draft=lookup[key["prompt_sha256"]]
        target=src["completion"]
        check(digest(draft)==note["draft_sha256"] and digest(target)==key["target_sha256"],"pilot hash drift")
        group,pos=source.split("/")
        history=[l.split(": ",1)[1] for l in src["prompt"].splitlines()[1:] if l.startswith(("Partner: ","Writer: "))]
        check(len(history)==int(pos),"history alignment")
        views=[]
        for task in ("marked","prefix"):
            inp=make_row(group,int(pos),history,target,task,draft)
            check(not violations(inp,target),"illegal target")
            if task=="marked":
                check(accepted[note["output_row"]]=={"prompt":inp["prompt"],"completion":target},"intake drift")
            if inp["prompt"] in existing:
                views=[];break
            row={"prompt":inp["prompt"],"completion":target}
            views.append((row,{"source":source,"group":group,"fold":m["fold"],"task":task,
                "origin":"reviewed-pilot-input","pilotKey":key["key"],"draftSha256":digest(draft),
                "promptSha256":digest(row["prompt"]),"completionSha256":digest(target)}))
        if len(views)==2:
            new.extend(views);existing.update(r["prompt"] for r,_ in views)
        else:
            note["curriculumDisposition"]="duplicate_view"
    gate["usablePairedSources"]=len(new)//2
    if len(new)//2<15:
        gate["status"]="fail"
        return None,None,{"pilotGate":gate,"status":"not-eligible"},log
    mandatory={m["source"] for _,m in new}
    combined=list(zip(original,lineage,strict=True))
    for task in ("marked","prefix"):
        # Substitute both views for the same source if present. If the initial
        # capped curriculum omitted that source, deterministically displace a
        # non-pilot row in that task rather than changing total training budget.
        old=[(r,m) for r,m in combined if m["task"]==task and m["source"] not in mandatory]
        additions=[(r,m) for r,m in new if m["task"]==task]
        cap=report["tasks"][task]
        keep=sorted(old,key=lambda x:rank(x[1]["source"]+"/"+task))[:cap-len(additions)]
        check(len(keep)+len(additions)==cap,"task capacity")
        combined=[(r,m) for r,m in combined if m["task"]!=task]+keep+additions
    combined.sort(key=lambda x:rank(x[1]["source"]+"/"+x[1]["task"]+"/shuffle"))
    out=[r for r,_ in combined];side=[{**m,"row":i} for i,(_,m) in enumerate(combined)]
    check(len(out)==report["rows"] and len({r["prompt"] for r in out})==len(out),"curriculum size or duplicate")
    check(Counter(m["task"] for m in side)==Counter(report["tasks"]),"task mix changed")
    check(len({(m["task"],m["source"]) for m in side})==len(side),"source/task duplicate")
    check(all(m["group"].startswith("turk_train_") for m in side),"nontraining source")
    report.update(status="offline-reviewed-pilot-candidate-not-uploaded",pilotGate=gate,
                  groups=len({m["group"] for m in side}),
                  platformDerivedRows=len(new),platformDerivedFraction=len(new)/len(out),
                  sourceHashes={**report["sourceHashes"],**{n:expected[n] for n in ("canary.jsonl","canary.keys.jsonl")}})
    return out,side,report,log

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--returned",required=True,type=Path)
    p.add_argument("--review",required=True,type=Path)
    p.add_argument("--out",required=True,type=Path)
    p.add_argument("--prompt-key",default="prompt")
    p.add_argument("--draft-key",default="completion")
    a=p.parse_args()
    out,side,report,log=integrate(rows(a.returned),rows(a.review),a.prompt_key,a.draft_key)
    a.out.mkdir(parents=True,exist_ok=False)
    for name,items in [("review_log.jsonl",log),("train.jsonl",out),("lineage.jsonl",side)]:
        if items is None:continue
        blob="".join(canonical(r)+"\n" for r in items).encode("utf8")
        (a.out/name).write_bytes(blob);report[name+"Sha256"]=digest(blob)
    (a.out/"report.json").write_text(canonical(report)+"\n",encoding="utf8")
    print(json.dumps(report,indent=2))
    if out is None:sys.exit(2)

if __name__=="__main__":main()
