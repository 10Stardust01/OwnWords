"""Offline, deliberately reduced regression replays. These do not implement benefit law."""
from itertools import product, combinations
from math import comb
from pathlib import Path
import json, re
HERE=Path(__file__).resolve().parent
EP=json.loads((HERE/'episodes.json').read_text())
def values(r):
    return [list(map(int,g.split(','))) for g in re.findall(r'\[([0-9,]+)\]',r['domain'])]

def grid(r):
    return [x for x in product(*values(r)) if not (r['name']=='Separate' and x==(0,1)) and not (r['name']=='Enhancement' and x==(1,1))]

def evaluate(k,x):
    """(previous behavior, revised behavior) under the reduced contracts."""
    a,b,*z=x
    if k=='Supplement': return max(95,b),max(95 if a>=202104 else 0,b)
    if k=='Net': return int(not a or b or z[0]<=1763),int(b or z[0]<=1763)
    if k=='Sunset': return int(b<=5000),int(a<202607 and b<=5000)
    if k=='Parents': return int(a==1 and b and z[0]),int(b and z[0])
    if k=='Cooling':
        h,c=z
        return (c if a==2026 else max(0,c-h)),(c if a==2026 or b or not h else 0)
    if k=='Reset': return (10529,26702)[b],((10523,26690) if a<202507 else (10529,26702))[b]
    if k=='Infant': return int(b<=220),int(b<=(380 if a<202504 else 305))
    if k=='Separate': return a,int(a and not b)
    if k=='Link':
        claimed,covered=z
        return int(a>=21 or covered or not claimed),int(a>=21 or covered or not (b or claimed))
    if k=='Premium':
        unit=10*min(2,b)
        return unit*((a>=172)+(a>=231)),unit*((a>=181)+(a>=243))
    if k=='Season': return int(b<=23475),int(b<=(23475 if a==202601 else 23940))
    if k=='Enhancement': return (8946 if a or b else 5000),(8946 if a else 6250 if b else 5000)
    raise KeyError(k)

def greedy(xs):
    """Pairwise coverage with all distinct levels, stable ties in grid order."""
    feats={x:{(i,x[i],j,x[j]) for i,j in combinations(range(len(x)),2)} for x in xs}
    seen=set()
    for _ in range(min(len(xs),4)):
        y=max(feats,key=lambda x:len(feats[x]-seen))
        seen.update(feats.pop(y))
        yield y

def score(r,tests):
    k=r['name']
    hit=[]; control=[]; errors=[]; seen=set()
    for i,test in enumerate(tests,1):
        x=tuple(test[:-1])
        assert x in grid(r) and x not in seen and all(type(n)==int for n in test),(k,test)
        seen.add(x)
        old,new=evaluate(k,x)
        if test[-1]!=new: errors.append(i)
        elif old==new: control.append(i)
        else: hit.append(i)
    return dict(first=min(hit,default=None),controls=control,bad_assertions=errors,hits=hit)

def run():
    arms={s:json.loads((HERE/(s+'.json')).read_text()) for s in ['blind','structured']}
    records=[]
    for r in sorted(EP,key=lambda q:q['merged']):
        k=r['name']; xs=grid(r); pairs={x:evaluate(k,x) for x in xs}
        m=sum(a!=b for a,b in pairs.values()); n=len(xs)
        assert 0<m<n
        row=dict(name=k,n=n,changed=m,pr=r['pr'])
        for label in ['blind','structured']:
            assert len(arms[label][k])==min(4,n)
            row[label]=score(r,arms[label][k])
        row['pairwise_oracle']=score(r,[list(x)+[pairs[x][1]] for x in greedy(xs)])
        row['random_oracle']=[1-comb(n-m,min(b,n))/comb(n,min(b,n)) for b in range(1,5)]
        row['example'] = next([*x,a,b] for x,(a,b) in pairs.items() if a!=b)
        records.append(row)
    overall=dict(executions=sum(r['n'] for r in records),changes=sum(r['changed'] for r in records))
    for a in ['blind','structured','pairwise_oracle']:
        overall[a]=dict(detected=[sum((r[a]['first'] or 99)<=b for r in records) for b in range(1,5)],
                        with_control=sum(bool(r[a]['hits'] and r[a]['controls']) for r in records),
                        bad=sum(len(r[a]['bad_assertions']) for r in records))
    overall['random_oracle']=[round(sum(r['random_oracle'][i] for r in records),3) for i in range(4)]
    return dict(summary=overall,episodes=records)

if __name__=='__main__':
    print(json.dumps(run(),indent=2))
