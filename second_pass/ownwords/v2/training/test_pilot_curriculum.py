"""Synthetic fixtures only: never evidence of a real platform return."""
from pilot_curriculum import integrate, DATA, rows, digest
from build import words, replace
from audit_canary import shape

def fixtures():
    raw=rows(DATA/"canary.jsonl")
    keys=rows(DATA/"canary.keys.jsonl")
    returned=[];review=[]
    for r,k in zip(raw,keys,strict=True):
        target=r["prompt"].split("\nMessage: ")[-1]
        original=words(target)[k["slot"]]
        fake=original[0].lower()+"zzfixture"
        if shape(original)=="caps":fake=fake.upper()
        elif shape(original)=="title":fake=fake.capitalize()
        draft=replace(target,{k["slot"]:fake})
        returned.append({"prompt":r["prompt"],"completion":draft})
        review.append({"key":k["key"],"draft_sha256":digest(draft),"approved":True})
    return returned,review

if __name__=="__main__":
    returned,review=fixtures()
    out,side,report,log=integrate(returned,review)
    assert report["pilotGate"]["status"]=="pass",report
    assert len(out)==len(side)==16384
    assert report["platformDerivedRows"]==50
    assert all("zzfixture" not in r["completion"].lower() for r in out)
    assert sum("zzfixture" in r["prompt"].lower() for r in out)==50
    assert all(m["group"].startswith("turk_train_") for m in side)
    assert integrate(returned,review[:14])[0] is None
    assert integrate(returned[:19],review)[0] is None
    assert integrate(returned+[returned[0]],review)[0] is None
    assert integrate(returned+[{"prompt":"unrelated","completion":"wrong"}],review)[0] is None
    tampered=[dict(r) for r in returned]
    tampered[0]["completion"]=tampered[0]["completion"].replace("zzfixture","zzchanged").replace("ZZFIXTURE","ZZCHANGED")
    assert integrate(tampered,review)[0] is None
    assert integrate(returned,review)==(out,side,report,log)
    print("Synthetic pilot intake: 50 paired input views, original targets, all gates and deterministic balanced replacement passed. No platform output tested.")
