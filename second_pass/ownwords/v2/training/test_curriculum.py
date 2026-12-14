"""Offline acceptance tests on immutable train split."""
from collections import Counter
from pathlib import Path
from tempfile import TemporaryDirectory
from curriculum import build, write, completion_prompt, DATA, rows, digest

def test():
    train,side,report=build()
    train2,side2,report2=build()
    assert (train,side,report)==(train2,side2,report2)
    assert len(train)==len(side)==report["rows"]
    assert report["tasks"]=={"initial":4096,"marked":4096,"prefix":4096,"complete":4096},report
    assert report["completionRegimes"]=={"start":2048,"inside":2048},report
    assert report["comparisonRows"]==report["platformDerivedRows"]==0
    assert all(i["group"].startswith("turk_train_") for i in side)
    v1=rows(DATA/"train.jsonl")
    meta=rows(DATA/"train.lineage.jsonl")
    truth={m["source"]:r["completion"] for m,r in zip(meta,v1,strict=True) if m["task"]=="initial"}
    assert len({i["source"] for i in side if i["task"]=="complete"})==4096
    for r,i in zip(train,side,strict=True):
        assert set(r)=={"prompt","completion"}
        assert digest(r["prompt"])==i["promptSha256"]
        assert digest(r["completion"])==i["completionSha256"]
        if i["task"]=="complete":
            target=truth[i["source"]]; offset=i["offset"]; word=r["completion"]
            assert target[offset:offset+len(word)]==word
            import json
            fields=json.loads(r["prompt"].split("\n")[-2])
            assert fields["left"]==target[:offset]
            assert fields["prefix"]==word[:i["prefixLength"]]
            assert r["prompt"]==completion_prompt(fields["context"],fields["left"],fields["prefix"])
            assert i["prefixLength"]<len(word)
        else:
            assert r["completion"]==truth[i["source"]]
    with TemporaryDirectory() as t:
        d=Path(t)/"candidate"
        r=write(d)
        assert digest((d/"train.jsonl").read_bytes())==r["train.jsonlSha256"]
        assert digest((d/"lineage.jsonl").read_bytes())==r["lineage.jsonlSha256"]
    print(report)

if __name__=="__main__":
    test()
