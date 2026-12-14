"""Deterministic rejection-aware control. Inputs identical to second-round readers."""
from collections import Counter,defaultdict
from itertools import product
from math import log
import json,statistics
from repair import read
from prepare import load,ROOT,tokens,dump

def baseline():
    counts=Counter(); pairs=Counter(); vocabulary=defaultdict(set)
    for d in load('train'):
        for t in d['turns']:
            ys=tokens(t['turn'])
            counts.update(ys)
            pairs.update(zip(['^']+ys,ys+['$']))
    for w in counts:
        for i in [1,2]: vocabulary[w[:i]].add(w)
    def generate(history,sig,draft):
        cache=Counter(w for x in history for w in x.split())
        fixed=['^']+[w[1:] if w[0]=='=' else '' for w in sig]+['$']
        choices=[]
        for j,(w,old) in enumerate(zip(sig,draft.split())):
            if w[0]=='=':
                choices.append([(0,w[1:])]);continue
            words=vocabulary[w]|{v for v in cache if v.startswith(w)}
            def score(v):
                return (.45*log(1+counts[v])+1.8*log(1+cache[v])+
                        log(1+pairs[fixed[j],v])+log(1+pairs[v,fixed[j+2]]))
            options=sorted([(score(v),v) for v in words if v!=old],reverse=True)[:3]
            choices.append(options or [(0,w if w!=old else '')])
        beam=[(0,[])]
        for options in choices:
            beam=sorted([(s+a,seq+[v]) for s,seq in beam for a,v in options],reverse=True)[:3]
        return [v for s,v in beam]
    return generate

def merge(sig,output):
    options=output.split()
    if len(options)!=sum(not v.startswith('=') for v in sig):return []
    it=iter(options)
    return [v[1:] if v.startswith('=') else next(it) for v in sig]

def measure():
    fn=baseline(); rows=read('reference.json'); data=read('feedback.json')
    logs=[json.loads(x) for x in (ROOT/'compact.jsonl').read_text().splitlines()]
    assert len(logs)==3*len(data)
    results={}
    for arm in ('lexical','qwen','blind_repair','fresh_filtered'):
        valid=exact=hits=total=locks=possible=repeat=0
        outputs={}
        for k,(past,sig,old) in data.items():
            y=rows[int(k)]['target']
            wrong=[i for i,v in enumerate(sig) if v[0]!='=']
            total+=len(wrong)
            if arm=='lexical':
                candidates=fn(past,sig,old)
            elif arm=='qwen':
                candidates=[merge(sig,t['output']) for t in logs if t['id']==k]
            else:
                candidates=[tokens(x) for x in read(('feedback' if arm=='blind_repair' else 'fresh')+'_pred.json')[k]]
            good=[]
            for guess in candidates:
                if len(guess)!=len(sig):continue
                if any((a!=b[1:] if b[0]=='=' else not a.startswith(b)) or tokens(a)!=[a] for a,b in zip(guess,sig)):continue
                if any(guess[i]==old.split()[i] for i in wrong):
                    repeat+=1;continue
                good.append(guess)
            outputs[k]=good
            valid+=len(good)
            exact+=int(y in good)
            hits+=sum(any(v[i]==y[i] for v in good) for i in wrong)
            possible+=int(all(any(v[i]==y[i] for v in good) for i in wrong))
        results[arm]=dict(legal_slates=valid,exact=exact,slots=total,hits=hits,mix_possible=possible,repeat_rejected=repeat,accepted=outputs)
    return results

if __name__=='__main__':
    m=measure();dump('controls.json',m)
    for k,v in m.items():del v['accepted'];print(k,v)
