"""Exact minimum fixed set of <=3-row questions distinguishing the grammar."""
from itertools import combinations
from metric import CODES, SIGNATURE, WORLDS, classes

def solve():
    ids=classes(CODES)
    pairs=list(combinations(ids,2))
    covers={}
    for i,w in enumerate(WORLDS):
        bits=sum(1<<j for j,(a,b) in enumerate(pairs) if SIGNATURE[a][i]!=SIGNATURE[b][i])
        covers.setdefault(bits,i)
    # Replacing a dominated column cannot harm a minimum-cardinality cover.
    maximal=[a for a in covers if not any(a!=b and a&b==a for b in covers)]
    calls=0
    def search(uncovered,left):
        nonlocal calls
        calls+=1
        if not uncovered:
            return []
        if not left:
            return None
        # Each still-uncovered pair must be separated. Branch on one with few options.
        choices=min((group for j,group in enumerate(by_pair) if uncovered>>j&1),key=len)
        for b in sorted(choices,key=lambda b: -(b&uncovered).bit_count()):
            result=search(uncovered&~b,left-1)
            if result is not None:
                return [covers[b]]+result
    by_pair=[[b for b in maximal if b>>j&1] for j in range(len(pairs))]
    attempts={}
    for size in range(1,19):
        calls=0
        answer=search((1<<len(pairs))-1,size)
        attempts[size]=calls
        if answer:
            return dict(maximal=len(maximal),patterns=len(covers),calls=attempts,
                        worlds=[WORLDS[i] for i in answer],
                        keys={c:[SIGNATURE[c][i] for i in answer] for c in CODES})
    raise AssertionError()
if __name__=='__main__':
    print(solve())
