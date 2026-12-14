"""Measure a cheap adaptive completion control on untouched original dialogue files.
A turn is scored after the prior turns, before it updates the dialogue cache.
The current prefix is available only after the writer enters it."""
import json,random
from collections import Counter,defaultdict
from prepare import load,tokens,ROOT

def prepare(train):
    # Keep all unigram counts. Rank by an equivalent rescaling, pre-index top-3.
    nxt=defaultdict(Counter)
    for d in train:
        for t in d['turns']:
            words=tokens(t['turn'])
            for j,w in enumerate(words):
                for n in range(min(2,j)+1): nxt[tuple(words[j-n:j])][w]+=1
    return nxt

def stream(nxt,dialogs):
    freq=nxt[()]; n=freq.total(); index=defaultdict(list)
    for w in sorted(freq,key=lambda w:(-freq[w],w)):
        for i in range(len(w)+1):
            if len(index[w[:i]])<3: index[w[:i]].append(w)
    for dialog in dialogs:
        past=[]
        for turn,t in enumerate(dialog['turns']):
            words=tokens(t['turn'])
            if turn:
                for j,target in enumerate(words):
                    left=words[:j]; c1=nxt.get(tuple(left[-1:]),{}) if j else {}
                    c2=nxt.get(tuple(left[-2:]),{}) if j>=2 else {}
                    d1=sum(c1.values())+6; d2=sum(c2.values())+6
                    # Most recent mention of each long word, conditional on who spoke.
                    features={}
                    for age,(author,ws) in enumerate(reversed(past),1):
                        for w in ws:
                            if len(w)>=3 and w not in features:
                                features[w]=(int(author==t['id']),1/age)
                    special=set(c1)|set(c2)|set(features)
                    def calc(w):
                        u=freq[w]/n
                        p=(c2.get(w,0)+6*(c1.get(w,0)+6*u)/d1)/d2
                        role,v=features.get(w,(0,0))
                        return u,p,role*v,(1-role)*v
                    # Candidate pruning is exact outside the union of n-grams and cache.
                    yield dialog['dialog'],turn,target,[{w:calc(w) for w in sorted(set(index[target[:i]])|{w for w in special if w.startswith(target[:i])})} for i in range(len(target))]
            past.append((t['id'],words))

def simulate(nxt,ds,settings,selected=None):
    stats={name:defaultdict(lambda:[0,0,0,0,0]) for name in settings}
    for did,turn,target,paths in stream(nxt,ds):
        if selected is not None and selected.get(did)!=turn: continue
        for name,(use_ngram,own,other) in settings.items():
            cost=len(target); found=False
            for typed,menu in enumerate(paths[:-1]):
                def score(w):
                    u,p,a,b=menu[w]
                    return (p if use_ngram else u)+own*a+other*b
                if target in menu and target in sorted(menu,key=score,reverse=True)[:3]:
                    cost=typed+1; found=True; break
            s=stats[name][did]
            s[0]+=len(target);s[1]+=cost;s[2]+=1;s[3]+=found;s[4]+=int(turn>1)
    return stats

def mean_cost(rows):
    return sum(r[1] for r in rows)/sum(r[0] for r in rows)
def run():
    nxt=prepare(load('train'))
    configs={str(w):(True,w,w) for w in [0,.001,.003,.01,.03,.1,.3]}
    dev=simulate(nxt,load('dev'),configs)
    scores={k:mean_cost(s.values()) for k,s in dev.items()}
    best=float(min(scores,key=scores.get))
    settings=dict(unigram=(False,0,0),static=(True,0,0),both=(True,best,best),
                  speaker_only=(True,best,0),partner_only=(True,0,best))
    data=load('test')
    res=simulate(nxt,data,settings)
    selected={v['dialog']:v['position'] for v in json.loads((ROOT/'reference.json').read_text())}
    small=simulate(nxt,[d for d in data if d['dialog'] in selected],settings,selected)
    rand=random.Random(11)
    ids=list(res['both'])
    effects=[]
    for _ in range(5000):
        samp=rand.choices(ids,k=len(ids))
        effects.append(mean_cost([res['static'][i] for i in samp])-mean_cost([res['both'][i] for i in samp]))
    return dict(dev_cost=scores,weight=best,dialogues=len(ids),turns=sum(len(d['turns'])-1 for d in data),
                test={k:dict(zip(['letters','actions','words','early_completions','words_after_turn_two'],map(sum,zip(*s.values()))),ratio=mean_cost(s.values())) for k,s in res.items()},
                pilot_actions_with_confirmation={k:sum(r[1] for r in s.values())+len(s) for k,s in small.items()},
                reduction_interval=[sorted(effects)[i] for i in [125,4874]],by_dialogue=res)
if __name__=='__main__':
    r=run()
    (ROOT/'memory.json').write_bytes((json.dumps(r,indent=1)+'\n').encode())
    del r['by_dialogue']
    print(json.dumps(r,indent=2))
