"""Compare recorded suggestions at the exact-message level. Writer simulation only."""
import json,random,statistics
from prepare import ROOT,tokens,dump
from repair import proposals,valid,read,plan
def slate(row,strings):
    return [tokens(s) for s in strings if valid(s,row['cue'])]
def errors(draft,gold):
    return [j for j,w in enumerate(draft) if w!=gold[j]]
def best(rows,y):
    return min(rows,key=lambda draft:len(errors(draft,y)))
def cost(y,draft,entered):
    # Tap a wrong word, type remaining letters and an end/lock key.
    return sum(2+len(y[j])-entered[j] for j in errors(draft,y))
def summary(rows,reader):
    total=0; exact=0; choices=0; valid_count=0; first=0; correct_words=0; mix=0
    for i,row in enumerate(rows):
        y=row['target']
        guesses=slate(row,reader[str(i)])
        valid_count+=len(guesses)
        choices+=len({tuple(v) for v in guesses})
        exact+=y in guesses
        first+=bool(reader[str(i)]) and tokens(reader[str(i)][0])==y
        draft=best(guesses,y) if guesses else ['']*len(y)
        correct_words+=len(y)-len(errors(draft,y))
        mix+=int(all(any(g[j]==w for g in guesses) for j,w in enumerate(y)))
        total+=len(y)+1+cost(y,draft,[1]*len(y))
    return dict(exact_first=first,exact_three=exact,distinct=choices,valid=valid_count,word_matches=correct_words,
                possible_by_mixing=mix,one_pass_actions=total)
def validate(row,d,slate2):
    assert len(slate2)==3
    for words in slate2:
        assert len(words)==len(d[1])
        assert all(w==c[1:] if c[0]=='=' else w.startswith(c) for w,c in zip(words,d[1]))
def simulate():
    rows=read('reference.json')
    answers=proposals()
    partial=plan()
    assert read('feedback.json')==partial
    assert read('fresh.json')=={k:v[:2] for k,v in partial.items()}
    r2={key:read(key+'_pred.json') for key in ('fresh','feedback','masked','marked')}
    short=read('marked.json')
    assert read('masked.json')=={k:v[:2] for k,v in short.items()}
    assert all(set(x)==set(partial) for x in r2.values())
    out=[]
    for i,row in enumerate(rows):
        k=str(i); y=row['target']; n=len(y)
        guesses=slate(row,answers[k]); assert len(guesses)==3
        draft=best(guesses,y); miss=errors(draft,y)
        rec=dict(i=i,letters=sum(map(len,y)),words=n,initial_missed=len(miss),
                 initial_exact=int(not miss),spell=n+1+cost(y,draft,[1]*n),
                 marks=len(miss),min_scan_candidates=1 if guesses[0]==y else 3)
        for arm,results in r2.items():
            depth=1 if arm in ('masked','marked') else 2
            repeats=0
            if k in results:
                proposals2=slate(row,results[k])
                validate(row,(short if depth==1 else partial)[k],proposals2)
                repeats=sum(w[j]==draft[j] for w in proposals2 for j in miss)
                second=best(proposals2,y)
            else:
                assert not miss or all(len(y[j])==1 for j in miss)
                second=y
            post=errors(second,y)
            remainder=cost(y,second,[min(depth,len(w)) for w in y])
            rec[arm]=dict(exact=int(not post),after=len(post),suffix_actions=remainder,repeats=repeats,
                          actions=n+1+depth*len(miss)+remainder,
                          # Fallback price if scanning a set is worth 3 extra key selections.
                          with_scan=n+1+depth*len(miss)+remainder+3*(1+int(k in partial)))
        out.append(rec)
    report=dict(phrases=len(rows),round_two=len(partial),first=summary(rows,answers))
    for name in ['letters','words','spell','marks','initial_exact']:report[name]=sum(x[name] for x in out)
    for arm in r2:
        report[arm]={k:sum(x[arm][k] for x in out) for k in ('exact','after','actions','suffix_actions','with_scan','repeats')}
    report['paired']={k:sum(x[k]['exact']>x[other]['exact'] for x in out) for k,other in [('fresh','feedback'),('feedback','fresh')]}
    # Positive values mean a reduction vs direct spelling of residuals.
    rng=random.Random(724)
    ci=[]
    for _ in range(5000):
        draw=rng.choices(out,k=len(out))
        ci.append(sum(x['spell']-x['feedback']['actions'] for x in draw)/len(draw))
    report['actions_saved_per_reply_bootstrap']=[sorted(ci)[i] for i in (125,4874)]
    for a,b in [('fresh','feedback'),('masked','marked'),('marked','feedback')]:
        rng=random.Random(724)
        differences=[x[a]['actions']-x[b]['actions'] for x in out]
        sims=sorted(sum(rng.choices(differences,k=len(differences))) for _ in range(5000))
        report[a+'_minus_'+b]=[sum(differences),sims[125],sims[4874]]
    local=[json.loads(s) for s in (ROOT/'q4.jsonl').read_text().splitlines()]
    if len(local)==len(rows):
        report['q4']=summary(rows,{v['id']:v['outputs'] for v in local})
        report['q4']['median_ms']=statistics.median(v['ms'] for v in local)
        report['q4']['truncated']=sum(v['finish']!='stop' for v in local)
    else: raise ValueError('Need full local log for published summary')
    raw=[json.loads(s) for s in (ROOT/'few.jsonl').read_text().splitlines()]
    assert len(raw)==len(rows)
    report['few']=summary(rows,{v['id']:v['outputs'][:3] for v in raw})
    report['few']['median_ms']=statistics.median(v['ms'] for v in raw)
    return dict(summary=report,observations=out)
if __name__=='__main__':
    r=simulate();dump('scores.json',r);print(json.dumps(r['summary'],indent=2))
