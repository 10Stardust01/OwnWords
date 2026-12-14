"""Exact uniform expected question policy. Worst-case budget is a separate constraint."""
from functools import lru_cache
from metric import CODES, classes, SIGNATURE, WORLDS, expand
from collections import Counter

UNIVERSE=classes(CODES)
INDEX={SIGNATURE[c]:i for i,c in enumerate(UNIVERSE)}
def bits(m):
    return sum(1<<INDEX[SIGNATURE[c]] for c in classes(expand(m)))

def columns():
    unique={}
    for i,_ in enumerate(WORLDS):
        buckets=[0]*4
        for j,c in enumerate(UNIVERSE):
            buckets[SIGNATURE[c][i]]|=1<<j
        partition=tuple(sorted(b for b in buckets if b))
        if len(partition)>1:
            unique.setdefault(partition,i)
    return unique
PARTITIONS=columns()

@lru_cache(None)
def splits(S,cap):
    seen=set()
    possible=[]
    for parts,i in PARTITIONS.items():
        cut=tuple(sorted(b&S for b in parts if b&S))
        if len(cut)<2 or cut in seen or max(v.bit_count() for v in cut)>4**(cap-1):
            continue
        seen.add(cut)
        possible.append((cut,i))
    return possible

@lru_cache(None)
def empirical_mass(S,hint):
    return sum(v for i,v in enumerate(hint) if S>>i & 1)

def mass(S,hint):
    if isinstance(hint,tuple):
        return empirical_mass(S,hint)
    # Scale mixture of uniform prior and uniform-on-hint prior to integer weights.
    return S.bit_count()*hint.bit_count()+18*(S&hint).bit_count()

@lru_cache(None)
def optimum(S,cap,hint=(1<<18)-1):
    n=S.bit_count()
    if n<=1:
        return 0,None
    if n>4**cap:
        return float('inf'),None
    # Sum of weighted leaf depths. Add remaining mass for the next question.
    best=float('inf'),None
    for cut,i in splits(S,cap):
        lower=mass(S,hint)+sum(mass(b,hint) for b in cut if b.bit_count()>1)
        if lower>=best[0]:
            continue
        cost=mass(S,hint)+sum(optimum(b,cap-1,hint)[0] for b in cut)
        if cost<best[0]:
            best=cost,i
    return best

def trace(S,code,cap,hint=(1<<18)-1):
    path=[]
    while S.bit_count()>1:
        _,i=optimum(S,cap,hint)
        if i is None:
            raise ValueError('cap insufficient')
        v=SIGNATURE[code][i]
        path.append([i,v])
        S&=sum(1<<j for j,c in enumerate(UNIVERSE) if SIGNATURE[c][i]==v)
        cap-=1
    assert S==(1<<INDEX[SIGNATURE[code]])
    return path

def run():
    S=bits('????')
    cost,idx=optimum(S,3)
    cost//=36
    paths={c:trace(S,c,3) for c in UNIVERSE}
    assert sum(map(len,paths.values()))==cost and optimum(S,2)[0]==float('inf')
    return dict(first_table=WORLDS[idx],total_depth=cost,mean=cost/18,paths=paths,
                distribution=dict(Counter(map(len,paths.values()))))
if __name__=='__main__':
    import json
    print(json.dumps(run(),indent=2))
