"""Public-corpus feasibility only. Writes local draft records under .cache, no upload.
Original English Turk training dialogues only. No language-model predictions are labels."""
from collections import Counter,defaultdict
import hashlib,json
from prepare import ROOT,load,tokens,dump

def norm(d):
    return tuple(' '.join(tokens(t['turn'])) for t in d['turns'])

def build():
    ds=load('train')
    # Duplicate normalized dialogues stay together, with one representative.
    unique={}
    for d in ds:
        key=norm(d)
        unique.setdefault(key,d['dialog'])
    groups=[(int(hashlib.sha256('\n'.join(k).encode()).hexdigest(),16)%5,k,v) for k,v in unique.items()]
    rows=[]; excluded=Counter()
    for fold in range(5):
        counts=defaultdict(Counter)
        for group,turns,_ in groups:
            if group==fold: continue
            for text in turns:
                w=text.split()
                for j,y in enumerate(w):
                    counts[(y[0],)][y]+=1
                    counts[(y[0],w[j-1] if j else '')][y]+=1
        for group,turns,did in groups:
            if group!=fold: continue
            for i,text in enumerate(turns):
                if i==0: continue
                y=text.split()
                if not y: excluded['empty']+=1; continue
                cue=''.join(w[0] for w in y)
                rid=f'{did}/{i}'
                base=dict(group=did,id=rid,fold=fold,context=turns[:i],cue=cue,completion=text)
                rows.append(dict(**base,state='initial'))
                draft=[]
                for c in cue:
                    choice=counts[(c,draft[-1] if draft else '')] or counts[(c,)]
                    draft.append(choice.most_common(1)[0][0] if choice else c)
                miss=[j for j,w in enumerate(y) if w!=draft[j]]
                if not miss:
                    excluded['no_repair']+=1; continue
                for level in [1,2]:
                    signals=[('='+w if j not in miss else ('='+w if len(w)<level else w[:level])) for j,w in enumerate(y)]
                    if all(s.startswith('=') for s in signals): excluded['fully_revealed']+=1; continue
                    assert len(draft)==len(y)==len(signals)
                    for j,(old,new,s) in enumerate(zip(draft,y,signals)):
                        assert old[0]==new[0]
                        assert (old!=new)==(j in miss)
                        assert (s[1:]==new) if s.startswith('=') else (new.startswith(s) and old!=new)
                    rows.append(dict(**base,state=['marked','prefix'][level-1],draft=draft,wrong=miss,signals=signals))
    p=ROOT.parent/'.cache'/'train_candidates.jsonl'
    p.parent.mkdir(exist_ok=True)
    p.write_bytes(''.join(json.dumps(r,sort_keys=True)+'\n' for r in rows).encode())
    # Diagnostics, not filtered with a view of dev/test labels.
    groups={r['group'] for r in rows}
    initial=[r for r in rows if r['state']=='initial']
    selected=[r for r in rows if r['state']=='marked']
    masked=[r for r in selected if len(r['wrong'])==len(r['cue'])]
    return dict(source='Keith Vertanen, Multilingual Turk, original train split, CC BY 4.0',
        normalized_groups=len(groups),original_dialogues=len(ds),states=Counter(r['state'] for r in rows),
        unique_targets=len({r['completion'] for r in initial}),omitted=excluded,all_wrong=len(masked),
        simulated_misses=sum(len(r['wrong']) for r in selected),slots=sum(len(r['cue']) for r in initial),
        candidate_rows=len(rows),sha256=hashlib.sha256(p.read_bytes()).hexdigest())
if __name__=='__main__':
    stats=build();dump('generation.json',stats);print(stats)
