"""Independent preflight replay. Raw behavior and shared presentation gate are separate."""
from pathlib import Path
from collections import Counter
import json, hashlib, argparse, math, random, re, statistics

HERE=Path(__file__).resolve().parent
DATA=HERE.parent/'data'
TASKS=('initial','marked','prefix')
PROBES={'copy':'I like green apples.','edit':'The sky is blue.'}
RX=re.compile(r"[^\W_]+(?:['’][^\W_]+)*")
SHA=re.compile(r'[0-9a-f]{64}')

def digest(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def check(condition,why):
    if not condition: raise ValueError(why)
def parse(p):
    return [json.loads(s) for s in p.read_text(encoding='utf-8-sig').splitlines()]
def index(rows):
    d={r['id']:r for r in rows}
    check(len(d)==len(rows),'Duplicate id')
    return d
def lower(w):
    return w.casefold().replace('’',"'")
def norm(s):
    return [lower(w) for w in RX.findall(s)]

def load():
    manifest=json.loads((DATA/'build.json').read_text())['sha256']
    for f in ['dev.inputs.jsonl','dev.gold.jsonl']:
        check(manifest[f]==digest(DATA/f),'Changed dev data '+f)
    gold=index(parse(DATA/'dev.gold.jsonl'))
    dev=index(parse(DATA/'dev.inputs.jsonl'))
    rows=parse(HERE/'inputs.jsonl')
    cases=index(rows)
    check(len(rows)==72 and len(set(r['group'] for r in rows))==24,'Expected 24 dev groups')
    for j in range(0,len(rows),3):
        batch=rows[j:j+3]
        check(tuple(r['task'] for r in batch)==TASKS and len({r['id'].rsplit('/',1)[0] for r in batch})==1,'Invalid triple')
    for key,r in cases.items():
        check(dev.get(key)==r,'Input or prompt drift '+key)
        check(judge(r,gold[key]['completion'],gold[key]['completion'],'stop')['raw_valid'],'Reference violates task '+key)
    return cases,{i:gold[i]['completion'] for i in cases}

def validate(log,cases):
    by_id=index(log)
    check(list(by_id)==list(PROBES)+list(cases),'Incomplete, unexpected or out-of-order requests')
    cfg={f:log[0][f] for f in ('model','runtime','inputs','temperature','max_tokens','seed')}
    check(all(SHA.fullmatch(cfg[f]) for f in ('model','runtime','inputs')),'Invalid hash')
    check(cfg['inputs']==digest(HERE/'inputs.jsonl'),'Mismatched prompt bytes')
    check((cfg['temperature'],cfg['max_tokens'],cfg['seed'])==(0,96,11),'Unexpected decoding')
    for r in log:
        check(all(r[k]==v for k,v in cfg.items()),'Run changed settings')
        check(isinstance(r['out'],str) and isinstance(r['ms'],(int,float)) and math.isfinite(r['ms']) and r['ms']>=0,'Invalid result')
        check(isinstance(r['stop'],str),'Missing stop metadata')
        use=r['usage']
        check(use['prompt_tokens']+use['completion_tokens']==use['total_tokens'] and 0<=use['completion_tokens']<=96,'Token mismatch')
    cfg['probe_results']={k:by_id[k]['out']==v and by_id[k]['stop']=='stop' for k,v in PROBES.items()}
    return cfg,{i:by_id[i] for i in cases}

def compare_config(a,b,attest):
    for f in ('runtime','temperature','max_tokens','seed','inputs'):
        check(a[f]==b[f],f+' differs')
    check(a['model']!=b['model'],'Same artifact hash in both arms')
    check(attest['base']['model']==a['model'] and attest['adapted']['model']==b['model'],'Unbound manifest')
    for k in ('base_revision','tokenizer_sha256','template_sha256','precision','device','runner_sha256','reasoning','context','threads','tools','memory'):
        x,y=attest['base'][k],attest['adapted'][k]
        check(x==y and x is not None and x!='','Unmatched or empty '+k)
        if k.endswith('_sha256'): check(SHA.fullmatch(x),'Invalid hash '+k)
    m=attest['base']
    check(m['runner_sha256']==digest(HERE/'run.py'),'Runner revision mismatch')
    check((m['reasoning'],m['context'],m['threads'],m['tools'],m['memory'])==('off',2048,6,[],False),'Unmatched protocol')
    # Failed sanity items remain in provenance. Never silently drop the inferior arm.
    return all(a['probe_results'].values()) and all(b['probe_results'].values())

def edits(guess,y):
    row=list(range(len(y)+1))
    for j,c in enumerate(guess):
        new=[j+1]
        for i,g in enumerate(y):
            new.append(min(row[i+1]+1,new[-1]+1,row[i]+int(g!=c)))
        row=new
    return row[-1]

def judge(r,y,guess,stop):
    t=RX.findall(guess); gt=RX.findall(y); cue=r['prefixes']; draft=r['draft']
    oklen=len(t)==len(cue)
    active=[j for j,a in enumerate(r['locks']) if a is None]
    errors=[]
    if stop!='stop': errors.append('not_finished')
    if not oklen: errors.append('word_count')
    if oklen:
        if any(not lower(w).startswith(lower(c)) for w,c in zip(t,cue)):errors.append('prefix')
        if any(v is not None and lower(v)==lower(w) for w,v in zip(t,r['rejected'])):errors.append('repeated')
        if any(v is not None and v!=w for w,v in zip(t,r['locks'])):errors.append('lock')
    accepted=not errors
    rendered=guess if accepted else None
    if draft is not None and accepted:
        tokens=iter(t)
        rendered=RX.sub(lambda _:next(tokens),draft)
    if draft is not None and RX.split(draft)!=RX.split(guess):errors.append('layout')
    # A lower-is-better correction diagnostic. The writer may keep editing the current draft.
    source=draft if draft is not None else ' '.join(cue)
    direct=edits(source,y)
    remaining=edits(rendered,y) if accepted else direct
    return dict(raw_valid=not errors,raw_exact=(guess==y and stop=='stop'),
                word_exact=norm(guess)==norm(y) and stop=='stop',
                gated_valid=accepted,gated_exact=rendered==y,accepted=rendered,
                editable=len(active),correct_editable=sum(lower(t[j])==lower(gt[j]) for j in active) if accepted else 0,
                unchanged_draft=guess==draft,defects=errors,
                direct_edits=direct,remaining_edits=remaining,
                optimistic_edits=min(direct,1+remaining) if accepted else direct)

def evaluate(data,cases,gold):
    scores={k:judge(r,gold[k],data[k]['out'],data[k]['stop']) for k,r in cases.items()}
    summary={}
    for task in TASKS:
        subset=[k for k,r in cases.items() if r['task']==task]
        rows=[scores[k] for k in subset]
        ms=sorted(data[k]['ms'] for k in subset)
        summary[task]=dict(n=len(rows),ms_p50=round(statistics.median(ms),4),ms_p95=round(ms[math.ceil(.95*len(ms))-1],4),
                           defects=dict(Counter(t for v in rows for t in v['defects'])),
                           **{metric:sum(v[metric] for v in rows) for metric in ('raw_valid','raw_exact','word_exact','gated_valid','gated_exact','editable','correct_editable','unchanged_draft','direct_edits','remaining_edits','optimistic_edits')})
        if 'usage' in data[subset[0]]:
            summary[task]['tokens']=sum(data[k]['usage']['total_tokens'] for k in subset)
    return dict(summary=summary,by_id=scores)

def paired(results,cases):
    rng=random.Random(1312)
    deltas={}
    for task in TASKS:
        ids=[k for k,r in cases.items() if r['task']==task]
        deltas[task]={}
        for metric in ('raw_exact','word_exact','gated_exact','gated_valid','optimistic_edits'):
            d=[results['adapted']['by_id'][k][metric]-results['base']['by_id'][k][metric] for k in ids]
            samples=sorted(sum(rng.choices(d,k=len(d)))/len(d) for _ in range(5000))
            deltas[task][metric]=dict(mean=sum(d)/len(d),interval=[samples[125],samples[4874]])
    return deltas

def replay(base=HERE/'q4.jsonl',browser=HERE/'browser.jsonl',adapted=None,attestation=None):
    cases,gt=load()
    meta,data=validate(parse(base),cases)
    results={'base':evaluate(data,cases,gt)}
    provenance={'base':meta,'base_log':digest(base),'gold':digest(DATA/'dev.gold.jsonl')}
    if adapted:
        check(attestation is not None,'Provide matched configuration manifest')
        attest=json.loads(attestation.read_text(encoding='utf8'))
        mi,di=validate(parse(adapted),cases)
        provenance.update(adapted=mi,attestation=attest,adapted_log=digest(adapted),
                          both_probes_pass=compare_config(meta,mi,attest))
        results['adapted']=evaluate(di,cases,gt)
        results['paired_adapted_minus_base']=paired(results,cases)
    logs=parse(browser)
    check(len(logs)==len(cases)*4,'Wrong browser row count')
    info=dict(inputs=meta['inputs'],model=digest(HERE.parent/'model'/'weights.js'),engine=digest(HERE.parent/'model'/'engine.js'),node=logs[0]['node'])
    check(all(r[k]==v for r in logs for k,v in info.items()),'Browser artifact or input mismatch')
    provenance.update(browser=info,browser_log=digest(browser))
    for mode in ('static','adaptive'):
        for rank in ('likelihood','effort'):
            values=index([r for r in logs if (r['mode'],r['ranking'])==(mode,rank)])
            check(list(values)==list(cases),'Browser request ID mismatch')
            results[mode+'_'+rank]=evaluate(values,cases,gt)
    return dict(provenance=provenance,results=results)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--base',type=Path,default=HERE/'q4.jsonl')
    parser.add_argument('--browser',type=Path,default=HERE/'browser.jsonl')
    parser.add_argument('--adapted',type=Path)
    parser.add_argument('--attestation',type=Path)
    parser.add_argument('--out',type=Path)
    args=parser.parse_args()
    report=replay(args.base,args.browser,args.adapted,args.attestation)
    if args.out:
        with args.out.open('x',encoding='utf8',newline='\n') as f:print(json.dumps(report,indent=1),file=f)
    else:
        check(not args.adapted,'Use --out with a new path for comparisons')
        check(report==json.loads((HERE/'scores.json').read_text(encoding='utf8')),'Replay differs')
    for arm,v in report['results'].items():print(arm,v.get('summary',v))
