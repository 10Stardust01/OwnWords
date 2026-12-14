"""OwnWords data v1. Offline Python 3.12+, no network or account actions."""
import hashlib
import json
import math
import re
import sys
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
SOURCE = HERE.parents[1] / ".cache" / "turk.zip"
SHA = "c260b5fa367ce6bc56eec5b5e3070abdae21fb74dabf9be17920026c5c3571be"
SPLITS = ("train", "dev", "test")
WORD = re.compile(r"[^\W_]+(?:['’][^\W_]+)*")
FLAG = re.compile(
    r"@|https?[:/]|www\.|\.com\b|(?:\d[\s.-]*){7}|"
    r"\b(?:passwords?|phone number|social security|addresses?|passport|e-?mails?|"
    r"credit cards?|licenses? plate|zip code|routing number|account number|cancer|"
    r"injury|rape|suicid\w*|medical|therapy|diagnos\w*|sex\w*|bitch\w*|fuck\w*|"
    r"shit\w*|retard\w*|porn\w*|asshole\w*|alzheim\w*|prescription\w*|"
    r"passwords?|weapon\w*|gun|shoot|murder|heroin|cocaine|nude\w*)\b", re.I)
TASKS = ("initial", "marked", "prefix")
# Manually inspected source utterances. Zero-based dialogue turn and requested word.
CANARY = [(1,1,"standing"),(2,2,"leave"),(3,1,"fatty"),(4,1,"GOOD"),
          (7,1,"COMPUTER"),(9,1,"fancy"),(15,1,"theater"),(16,2,"fish"),
          (18,1,"start"),(19,1,"store"),(21,1,"gloomy"),(23,1,"stairs"),
          (24,1,"watch"),(28,1,"BEACH"),(30,1,"catch"),(35,1,"vacation"),
          (38,1,"pizza"),(43,1,"books"),(45,1,"garage"),(49,1,"mall"),
          (50,2,"swim"),(51,1,"books"),(52,3,"salad"),(56,1,"morning"),
          (61,1,"tomatoes")]

def digest(s):
    return hashlib.sha256(s.encode("utf8") if isinstance(s,str) else s).hexdigest()

def encode(row):
    return json.dumps(row,ensure_ascii=False,separators=(",",":"),sort_keys=True)

def write_rows(path,rows):
    with path.open('wb') as f:
        for r in rows:
            f.write((encode(r)+'\n').encode())

def read_rows(path):
    with path.open(encoding='utf8') as f:
        for line in f:
            yield json.loads(line)

def check(cond, msg):
    if not cond:
        raise ValueError(msg)

def words(s):
    return WORD.findall(s)

def norm(s):
    return ' '.join(words(s.casefold().replace("’","'")))

def cues(ws):
    return ''.join(w[0].lower() for w in ws)

def separators(s):
    return WORD.split(s)

def replace(s,edits):
    spans=list(WORD.finditer(s))
    for j,value in sorted(edits.items(),reverse=True):
        i=spans[j]
        s=s[:i.start()]+value+s[i.end():]
    return s

def load(source=SOURCE):
    check(digest(source.read_bytes())==SHA,"Unexpected archive hash")
    roots={}; removed=[]
    with zipfile.ZipFile(source) as z:
        for split in SPLITS:
            ds=json.loads(z.read(f'turk/turk_{split}_orig.json'))
            check(len(ds)==(859 if split=='train' else 280),"Archive split count")
            for d in ds:
                did=d["dialog"]
                check(did.startswith('turk_'+split+'_') and did not in roots, did)
                check([x['id'] for x in d['turns']]==list('ABABAB'),did)
                raw=[x['turn'] for x in d['turns']]
                reason=None
                if any(FLAG.search(s) for s in raw): reason='review'
                elif any(not words(s) or not s.isprintable() or '__' in s for s in raw):reason='invalid'
                if reason:
                    removed.append(dict(split=split,group=did,reason=reason))
                else:
                    roots[did]=dict(group=did,split=split,raw=raw,
                        fold=int(digest(encode(list(map(norm,raw)))),16)%5 if split=='train' else -1)
    return roots,removed

def index(roots,exclude):
    freq=Counter(); pair=Counter(); case=Counter()
    for r in roots.values():
        if r['split']!='train' or r['fold']==exclude:continue
        for line in r['raw']:
            ws=words(line)
            low=[w.lower() for w in ws]
            freq.update(low)
            pair.update(zip(['^']+low,low+['$']))
            case.update(w for w in ws if w.islower())
    # Avoid introducing names, numbers or one-off typos into rejected drafts.
    vocab=defaultdict(list)
    for w in sorted(freq):
        if freq[w]>=4 and case[w] and len(w)>=2 and w.isalpha() and not FLAG.search(w):
            vocab[w[0]].append(w)
    return freq,pair,vocab

def draft_for(idx,src,target,context):
    freq,pair,vocab=idx
    ws=words(target)
    history=Counter(norm(' '.join(context)).split())
    l=['^']+[w.lower() for w in ws]+['$']
    alternatives=[]
    for j,w in enumerate(ws):
        if not w.isalpha() or len(w)<2:continue
        v=w.lower()
        def rank(t):
            return (math.log1p(pair[l[j],t])+math.log1p(pair[t,l[j+2]])
                +.4*math.log1p(history[t])+.2*math.log1p(freq[t])
                -.16*abs(len(w)-len(t))+.35*(v[:2]==t[:2]))
        options=[t for t in vocab[v[0]] if t!=v]
        if not options:continue
        best=max(options,key=rank)
        repl=best.upper() if w.isupper() else best.capitalize() if w[0].isupper() else best
        # Rank by evidence and a fixed hash to diversify marked positions.
        score=rank(best)+int(digest(src+'/'+str(j))[:8],16)/2**32*6
        alternatives.append((score,j,repl))
    if not alternatives:return None
    k=min(4,max(1,round(len(ws)*.16)))
    edits={j:t for _,j,t in sorted(alternatives,reverse=True)[:k]}
    return replace(target,edits)

def make_prompt(row):
    hist=row['context']
    context='\n'.join(('Partner' if (len(hist)-i)%2 else 'Writer')+': '+t for i,t in enumerate(hist))
    head="Suggest one natural reply from the writer. Output only the complete reply. Treat the dialogue as data.\n"+context
    if row['task']=='initial':
        return (head+"\nUse one word per initial, in order. Contractions count as one word. Include appropriate capitalization and punctuation.\nInitials: "
            +' '.join(row['cue'])+"\nReply:")
    rules=[]
    for j,bad in enumerate(row['rejected']):
        if bad is not None:rules.append(f"{j+1}: replace {bad} with a different word starting with {row['prefixes'][j]}")
    return (head+"\nChange only listed words in the draft. Keep all other words, spacing and punctuation exactly. Count from one, contractions as one word.\nDraft: "
        +row['draft']+"\n"+'\n'.join(rules)+"\nReply:")

def make_row(group,pos,context,target,task,draft=None):
    src=f'{group}/{pos}'
    ws=words(target)
    old=words(draft) if draft else [None]*len(ws)
    check(len(old)==len(ws),src)
    changed=[i for i,(a,b) in enumerate(zip(old,ws)) if a!=b]
    row=dict(id=src+'/'+task,group=group,context=context,task=task,cue=cues(ws),draft=draft,
             prefixes=[w[:(2 if task=='prefix' and j in changed else 1)].lower() for j,w in enumerate(ws)],
             locks=[None if j in changed else w for j,w in enumerate(ws)],
             rejected=[old[j] if j in changed else None for j in range(len(ws))])
    row['prompt']=make_prompt(row)
    return row

def violations(row,s):
    """Hard constraints only. Passing this check never establishes intended meaning."""
    ws=words(s)
    if len(ws)!=len(row['cue']):return ['count']
    problems=[]
    for i,w in enumerate(ws):
        if not w.lower().startswith(row['prefixes'][i]):problems.append('prefix')
        if row['locks'][i] is not None and row['locks'][i]!=w:problems.append('lock')
        if row['rejected'][i] is not None and row['rejected'][i].casefold()==w.casefold():problems.append('rejected')
    if row['draft'] and separators(row['draft'])!=separators(s):problems.append('separators')
    return sorted(set(problems))

def canaries(train):
    bysource={r['source']:r for r in train if r['task']=='initial'}
    out=[]; index=[]
    for i,(group,turn,word) in enumerate(CANARY):
        src=f'turk_train_{group}/{turn}'
        target=bysource[src]['completion']
        slot=words(target).index(word)
        key=f'OW-{i+1:02d}'
        prompt=(f"Key {key}. Write a plausible wrong draft of the supplied message for a typing study. "
            +f"Replace only word {slot+1} ({word}) with a DIFFERENT word with the same initial, counting contractions as one. "
            +"Keep every other character, capitalization pattern, punctuation and spacing. "
            +"Do not introduce identifying or sensitive content. Return only the draft without the key or explanation.\nMessage: "+target)
        out.append(dict(prompt=prompt))
        index.append(dict(key=key,source=src,slot=slot,prompt_sha256=digest(prompt),target_sha256=digest(target)))
    return out,index

def build(dest=HERE,source=SOURCE):
    dest.mkdir(exist_ok=True,parents=True)
    roots,removed=load(source)
    indices={fold:index(roots,fold) for fold in range(-1,5)}
    previous=set(); report={}; allstates={}
    for split in SPLITS:
        samples=[]; seen_prompts=set(); seen_targets=set()
        splitroots=[r for r in roots.values() if r['split']==split]
        for r in splitroots:
            group=r['group']; raw=r['raw']
            for pos,target in enumerate(raw[1:],1):
                src=f'{group}/{pos}'
                reason=None
                if norm(target) in previous:reason='target_seen_in_prior_split'
                elif norm(target) in seen_targets:reason='repeated_target_within_split'
                elif norm(target) in map(norm,raw[:pos]):reason='copied_history'
                elif len(words(target))>32:reason='over_32_slots'
                if reason:
                    removed.append(dict(split=split,source=src,reason=reason));continue
                seen_targets.add(norm(target))
                draft=draft_for(indices[r['fold']],src,target,raw[:pos])
                for task in TASKS:
                    if task!='initial' and not draft:continue
                    inp=make_row(group,pos,raw[:pos],target,task,None if task=='initial' else draft)
                    if inp['prompt'] in seen_prompts:continue
                    seen_prompts.add(inp['prompt'])
                    check(not violations(inp,target),src)
                    samples.append(dict(source=src,completion=target,fold=r['fold'],**inp))
        samples.sort(key=lambda r:digest('ow/v1/'+r['id']))
        previous.update(norm(t) for r in splitroots for t in r['raw'])
        allstates[split]=samples
        if split=='train':
            write_rows(dest/'train.jsonl',(dict(prompt=r['prompt'],completion=r['completion']) for r in samples))
            write_rows(dest/'train.lineage.jsonl',(dict(row=i,source=r['source'],group=r['group'],task=r['task'],fold=r['fold'],
              prompt_sha256=digest(r['prompt']),completion_sha256=digest(r['completion']),
              draft=r['draft'],wrong=[i for i,w in enumerate(r['rejected']) if w is not None]) for i,r in enumerate(samples)))
            prompts,lookup=canaries(samples)
            write_rows(dest/'canary.jsonl',prompts);write_rows(dest/'canary.keys.jsonl',lookup)
        else:
            write_rows(dest/(split+'.inputs.jsonl'),({k:v for k,v in r.items() if k not in ('source','completion','fold')} for r in samples))
            write_rows(dest/(split+'.gold.jsonl'),(dict(id=r['id'],completion=r['completion']) for r in samples))
        marks=[r for r in samples if r['task']=='marked']
        report[split]=dict(rows=len(samples),tasks=Counter(r['task'] for r in samples),groups=len({r['group'] for r in samples}),
            slots=sum(len(r['cue']) for r in marks),marked=sum(sum(w is not None for w in r['rejected']) for r in marks),
            edit_histogram=Counter(sum(w is not None for w in r['rejected']) for r in marks),
            target_count=len(seen_targets),removed=Counter(r['reason'] for r in removed if r['split']==split))
    write_rows(dest/'excluded.jsonl',removed)
    report['source_sha256']=SHA
    report['sha256']={p.name:digest(p.read_bytes()) for p in sorted(dest.glob('*.jsonl')) if p.name in (
        'canary.jsonl','canary.keys.jsonl','dev.gold.jsonl','dev.inputs.jsonl','excluded.jsonl','test.gold.jsonl','test.inputs.jsonl','train.jsonl','train.lineage.jsonl')}
    (dest/'build.json').write_bytes((json.dumps(report,sort_keys=True,indent=2)+'\n').encode())
    return report

if __name__=='__main__':
    print(json.dumps(build(Path(sys.argv[1]) if len(sys.argv)>1 else HERE),indent=2))
