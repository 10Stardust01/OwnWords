"""Independent simulation. A writer has entered initials and resolves words left to right.
Train-only split for fitting conditional menu scores. No foundation-model calls."""
from collections import defaultdict, Counter
from math import log1p,exp
from pathlib import Path
import random,statistics,json
from prepare import tokens,load,dump

def turns(d):
    return [(t['id'],tokens(t['turn'])) for t in d['turns']]
def contexts(left,cue,j):
    # No unrevealed letter after position j is used.
    a,b=('_','_') if not j else ((left[-2] if j>1 else '_'),left[-1])
    c=cue[j]
    after=cue[j+1:j+2] or '$'
    tail=(cue+'$$')[j+1:j+3]
    return [(c,),(c,b),(c,b,a),(c,after,1),(c,tail,2),(c,b,after,3)]

def build(dialogs):
    counts=defaultdict(Counter)
    for d in dialogs:
        for _,ys in turns(d):
            cue=''.join(w[0] for w in ys)
            for j,y in enumerate(ys):
                for k in contexts(ys[:j],cue,j):
                    counts[k][y]+=1
    return counts,{k:[w for w,_ in v.most_common(10)] for k,v in counts.items()}

def samples(index,dialogs,recall=True):
    counts,menus=index
    for d in dialogs:
        history=[]
        for t,(speaker,ys) in enumerate(turns(d)):
            cue=''.join(y[0] for y in ys)
            seen={}
            if recall:
                for age,(author,ws) in enumerate(reversed(history),1):
                    for w in ws: seen.setdefault(w,(int(author==speaker),1/age))
            if t:
                for j,y in enumerate(ys):
                    keys=contexts(ys[:j],cue,j)
                    words=set(w for k in keys for w in menus.get(k,()))
                    words.update(w for w in seen if w.startswith(cue[j]))
                    words.update(w for w in ys[:j] if w.startswith(cue[j]))
                    features={}
                    for w in sorted(words):
                        own,recent=seen.get(w,(0,0))
                        features[w]=tuple(log1p(counts[k][w])/4 for k in keys)+(own*recent,(1-own)*recent,float(w in ys[:j]),min(len(w),12)/10)
                    yield d['dialog'],y,features
            history.append((speaker,ys))

def probabilities(feat,weights):
    raw={w:sum(x*y for x,y in zip(f,weights)) for w,f in feat.items()}
    top=max(raw.values(),default=0)
    mass={w:exp(s-top) for w,s in raw.items()}
    total=sum(mass.values())
    return {w:v/total for w,v in mass.items()}

def fit(samples):
    weights=[0.]*10
    data=[(t,f) for _,t,f in samples if t in f]
    rand=random.Random(81)
    for epoch in range(4):
        rand.shuffle(data)
        for t,f in data:
            p=probabilities(f,weights)
            grad=list(f[t])
            for w,v in p.items():
                for i,x in enumerate(f[w]): grad[i]-=v*x
            for i,g in enumerate(grad): weights[i]+=0.07/(epoch+1)*(g-.0002*weights[i])
    return weights,len(data)

def run():
    ds=load('train')
    random.Random(55).shuffle(ds)
    index=build(ds[:550])
    weights,n=fit(list(samples(index,ds[550:])))
    final_index=build(ds)
    test=load('test')
    metrics=defaultdict(lambda:defaultdict(lambda:[0,0,0,0]))
    for history in (False,True):
        for did,t,f in samples(final_index,test,history):
            p=probabilities(f,weights)
            variants={'likelihood':p,'cost':{w:v*(len(w)-1) for w,v in p.items()}}
            if not history:
                variants['frequency']={w:x[0] for w,x in f.items()}
                variants['frequency_cost']={w:(exp(x[0]*4)-1)*(len(w)-1) for w,x in f.items()}
            for name,scores in variants.items():
                choices=sorted(scores,key=scores.get,reverse=True)[:3]
                hit=t in choices
                m=metrics[name+('_memory' if history else '')][did]
                m[0]+=1; m[1]+=hit; m[2]+=1 if hit else len(t); m[3]+=len(t)
    summary={}
    for k,s in metrics.items():
        m,h,a,L=map(sum,zip(*s.values()))
        summary[k]=dict(words=m,letters=L,hits=h,hit_rate=h/m,actions=a,actions_with_cues=a+m+sum(len(turns(d))-1 for d in test))
    stats={}
    for a,b in [('cost_memory','likelihood_memory'),('cost_memory','cost'),('cost_memory','frequency_cost')]:
        diffs=[metrics[b][i][2]-v[2] for i,v in metrics[a].items()]
        rng=random.Random(186)
        boot=sorted(sum(rng.choices(diffs,k=len(diffs))) for _ in range(5000))
        stats[a+'_vs_'+b]=[sum(diffs),boot[125],boot[4874]]
    return dict(lookup_dialogues=550,fit_dialogues=len(ds)-550,fit_slots=n,weights=weights,summary=summary,actions_saved=stats,by_dialogue=metrics)
if __name__=='__main__':
    r=run();dump('rank.json',r);del r['by_dialogue'];print(json.dumps(r,indent=2))
