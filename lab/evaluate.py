"""Replays public pilot results. No network, credentials or GPU required."""
import json, statistics, re, random, hashlib, sys
from pathlib import Path
from collections import Counter, defaultdict
from functools import lru_cache
from itertools import combinations, product
from metric import (ALPH,CODES,SIGNATURE,WORLDS,action,classes,dialogue,
                    execute,expand,sql_check,tables,witness)
from corpus import generate,lex
from probe import cases,tok,nearby,prompt,decode,CHOICES
from suite import solve
from optimal import trace,bits

def features(s):
    words=re.findall(r"[a-z]+|[.,]",s.lower())
    return ['bias']+words+[' '.join(x) for x in zip(words,words[1:])]

def fit(train):
    """Averaged multiclass perceptron per position, unigram and bigram features."""
    models=[]
    for j,alphabet in enumerate(ALPH):
        weights={c:Counter() for c in alphabet+'?'}
        totals={c:Counter() for c in alphabet+'?'}
        steps=5*len(train)
        for i,r in enumerate(train*5):
            xs=r['xs']
            pred=max(weights,key=lambda c: sum(weights[c][x] for x in xs))
            gold=r['gold'][j]
            if pred!=gold:
                for x in xs:
                    for c,sign in [(gold,1),(pred,-1)]:
                        weights[c][x]+=sign
                        totals[c][x]+=sign*(steps-i)
        models.append(totals)
    def predict(text):
        xs=features(text)
        return ''.join(max(m,key=lambda c: sum(m[c][x] for x in xs)) for m in models)
    return predict

@lru_cache(None)
def ids(mask):
    return frozenset(SIGNATURE[c] for c in expand(mask))

@lru_cache(None)
def actions(mask,scope):
    return tuple(action(mask,scope,t) for t in (WORLDS[:52] if scope=='once' else WORLDS[:1]))

@lru_cache(None)
def score(p,g):
    P,G=ids(p),ids(g)
    out=dict(mask_exact=p==g,semantic=P==G,omission=bool(G-P),extra=bool(P-G),
             f1=2*len(P&G)/(len(P)+len(G)))
    for scope in ['once','save']:
        a,b=actions(p,scope),actions(g,scope)
        out[scope+'_correct']=sum(x==y for x,y in zip(a,b))/len(a)
        out[scope+'_false_commit']=sum(x[0]!='ask' and x!=y for x,y in zip(a,b))/len(a)
        out[scope+'_overask']=sum(x[0]=='ask' and y[0]!='ask' for x,y in zip(a,b))/len(a)
    episodes=[dialogue(expand_mask,t,2) for expand_mask in (p,) for t in classes(expand(g))]
    for k in ['correct','wrong','conflict','defer']:
        out['episode_'+k]=sum(x==k for x,_ in episodes)/len(episodes)
    out['mean_questions']=statistics.mean(len(y) for _,y in episodes)
    out['certified_questions']=statistics.mean(len(trace(bits('????'),c,3,bits(p))) for c in classes(expand(g)))
    return out

def report(rows,preds):
    assert len(rows)==len(preds)
    vals=[score(p,r['gold']) for r,p in zip(rows,preds)]
    pairs=defaultdict(list)
    for r,v in zip(rows,vals):
        pairs[r['group']].append(v['semantic'])
    assert all(len(v)==2 for v in pairs.values())
    return dict(n=len(rows),pair_both=sum(all(v) for v in pairs.values())/len(pairs),
                **{k:round(statistics.mean(v[k] for v in vals),6) for k in vals[0]})

def main():
    if not __debug__:
        raise RuntimeError('Assertions must be enabled')
    out=Path(sys.argv[1] if len(sys.argv)>1 else 'private/replay')
    out.mkdir(exist_ok=True,parents=True)
    cert=solve()
    assert len(tuple(tables(2)))==52 and len(WORLDS)==820
    assert len({tuple(execute(c,t) for t in tables(2)) for c in CODES})==18
    assert len(set(map(tuple,cert['keys'].values())))==len(classes(CODES))==18
    assert len(cert['worlds'])==3
    for a,b in combinations(CODES,2):
        if SIGNATURE[a]!=SIGNATURE[b]:
            w=witness((a,b))
            assert execute(a,w)!=execute(b,w) and len(w)<=2
    masks=[''.join(x) for x in product(*(a+'?' for a in ALPH))]
    for m in masks:
        for c in expand(m):
            assert dialogue(m,c,2)[0] in ('correct','defer')
    assert action('TSA?', 'once',((0,0,1,1),))==('answer',1)
    assert action('TSA?', 'save',())==('ask',None)
    assert action('TAA?', 'save',())[0]=='save'
    train=generate(71,800)
    duplicate_check={r['text'] for r in train}
    assert len(duplicate_check)==len(train) and all(lex(r['text'])==r['gold'] for r in train)
    with (out/'seed.jsonl').open('w',encoding='utf8',newline='\n') as f:
        for r in train:
            print(json.dumps(r),file=f)
    for r in train:
        r.update(bag=tok(r['text']),xs=features(r['text']))
    learned=fit(train)
    result=dict(seed_sha256=hashlib.sha256((out/'seed.jsonl').read_bytes()).hexdigest(),
                sql_checks=sql_check(WORLDS),n_masks=len(masks),suite=cert)
    logs=[json.loads(x) for fn in ['probe','named'] for x in Path('evidence/'+fn+'.jsonl').read_text().splitlines()]
    allrows=[]
    for name,rows in [('controlled',generate(83,120)),('reworded',generate(91,120,True)),('challenge',cases())]:
        bad={r['group'] for r in rows if r['text'] in duplicate_check}
        rows=[r for r in rows if r['group'] not in bad]
        result[name]={'removed_groups':len(bad)}
        predictions={'unrestricted':['????']*len(rows),'lex':[lex(r['text']) for r in rows],
                     'linear':[learned(r['text']) for r in rows],
                     'nearest':[train[nearby(r['text'],train,1)[0]]['gold'] for r in rows],
                     'oracle':[r['gold'] for r in rows]}
        if name=='challenge':
            blind={int(r.split()[0]):decode(r.split(' ',1)[1]) for r in Path('evidence/blind_original.txt').read_text().splitlines()}
            assert set(blind)==set(range(len(rows)))
            predictions['blind']=[blind[i] for i in range(len(rows))]
            slots=[json.loads(x) for x in Path('evidence/slots.jsonl').read_text().splitlines()]
            assert len(slots)==4*len(rows)
            field={}
            for r in slots:
                i,j=r['i'],int(r['mode'][-1])
                assert prompt(r['mode'],rows[i],train)[0]==r['request']['messages'][0]['content']
                assert r['pred'] in [*CHOICES[j],'unknown']
                field[i,j]=CHOICES[j].get(r['pred'],'?')
            predictions['slots']=[''.join(field[i,j] for j in range(4)) for i in range(len(rows))]
            result[name]['slots_runtime']=dict(median_ms=statistics.median(sum(r['ms'] for r in slots if r['i']==i) for i in range(len(rows))),
                    total_tokens=sum(r['usage']['total_tokens'] for r in slots))
            assert len(logs)==4*len(rows)
            for mode in ['basic','few','rag','named']:
                records=sorted([r for r in logs if r['mode']==mode],key=lambda r:r['i'])
                assert [r['i'] for r in records]==list(range(len(rows)))
                assert all(prompt(mode,rows[r['i']],train)==(r['request']['messages'][0]['content'],r['train_indices']) for r in records)
                predictions[mode]=[r['pred'] for r in records]
                result[name][mode+'_runtime']=dict(median_ms=statistics.median(r['ms'] for r in records),
                    total_tokens=sum(r['usage']['total_tokens'] for r in records))
        for label,preds in predictions.items():
            result[name][label]=report(rows,preds)
        for i,row in enumerate(rows):
            allrows.append(dict(split=name,**row,predictions={k:v[i] for k,v in predictions.items()}))
    for file,data in [('results',result),('cases',allrows)]:
        (out/(file+'.json')).write_bytes((json.dumps(data,indent=2)+'\n').encode())
    for name in ['controlled','reworded','challenge']:
        print(name,result[name]['removed_groups'])
        for k,d in result[name].items():
            if isinstance(d,dict):
                print(k,*[d.get(c) for c in ['semantic','pair_both','save_false_commit','episode_correct','episode_wrong','mean_questions']] if 'semantic' in d else [d])
if __name__=='__main__':
    main()
