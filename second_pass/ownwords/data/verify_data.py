"""Check raw targets, cue alignment, exclusions, lineage, leakage and mutation controls."""
from pathlib import Path
from collections import Counter,defaultdict
import argparse
import json
import re
import tempfile
import zipfile
from build import HERE, SOURCE, SHA, digest, check, read_rows, build
from audit_canary import inspect, intake

# Independent parser for the current original English archive (ASCII).
TOK=re.compile("[a-zA-Z0-9]+(?:'[a-zA-Z0-9]+)*")
def lex(s):
    return TOK.findall(s)
def canonical(s):
    return ' '.join(lex(s.lower()))
def read(fname):
    return list(read_rows(HERE/fname))
def close_targets(seen,current):
    """Count targets sharing all but one word position with earlier target text."""
    def blanks(v):
        words=v.split()
        if len(words)>=5:
            for j in range(len(words)):
                yield tuple(words[:j]+['_']+words[j+1:])
    previous={pattern for v in seen for pattern in blanks(v)}
    return sum(any(pattern in previous for pattern in blanks(v)) for v in current)

def audit(source=None):
    counts=json.loads((HERE/'build.json').read_text())
    for name,expected in counts['sha256'].items():
        check(digest((HERE/name).read_bytes())==expected,name)
    raw={}
    if source:
        check(digest(source.read_bytes())==SHA,'Corpus hash')
        with zipfile.ZipFile(source) as z:
            for s in ('train','dev','test'):
                for d in json.loads(z.read('turk/turk_'+s+'_orig.json')):
                    raw[d['dialog']]=[t['turn'] for t in d['turns']]
    summary={}; earlier=set(); oldtargets=set(); allgroups=set(); allprompts=set()
    for split in ('train','dev','test'):
        train=split=='train'
        if train:
            data=read('train.jsonl'); lines=read('train.lineage.jsonl')
            check(len(data)==len(lines),'train lineage length')
        else:
            data=read(split+'.inputs.jsonl'); lines=read(split+'.gold.jsonl')
            gold={r['id']:r['completion'] for r in lines}
            check(len(gold)==len(lines)==len(data)==len({r['id'] for r in data}),'gold join')
        groups=set(); targets={}; tasks=defaultdict(set); prompts=set()
        disclosed=set(); counts_per_task=Counter(); full_case=0; space=0
        for j,r in enumerate(data):
            question=r['prompt']
            check(question.isprintable() or all(x.isprintable() for x in question.split('\n')),'Control character')
            if train:
                check(set(r)=={'prompt','completion'},'Train columns')
                meta=lines[j]; src=meta['source']; task=meta['task']
                draft=meta['draft']; y=r['completion']
                check(meta['row']==j and digest(question)==meta['prompt_sha256'] and digest(y)==meta['completion_sha256'],'Lineage mismatch')
            else:
                check('completion' not in r and 'gold' not in r,'Gold leaked')
                src,task=r['id'].rsplit('/',1); draft=r['draft']; y=gold[r['id']]
                check(r['task']==task,src)
            group,pos=src.split('/'); pos=int(pos)
            check(group.startswith('turk_'+split+'_') and 1<=pos<=5,src)
            check(group==(meta if train else r)['group'],src)
            if source:check(y==raw[group][pos],src)
            items=question.split('\n')
            ctx=[x.split(': ',1)[1] for x in items if x.startswith(('Writer: ','Partner: '))]
            check(len(ctx)==pos and (not source or ctx==raw[group][:pos]),src)
            if not train:check(ctx==r['context'],src)
            if task=='initial':
                disclosed.update(map(canonical,ctx))
            check(canonical(y) not in map(canonical,ctx),src)
            check(question not in prompts and question not in allprompts,'Duplicate prompt')
            prompts.add(question);groups.add(group)
            check(task not in tasks[src],src)
            tasks[src].add(task)
            counts_per_task[task]+=1
            check(targets.setdefault(src,y)==y,src)
            ws=lex(y); n=len(ws)
            initials=''.join(w[0].lower() for w in ws)
            check(1<=n<=32,src)
            if not train:check(r['cue']==initials,src)
            bad=[]
            if task=='initial':
                check(draft is None and items[-2]=='Initials: '+' '.join(initials),src)
                prior=[None]*n
                full_case+=int(y!=y.lower());space+=int('  ' in y)
            else:
                check(task in ('marked','prefix'),src)
                prior=lex(draft); disclosed.add(canonical(draft))
                check(TOK.split(y)==TOK.split(draft) and len(prior)==n,src)
                bad=[i for i,w in enumerate(ws) if w!=prior[i]]
                check(1<=len(bad)<=4 and len(bad)<n,src)
                check('Draft: '+draft in items,src)
                for i in bad:
                    check(prior[i].lower()!=ws[i].lower() and prior[i][0].lower()==ws[i][0].lower(),src)
                    hint=ws[i][:(2 if task=='prefix' else 1)].lower()
                    check(f'{i+1}: replace {prior[i]} with a different word starting with {hint}' in items,src)
            if train:
                check(meta['wrong']==bad,src)
                if source:
                    fold=int(digest(json.dumps(list(map(canonical,raw[group])),separators=(',',':'))),16)%5
                    check(fold==meta['fold'],src)
            else:
                for key in ('locks','prefixes','rejected'):check(len(r[key])==n,src)
                for i,w in enumerate(ws):
                    need=i in bad or task=='initial'
                    check(r['locks'][i]==(None if need else w),src)
                    check(r['rejected'][i]==(prior[i] if i in bad else None),src)
                    check(r['prefixes'][i]==w[:(2 if i in bad and task=='prefix' else 1)].lower(),src)
        check(set(counts_per_task)=={'initial','marked','prefix'} and dict(counts_per_task)==counts[split]['tasks'],split)
        check(all(x in ({'initial'},{'initial','marked','prefix'}) for x in tasks.values()),'Broken pair')
        canon=set(map(canonical,targets.values()))
        check(len(canon)==len(targets),split)
        check(not canon&earlier,'Target matches earlier source text or draft')
        check(not groups&allgroups,'Cross-split group')
        summary[split]=dict(rows=len(data),groups=len(groups),targets=len(canon),tasks=counts_per_task,
            targets_containing_uppercase=full_case,targets_with_repeated_spaces=space,
            exact_target_overlap_with_previous=len(canon&oldtargets),target_overlap_prior_context_or_draft=len(canon&earlier),
            at_least_five_words_and_one_substitution_away_from_earlier_target=close_targets(oldtargets,canon))
        earlier.update(canon|disclosed);oldtargets.update(canon);allprompts.update(prompts);allgroups.update(groups)
    return summary

def test_canary():
    r=read('canary.jsonl'); src=read('canary.keys.jsonl')
    check(len(r)==len(src)==25,'Canary size')
    check(len({u['source'].split('/')[0] for u in src})==25,'Groups')
    check(all(u['source'].startswith('turk_train_') for u in src),'Train only')
    for p,m in zip(r,src):
        check(set(p)=={'prompt'} and digest(p['prompt'])==m['prompt_sha256'],'Canary raw')
        target=p['prompt'].split('\nMessage: ')[-1]
        check(digest(target)==m['target_sha256'],'Canary hash')
    # This hand-written replacement only tests intake. It is not a platform response.
    p=r[0]['prompt']; draft="No, I'm fine sitting up"
    entry=dict(prompt=p,completion=draft)
    review=[dict(key='OW-01',draft_sha256=digest(draft),approved=True)]
    rows,log=intake([entry]);check(not rows and log[0]['status']=='awaiting_review','Needs review')
    rows,log=intake([entry],review)
    check(len(rows)==1 and rows[0]['completion']==p.split('\nMessage: ')[1] and draft in rows[0]['prompt'],'Target recovery')
    check(not intake([entry,entry],review)[0],'Duplicates rejected')
    check(not intake([dict(entry,prompt=p+' ')],review)[0],'Unknown prompt rejected')
    check(not intake([dict(entry,completion=draft.replace('sitting','staying'))],review)[0],'Stale approval')
    for wrong in ('',draft+'!',draft.replace('sitting','standing'),draft.replace('sitting','walking'),draft.replace('fine','okay'),draft.replace('sitting','Sitting')):
        check(inspect(wrong,rows[0]['completion'],3)!='pass','Canary mutation')
    return 'passed'

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--source',type=Path,help='Verify exact original corpus and rebuild in temporary directory')
    ap.add_argument('--corpus',action='store_true',help='Use default local corpus path')
    a=ap.parse_args()
    source=SOURCE if a.corpus else a.source
    result=audit(source)
    result['canary_intake']=test_canary()
    published=HERE/'audit.json'
    if published.exists():
        saved=json.loads(published.read_text())
        check(all(saved[k]==v for k,v in result.items()),'Stored audit results differ')
    if source:
        with tempfile.TemporaryDirectory() as tmp:
            fresh=build(Path(tmp),source)
            check(json.loads(json.dumps(fresh))==json.loads((HERE/'build.json').read_text()),'Rebuild differs')
        result['corpus_and_rebuild']='passed'
    print(json.dumps(result,indent=2,sort_keys=True))
