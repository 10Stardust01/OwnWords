"""No language at inference. Choose a fixed adaptive tree from training frequencies."""
from math import lcm
from statistics import mean
import json
from pathlib import Path
from optimal import UNIVERSE, bits, trace
from metric import classes, expand

def frequency():
    masks=[bits(json.loads(s)['gold']) for s in Path('evidence/seed.jsonl').read_text().splitlines()]
    scale=lcm(*range(1,19))
    weights=tuple(scale+sum(scale//s.bit_count() for s in masks if s>>i & 1) for i in range(18))
    paths={c:trace(bits('????'),c,3,weights) for c in UNIVERSE}
    cases=json.loads(Path('evidence/cases.json').read_text())
    results={}
    for split in ['controlled','reworded','challenge']:
        rows=[r for r in cases if r['split']==split]
        results[split]=mean(mean(len(trace(bits('????'),c,3,weights)) for c in classes(expand(r['gold']))) for r in rows)
    return dict(scale=scale,weights=weights,paths=paths,mean_questions=results)
if __name__=='__main__':
    print(json.dumps(frequency(),indent=2))
