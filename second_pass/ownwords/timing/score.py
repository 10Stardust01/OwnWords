"""Independent lexical simulator. Each word is completed by spelling or an exact hit."""
import gzip, json, random, re, sys, itertools
from pathlib import Path
from collections import defaultdict
root=Path(__file__).resolve().parent
def read(name):
    with gzip.open(root/(name+'.jsonl.gz'),'rt',encoding='utf-8') as f:
        return [json.loads(line) for line in f]
def score(words,trace):
    total=1
    seen=hits=0
    for w,rows in zip(words,trace,strict=True):
        assert 1<=len(rows)<=len(w)
        for k,row in enumerate(rows):
            assert len(set(row))==len(row)<=3
            assert all(x.startswith(w[:k]) and len(x)>k+1 for x in row)
            seen+=len(row)
            total+=1
            if w in row:
                assert k+1==len(rows)
                hits+=1
                break
        else:
            assert len(rows)==len(w)
    return total,seen,hits
def paired(a,b):
    rng=random.Random(14886)
    blocks=list(zip(a,b,strict=True))
    sims=[]
    for _ in range(5000):
        left=right=0
        for x,y in rng.choices(blocks,k=len(blocks)):
            left+=x
            right+=y
        sims.append(100*(1-left/right))
    sims.sort()
    return [round(x,4) for x in [100*(1-sum(a)/sum(b)),sims[124],sims[4874]]]
def run():
    logs,refs=read('menus'),read('cache')
    assert len(logs)==len(refs)==1400 and len(set((r['id'],r['i']) for r in logs))==1400
    stats={}
    for p,label in zip(['0.05','0.1','0.25','0.5','1'],['Light','Focused','Sparse','Minimal','High']):
        buckets=defaultdict(list)
        for a,b in zip(logs,refs,strict=True):
            assert all(a[k]==b[k] for k in ('id','i','raw'))
            words=re.findall("[a-z0-9]+(?:'[a-z0-9]+)*",a['raw'].lower().replace('’',"'"))
            for name,trace in [('cache',b['cache'+label]),('fixed',a['fixed']),('threshold',a['threshold'+p]),('fitted',a['fitted'+p]),('online',a['online'+p])]:
                buckets[name].append((a['id'],*score(words,trace)))
            if a['i']<3: assert a['online'+p]==a['fitted'+p]
            buckets['type'].append((a['id'],1+sum(map(len,words)),0,0))
        totals={}
        groups={}
        for name,rows in buckets.items():
            actions,seen,hits=map(sum,zip(*(r[1:] for r in rows)))
            cost=actions+float(p)*seen
            totals[name]=dict(actions=actions,seen=seen,hits=hits,total=round(cost,3))
            sets=[list(g) for _,g in itertools.groupby(rows,lambda r:r[0])]
            assert len(sets)==280 and all(len(g)==5 for g in sets)
            groups[name]=[sum(x+float(p)*y for _,x,y,_ in g) for g in sets]
        for name,other in [('fitted','cache'),('fitted','threshold'),('online','fitted'),('online','cache')]:
            totals[name+'_vs_'+other]=paired(groups[name],groups[other])
        stats[p]=totals
    return stats
if __name__=='__main__':
    out=run()
    file=root/'summary.json'
    if '--save' in sys.argv:file.write_text(json.dumps(out,indent=2)+'\n',encoding='utf-8')
    else:assert json.loads(file.read_text(encoding='utf-8'))==out
    for p,r in out.items():print(p,[(k,v['total']) for k,v in r.items() if isinstance(v,dict)],r['fitted_vs_cache'],r['online_vs_fitted'])
