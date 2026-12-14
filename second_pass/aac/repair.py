"""Writer simulator. Derive evidence from revealed positions only."""
import json
from prepare import ROOT,tokens,dump
def read(path): return json.loads((ROOT/path).read_text())
def valid(s,cue):
    w=tokens(s)
    return len(w)==len(cue) and ''.join(t[0] for t in w)==cue
def proposals():
    a=read('a.json'); b=read('b.json')
    assert set(a)==set(map(str,range(24))) and set(b)==set(map(str,range(24,48)))
    return a|b
def plan():
    out={}
    predictions=proposals()
    for i,r in enumerate(read('reference.json')):
        y=r['target']; pred=predictions[str(i)]
        slate=[tokens(s) for s in pred if valid(s,r['cue'])]
        if not slate or y in slate: continue
        # Simulated writer chooses the suggestion with the fewest wrong positions.
        draft=min(slate,key=lambda v:sum(x!=z for x,z in zip(v,y)))
        slots=[j for j,(x,z) in enumerate(zip(draft,y)) if x!=z]
        clue=[('='+x if j not in slots else (z[:2] if len(z)>1 else '='+z)) for j,(x,z) in enumerate(zip(draft,y))]
        # The previous value at each edited location is known to be wrong.
        if any(not w.startswith('=') for w in clue):
            out[str(i)]=[r['context'],clue,' '.join(draft)]
    return out
if __name__=='__main__':
    rows=plan()
    dump('feedback.json',rows)
    dump('fresh.json',{k:v[:2] for k,v in rows.items()})
    single={}
    for k,(history,clue,prior) in rows.items():
        # Derive locked words from the simulated wrong-position marks, never from length hints.
        words=prior.split()
        y=read('reference.json')[int(k)]['target']
        single[k]=[history,['='+w if w==t else w[0] for w,t in zip(words,y)],prior]
    dump('marked.json',single)
    dump('masked.json',{k:v[:2] for k,v in single.items()})
    print(len(rows))
