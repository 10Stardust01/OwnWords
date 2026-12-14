"""Replay immutable logs without invoking the trained model. Python 3.12 standard library."""
from collections import Counter,defaultdict
import gzip,json,sys,statistics,random,re,pathlib,hashlib

HERE=pathlib.Path(__file__).resolve().parent
MODES=['frequency','static','context','likelihood','personal']
KEYS=['ngram','cached','forwardML','forward']
NEWKEYS=['noContext','contextOnly','calibrated','reviewed','cachedGain','cachedOne','cachedTwo',
         'calibratedOne','calibratedTwo','calibratedGain','light','focused','sparse','minimal',
         'cacheLight','cacheFocused','cacheSparse','cacheMinimal']
SPECS=['spell','mark','hint']

def tokens(s):
    return re.findall(r"[a-z0-9]+(?:'[a-z0-9]+)*",s.lower().replace('’',"'"))
def read(d,name):
    with gzip.open(d/(name+'.jsonl.gz'),'rt',encoding='utf8') as f:
        return [json.loads(line) for line in f]
def percentile(v,p):
    return sorted(v)[min(len(v)-1, int(p*len(v)))]
def canonical(w):return w.lower().replace('’',"'")
def delta(y,words):
    return [j for j,(w,z) in enumerate(zip(y,words,strict=True)) if canonical(z)!=w]

def keyboard(r,arm,y):
    # Match the reference convention on lexical input. An efficient user ignores 
    # completions when selection could cost as much as typing the remainder.
    letters=0; picks=0; scan=0; displays=0;invalid=0
    for w,scans in zip(y,r[arm],strict=True):
        displays+=sum(map(bool,scans))
        hit=False
        for i,menu in enumerate(scans):
            assert not hit and i<len(w)-1 and len(menu)<=3
            scan+=len(menu)
            if any(not canonical(q).startswith(w[:i]) for q in menu):invalid+=1
            if w in map(canonical,menu):
                hit=True;letters+=i;picks+=1
        if not hit:
            assert len(scans)==len(w)-1
            letters+=len(w)
    assert not invalid
    return dict(actions=letters+picks+1,letters=letters,picks=picks,scans=scan,menus=displays)

def validate(y,pack,checks):
    options=[]
    for text,words in pack['out']:
        checks['candidates']+=1
        if len(words)!=len(y) or tokens(text)!=[canonical(w) for w in words]:
            checks['shape_errors']+=1
            continue
        prefix=all(canonical(w).startswith(p) for w,p in zip(words,pack['signals']))
        locks=all(words[int(j)]==v for j,v in pack['locks'].items())
        reject=all(canonical(words[int(j)]) not in map(canonical,ban) for j,ban in pack['rejected'].items())
        checks['locked_cells']+=len(pack['locks']);checks['excluded_cells']+=len(pack['rejected'])
        checks['prefix_errors']+=int(not prefix)
        checks['lock_errors']+=int(not locks)
        checks['rejection_errors']+=int(not reject)
        if prefix and locks and reject:options.append((text,words))
    return options

def phrase(r,arm,y,checks):
    n=len(y); letters=sum(map(len,y)); pack=r[arm]
    first=validate(y,dict(out=pack['first'],signals=[w[0] for w in y],locks={},rejected={}),checks)
    assert len(first)<=3
    draft=min(first,key=lambda v:len(delta(y,v[1])),default=None)
    bad=delta(y,draft[1]) if draft else list(range(n))
    raw=any(t==r['raw'] for t,_ in first)
    result={}
    for policy in SPECS:
        # Initials plus final explicit confirmation. Draft and repair selections are charged separately.
        entered=n; picks=int(bool(first));scans=n*len(first);menus=int(bool(first))
        unresolved=bad;marks=0; success=not bad; literal=raw
        depth=1
        if policy!='spell' and bad and draft:
            depth=1 if policy=='mark' else 2
            a=pack[policy];marks=len(bad)
            entered+=sum(min(depth,len(y[j]))-1 for j in bad)
            ends=sum(len(y[j])<depth for j in bad)
            picks+=ends
            expected_signals=[w[:depth] if j in bad else w[0] for j,w in enumerate(y)]
            expected_lock={str(j):(y[j] if j in bad else draft[1][j])
                           for j in range(n) if j not in bad or len(y[j])<depth}
            assert a['signals']==expected_signals and a['locks']==expected_lock
            assert a['rejected']=={str(j):[draft[1][j]] for j in bad}
            opts=validate(y,a,checks)
            menus+=int(bool(opts)); scans+=n*len(opts)
            unresolved=[j for j in bad if len(y[j])>=depth]
            success=not unresolved
            if opts:
                picks+=1
                unresolved=min((delta(y,ws) for t,ws in opts),key=len)
                success=not unresolved
                literal=any(t==r['raw'] for t,_ in opts)
        # Reopen a field, type remaining suffix and close. With no initial
        # drafts the sequential fallback needs no re-open operation.
        cost=sum(max(0,len(y[j])-depth) for j in unresolved)
        entered+=cost
        manual=len(unresolved)*(2 if first else 1)
        result[policy]=dict(actions=entered+picks+marks+manual+1,letters=entered,
            picks=picks,scans=scans,menus=menus,marks=marks,remaining=len(unresolved),
            suffix=cost,exact=int(success),literal=int(literal),empty=int(not first),
            first_misses=len(bad),first_exact=int(not bad),first_raw=int(raw),
            first_top1=int(bool(first) and not delta(y,first[0][1])))
    return result

def records(raw,checks,arms):
    allrows=[]
    for r in raw:
        y=tokens(r['raw']);n=len(y);L=sum(map(len,y))
        id=r['id'];i=r['i']
        expected=[t for k,t in enumerate(r['history']) if k%2==i%2]
        assert len(r['history'])==i and r['pastOwn']==expected
        assert y and n>0
        methods={'typing':dict(actions=L+1,letters=L,picks=0,scans=0,menus=0)}
        for key in KEYS+NEWKEYS:
            if key in r:methods[key]=keyboard(r,key,y)
        for arm in arms:
            p=phrase(r,arm,y,checks)
            for s,v in p.items():methods[arm+'_'+s]=v
        m=methods['personal_spell']['first_misses']
        # The selector observes only how many positions were marked and aggregate length.
        # It cannot inspect the unknown target sequence or counterfactual responses.
        group='none' if not m else ('one' if m==1 else 'few' if m<=3 else 'many')
        allrows.append(dict(id=id,i=i,n=n,L=L,seen=r['seen'],oov=r['oov'],bin=group,methods=methods))
    return allrows

def choose_policy(dev,test):
    # Train only on development replays. Enter this route after all mismatches
    # were marked. No free opportunity to revert to full typing after seeing y.
    choices={}
    for group in sorted({r['bin'] for r in dev}):
        sub=[r for r in dev if r['bin']==group]
        outcomes={k:sum(r['methods']['personal_'+k]['actions'] for r in sub) for k in ('mark','hint')}
        choices[group]=dict(n=len(sub),dev=outcomes,pick=min(outcomes,key=outcomes.get))
    for r in test:
        r['methods']['learned_repair']=r['methods']['personal_'+choices[r['bin']]['pick']]
    return choices

def aggregate(rows):
    metrics={}
    for key in rows[0]['methods']:
        ds=[r['methods'][key] for r in rows]
        units=[r['actions'] for r in ds]
        metrics[key]={k:sum(r[k] for r in ds) for k in ds[0]}
        metrics[key].update(median=statistics.median(units),p95=percentile(units,.95))
        # All candidates in each visible menu are charged symmetrically, in word units.
        for price in [0,.05,.1,.25,.5,1]:
            metrics[key]['cost_'+str(price)]=round(sum(r['actions']+price*r['scans'] for r in ds),3)
    return dict(replies=len(rows),words=sum(r['n'] for r in rows),letters=sum(r['L'] for r in rows),methods=metrics)

def contrast(rows,a,b,price=0):
    # Positive is fewer actions for a. Paired estimates resample entire dialogue roots.
    groups=defaultdict(lambda:[0,0])
    for r in rows:
        g=groups[r['id']]
        for i,k in enumerate([a,b]):
            v=r['methods'][k]
            g[i]+=100*v['actions']+round(price*100)*v['scans']
    vals=list(groups.values())
    wins=sum(x<y for x,y in vals);ties=sum(x==y for x,y in vals)
    def relative(pairs):
        x,y=map(sum,zip(*pairs))
        return round(100*(1-x/y),5)
    rand=random.Random(416)
    dist=sorted(relative(rand.choices(vals,k=len(vals))) for _ in range(10000))
    return dict(first=a,control=b,price=price,reduction_percent=relative(vals),pct_ci=[dist[249],dist[9749]],wins=wins,ties=ties,losses=len(vals)-wins-ties)

def temporal(rows):
    result=defaultdict(Counter)
    for r in rows:
        y=tokens(r['truth'])
        assert ''.join(w[0] for w in y)==r['cue']
        if r['phase']=='reset':assert r['empty']==r['current']
        for arm in ['empty','current','stale']:
            slates=r[arm];words=[list(map(canonical,q[1])) for q in slates]
            result[r['phase']][arm+'_first']+=int(bool(words) and words[0]==y)
            result[r['phase']][arm+'_any']+=int(y in words)
            result[r['phase']][arm+'_prior_name']+=int(bool(words) and words[0][1]==r['a'])
            result[r['phase']][arm+'_target_name']+=int(bool(words) and words[0][1]==y[1])
        result[r['phase']]['n']+=1
    return result

def run(d):
    for filename in ('runtime.json','keytimes.json','cachedev.json'):
        for file,digest in json.loads((d/filename).read_bytes())['files'].items():
            assert hashlib.sha256((HERE/file).read_bytes()).hexdigest()==digest,file
    checks=Counter()
    dev=records(read(d,'dev'),Counter(),['personal'])
    raw=read(d,'test')
    for name in ('keyboard','cache'):
        for r,k in zip(raw,read(d,name),strict=True):
            assert all(r[f]==k[f] for f in ['id','i','raw'])
            r.update(k)
            if name=='cache':assert k['cacheZero']==r['cachedGain']
    test=records(raw,checks,MODES)
    choices=choose_policy(dev,test)
    metrics=aggregate(test)
    pairs=[('personal_spell','likelihood_spell'),('personal_hint','likelihood_hint'),
           ('personal_hint','static_hint'),('personal_hint','context_hint'),('personal_hint','personal_mark'),
           ('personal_hint','cached'),('learned_repair','personal_hint'),('forward','cached'),('forward','forwardML'),
           ('calibrated','cached'),('calibrated','cachedGain'),('calibrated','noContext'),('calibrated','contextOnly'),
           ('reviewed','calibrated'),('context_hint','cachedGain'),
           ('focused','calibrated',.1),('focused','cachedGain',.1),('focused','cachedTwo',.1),
           ('sparse','calibrated',.25),('sparse','cachedGain',.25),('sparse','cachedOne',.25),
           ('sparse','typing',.25),('minimal','typing',.5),
           ('light','cacheLight',.05),('focused','cacheFocused',.1),('sparse','cacheSparse',.25),
           ('minimal','cacheMinimal',.5),('sparse','calibratedOne',.25)]
    report=dict(protocol='v1',checks=checks,policy=choices,summary=metrics,
        raw_chars=sum(len(r['raw']) for r in raw),
        uncertainty=[contrast(test,*pair) for pair in pairs],
        slices={tag:aggregate(part) for tag,part in {
          'short':[r for r in test if r['n']<=5],'long':[r for r in test if r['n']>5],
          'unseen_phrase':[r for r in test if not r['seen']],
          'unseen_word':[r for r in test if r['oov']]}.items() if part},
        sessions=temporal(read(d,'sessions')))
    return report

if __name__=='__main__':
    d=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else HERE/'results'
    out=run(d)
    p=d/'summary.json'
    if '--verify' in sys.argv:
        assert out==json.loads(p.read_bytes()),'Replay does not match'
    else:p.write_bytes((json.dumps(out,indent=2)+'\n').encode())
    print('Validated:',out['checks'])
    for k,v in out['summary']['methods'].items():
        print(k,v['actions'],v.get('exact'),v.get('literal'),v['scans'])
    print(out['policy'])
    print(out['sessions'])
