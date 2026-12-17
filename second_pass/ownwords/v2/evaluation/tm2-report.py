"""Aggregate a paired replay. No text or group identifiers in the published result."""
import json,random,statistics,sys,math
from pathlib import Path
import numpy as np
data=json.loads(Path('.local/ow2/tm2/metrics.json').read_bytes())
rows=data.pop('rows')
arms=['base','incumbent']
def summary(items):
    result={'n':len(items),'roleMismatch':sum(r['roleMismatch'] for r in items)}
    for k in ['literal','local']:
        result[k]=sum(r[k] for r in items)
    for k in arms:
        a=[r[k] for r in items]
        times=sorted(r['ms'] for r in a)
        result[k]={f:sum(r[f] for r in a) for f in ['legal','exact','cost']}
        result[k].update(medianMs=statistics.median(times),p95Ms=times[math.ceil(.95*len(a))-1],
                         **{f:sum(r['reason']==f for r in a) for f in ['timeout','invalid','length']})
    return result
data['overall']=summary(rows)
for k in ['task','domain','stratum']:
    data[k]={v:summary([r for r in rows if r[k]==v]) for v in sorted(set(r[k] for r in rows))}
groups={}
for r in rows:
    groups.setdefault(r['group'],[]).append(r)
assert len(groups)==280 and all(len(g)==4 for g in groups.values())
rng=random.Random(19412)
draws=np.array([rng.choices(range(280),k=280) for _ in range(10000)],dtype=np.int32)
def paired(items):
    def totals(group):
        return [sum(r[k]['cost'] for r in group) for k in arms]+[sum(r[k] for r in group) for k in ['local','literal']]+[sum(r[k]['exact'] for r in group) for k in arms]+[len(group)]
    x=np.array([totals(g) for g in items])
    # All four views of a sampled dialogue move together.
    a,b,l,t,e,f,n=np.vstack((x.sum(axis=0),x[draws].sum(axis=1))).T
    def interval(v):
        return [round(float(z),5) for z in [v[0],*np.percentile(v[1:],[2.5,97.5])]]
    return dict(exactDeltaPP=interval(100*(f-e)/n),savingVsBasePct=interval(100*(1-b/a)),
                savingVsLocalPct=interval(100*(1-b/l)),savingVsLiteralPct=interval(100*(1-b/t)))
data['paired']=paired(groups.values())
for k,v in data['task'].items():
    v['paired']=paired([[r for r in g if r['task']==k] for g in groups.values()])
s=data['paired']['savingVsBasePct']
ret=all(data['task'][k]['paired']['exactDeltaPP'][0]>=-1 for k in ('initial','complete'))
data['gates']=dict(effort3=s[0]>=3,positiveLower=s[1]>0,retention=ret,combined=s[0]>=3 and s[1]>0 and ret,
                   effort10=s[0]>=10,localWin=data['paired']['savingVsLocalPct'][0]>0,
                   timeoutWithin5=all(data['overall'][k]['timeout']<=56 for k in arms),
                   fullProduct='unverified')
data['intervals']='point, paired percentile 95% low and high; 10000 dialogue resamples, Python Random 19412'
with open(sys.argv[1],'x',encoding='utf-8',newline='\n') as out:
    json.dump(data,out,indent=2)
    out.write('\n')
print(data['overall'],data['paired'],data['gates'])
