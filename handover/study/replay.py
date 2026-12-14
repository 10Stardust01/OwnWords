"""Single-step counterfactual repair diagnostic. Python 3.12, standard library."""
import gzip,json,random,re,sys,math,hashlib
from pathlib import Path
from collections import defaultdict
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]/'second_pass'/'ownwords'
words=re.compile(r"[^\W_]+(?:['’][^\W_]+)*")
def lines(p):
    return [json.loads(x) for x in (gzip.decompress(p.read_bytes()) if p.suffix=='.gz' else p.read_bytes()).splitlines()]
def read(split):
    rows=lines(HERE/(split+'.jsonl.gz'))
    old=lines(ROOT/'clarify'/(split+'.jsonl.gz'))[1:]
    for row,o in zip(rows,old,strict=True):
        assert row['id']==o['id'] and row['menus']['-1']==o['none']
        assert row['entropy']==o['suggested']['index']
        for a in ['earliest','latest','suggested']:assert row['menus'][str(o[a]['index'])]==o[a]['top']
    return rows
def entry(p,w):
    k=0
    for x,y in zip(p,w):
        if x!=y:break
        k+=1
    return 2+len(p)+len(w)-2*k # address the position, erase to LCP, type, commit
def costs(rows,split,c,switch):
    data=ROOT/'data'
    a={x['id']:x for x in lines(data/(split+'.inputs.jsonl'))}
    gold={x['id']:x['completion'] for x in lines(data/(split+'.gold.jsonl'))}
    result=[]
    for row in rows:
        r=a[row['id']]; y=gold[row['id']]; t=words.findall(y); slots=row['slots']
        assert slots==[j for j,x in enumerate(r['locks']) if x is None]
        known=words.findall(r['draft'])
        assert words.split(y)==words.split(r['draft'])
        arms={}
        for action,menu in row['menus'].items():
            j=int(action); pre={i:known[i][0] for i in slots}
            if j>=0:
                answer=a[row['id'].removesuffix('marked')+'prefix']['prefixes'][j][1]
                assert answer==t[j][1].lower()
                pre[j]+=answer
            remaining={i:entry(pre[i],t[i]) for i in slots}
            best=sum(remaining.values())
            if j<0:arms['type']=(best,0,0)
            for line in menu:
                z=words.findall(line)
                assert len(z)==len(t) and words.split(line)==words.split(y)
                for i,w in enumerate(z):
                    if i not in slots:assert w==known[i]==t[i]
                    else:assert w.lower().startswith(pre[i].lower()) and w.lower()!=known[i].lower()
                best=min(best,1+sum(remaining[i] for i in slots if z[i]!=t[i]))
            view=len(menu)*len(slots)
            arms[action]=(best+int(j>=0)+switch*int(j>=0 and j!=slots[-1])+c*view,view,int(y in menu))
        result.append(arms)
    return result
def dot(a,b):return sum(x*y for x,y in zip(a,b,strict=True))
def fit(rows,labels):
    # Every state contributes one unit of weight, including all of its candidate questions.
    examples=[(x,arms['type'][0]-arms[k][0],1/len(row['features'])) for row,arms in zip(rows,labels,strict=True) for k,x in row['features'].items()]
    cols=list(zip(*(x for x,_,_ in examples)))
    mean=[sum(c)/len(c) for c in cols]
    sd=[max(1e-8,math.sqrt(sum((x-m)**2 for x in col)/len(col))) for col,m in zip(cols,mean)]
    def design(v):return [1]+[(x-m)/s for x,m,s in zip(v,mean,sd,strict=True)]
    d=1+len(cols)
    A=[[float(20 if i==j and i else 0) for j in range(d+1)] for i in range(d)]
    for v,y,w in examples:
        x=design(v);z=x+[y]
        for i in range(d):
            for j in range(d+1):A[i][j]+=w*x[i]*z[j]
    for i in range(d):
        pivot=A[i][i];assert pivot>0
        A[i]=[x/pivot for x in A[i]]
        for j in range(d):
            if i!=j:
                a=A[j][i];A[j]=[x-a*y for x,y in zip(A[j],A[i])]
    coef=[r[-1] for r in A]
    return lambda x:dot(coef,design(x)),dict(mean=mean,sd=sd,coef=coef)
def simple(row,grid):
    # Ask only when entropy is large enough, move only if it clears a margin.
    minimum,margin=grid
    best=str(row['entropy']);last=str(row['slots'][-1])
    H=lambda k:row['features'][k][10]
    choice=best if H(best)-H(last)>margin else last
    return choice if H(choice)>=minimum else '-1'
def act(row,f,grid):
    keys=['-1']+list(map(str,row['slots']))
    value={k:f(row['features'][k]) for k in keys}
    return dict(type='type',offer='-1',first=keys[1],last=keys[-1],entropy=str(row['entropy']),simple=simple(row,grid),
                fitted_hint=max(keys[1:],key=value.get),fitted=max(['type']+keys,key=lambda k:value.get(k,0)))
def ci(outcomes,groups,base):
    agg=defaultdict(lambda:[0,0])
    for a,h in zip(outcomes,groups):
        agg[h][0]+=a['fitted'][0];agg[h][1]+=a[base][0]
    pairs=list(agg.values());rng=random.Random(2041);sims=[]
    for _ in range(5000):
        l,r=map(sum,zip(*rng.choices(pairs,k=len(pairs))))
        sims.append(100*(1-l/r))
    sims.sort()
    a,b=map(sum,zip(*pairs))
    return [round(x,3) for x in (100*(1-a/b),sims[124],sims[4874])]
def run():
    train,test=read('dev'),read('test');report={}
    for c,switch in [(.25,0),(0,0),(.5,0),(.25,1)]:
        trainlabels=costs(train,'dev',c,switch)
        f,fitdata=fit(train,trainlabels)
        grid=min(((m,b) for m in [0,.25,.5,.75,1,1.5,2,4] for b in [0,.25,.5,1,2,4]),
                 key=lambda g:sum(y[simple(r,g)][0] for r,y in zip(train,trainlabels)))
        choices=[act(row,f,grid) for row in test]
        labels=costs(test,'test',c,switch)
        logs=[]
        for actions,arms in zip(choices,labels):
            actions['oracle']=min(arms,key=lambda k:arms[k][0])
            logs.append({k:arms[v] for k,v in actions.items()})
        summary={}
        for policy in logs[0]:
            total,shown,exact=map(sum,zip(*(a[policy] for a in logs)))
            summary[policy]=dict(cost=total,displayed_words=shown,exact_in_slate=exact,
                questions=sum(x[policy] not in ['type','-1'] for x in choices),
                literal_only=sum(x[policy]=='type' for x in choices))
        label=f'price={c},move={switch}'
        report[label]=dict(summary=summary,fit=fitdata,grid=list(grid),
            reduction_ci={name:ci(logs,[x['group'] for x in test],name) for name in ['offer','last','entropy','simple','type']},
            choices=[{'id':r['id'],**ch} for r,ch in zip(test,choices)])
        print(label,[(k,v['cost']) for k,v in summary.items()],report[label]['reduction_ci'])
    return report
if __name__=='__main__':
    assert __debug__
    result=run();file=HERE/'results.json'
    if '--save' in sys.argv:file.write_text(json.dumps(result,separators=(',',':'))+'\n',encoding='utf8')
    else:assert result==json.loads(file.read_text('utf8'))
