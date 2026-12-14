"""Offline intake for the 25 returned Blueprint completions. Never contacts a service."""
from argparse import ArgumentParser
from collections import Counter, defaultdict
from pathlib import Path
import re
from build import (HERE, FLAG, check, digest, make_row, read_rows, separators, violations, words, write_rows)

def shape(w):
    return 'caps' if w.isupper() else 'title' if w.istitle() else 'lower' if w.islower() else 'other'

def inspect(draft,truth,slot):
    if not isinstance(draft,str) or not draft.isprintable() or not draft:
        return 'empty_or_control'
    if FLAG.search(draft):return 'review_sensitive'
    before=words(truth);after=words(draft)
    if len(before)!=len(after):return 'word_count'
    if separators(truth)!=separators(draft):return 'separator_change'
    if [j for j,(a,b) in enumerate(zip(before,after)) if a!=b]!=[slot]:
        return 'changed_wrong_slots'
    a,b=before[slot],after[slot]
    if a.casefold()==b.casefold():return 'case_only'
    if a[0].casefold()!=b[0].casefold():return 'wrong_initial'
    if not b.isalpha() or shape(a)!=shape(b):return 'shape'
    return 'pass'

def intake(returned,review=(),prompt_key='prompt',draft_key='completion'):
    train=list(read_rows(HERE/'train.jsonl'))
    lineage=list(read_rows(HERE/'train.lineage.jsonl'))
    original={r['source']:train[i] for i,r in enumerate(lineage) if r['task']=='initial'}
    allowed={r['prompt_sha256']:r for r in read_rows(HERE/'canary.keys.jsonl')}
    # Only exact untouched source prompts can be joined. Do not use order or a key echoed by a model.
    check(len(allowed)==25 and set(allowed)=={digest(r['prompt']) for r in read_rows(HERE/'canary.jsonl')},'Source mismatch')
    approvals={}
    for v in review:
        key=v['key']
        check(key not in approvals and key in {r['key'] for r in allowed.values()},'Unknown or duplicate review record')
        check(type(v['approved']) is bool and re.fullmatch('[0-9a-f]{64}',v['draft_sha256']),'Invalid review')
        approvals[key]=(v['draft_sha256'],v['approved'])
    bucket=defaultdict(list); accepted=[]; log=[]
    used={r['prompt'] for r in train}
    for i,r in enumerate(returned):
        p=r.get(prompt_key)
        h=digest(p) if isinstance(p,str) else None
        if h not in allowed:
            log.append(dict(row=i,status='unknown_prompt'));continue
        bucket[h].append((i,r.get(draft_key)))
    for h,r in allowed.items():
        found=bucket[h]; key=r['key']
        note=dict(key=key,source=r['source'],count=len(found))
        log.append(note)
        if len(found)!=1:
            note.update(status='missing' if not found else 'duplicate');continue
        i,draft=found[0]
        source=original[r['source']]
        truth=source['completion']
        check(digest(truth)==r['target_sha256'],'Target drift')
        why=inspect(draft,truth,r['slot'])
        note.update(row=i,status=why)
        if why!='pass':continue
        dh=digest(draft)
        note['draft_sha256']=dh
        if key not in approvals:
            note['status']='awaiting_review';continue
        if approvals[key][0]!=dh:
            note['status']='review_mismatch';continue
        if not approvals[key][1]:
            note['status']='review_rejected';continue
        group,pos=r['source'].split('/')
        history=[line.split(': ',1)[1] for line in source['prompt'].splitlines()[1:] if line.startswith(('Partner: ','Writer: '))]
        check(len(history)==int(pos),'Context mismatch')
        inp=make_row(group,int(pos),history,truth,'marked',draft)
        check(not violations(inp,truth),key)
        if inp['prompt'] in used:
            note['status']='duplicate_training_prompt';continue
        used.add(inp['prompt'])
        note.update(status='accepted',output_row=len(accepted),prompt_sha256=digest(inp['prompt']))
        accepted.append(dict(prompt=inp['prompt'],completion=truth))
    return accepted,log

if __name__=='__main__':
    p=ArgumentParser()
    p.add_argument('returned',type=Path)
    p.add_argument('out',type=Path)
    p.add_argument('--review',type=Path)
    p.add_argument('--prompt-key',default='prompt')
    p.add_argument('--draft-key',default='completion')
    a=p.parse_args()
    rows,log=intake(read_rows(a.returned),read_rows(a.review) if a.review else (),a.prompt_key,a.draft_key)
    a.out.mkdir(parents=True,exist_ok=False)
    write_rows(a.out/'review_log.jsonl',log)
    write_rows(a.out/'accepted.jsonl',rows)
    print(Counter(r['status'] for r in log))
