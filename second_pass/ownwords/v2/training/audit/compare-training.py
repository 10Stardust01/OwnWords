"""Compare the selected run's private JSONL export with the public pre-rewrite curriculum."""
from pathlib import Path
import sys, json, collections, hashlib
sys.path.insert(0, str(Path(__file__).parent / '..'))
from curriculum import build
a, lineage, _ = build()
with open(sys.argv[1], encoding='utf-8') as f:
    b=[dict(prompt=x['original_prompt'],completion=x['original_completion']) for x in map(json.loads,f)]
def ref(x):
    return x['prompt'],x['completion']
def count(a,b,func):
    return sum((collections.Counter(map(func,a)) & collections.Counter(map(func,b))).values())
def task(x):
    p=x['prompt']
    if '\nDraft: ' in p:return 'repair'
    if '\nInitials:' in p:return 'initials'
    return 'completion'
def fingerprint(a):
    return hashlib.sha256(''.join(json.dumps(x, ensure_ascii=False,sort_keys=True,separators=(',',':'))+'\n' for x in a).encode()).hexdigest()
print('Curriculum and export rows',len(a),len(b))
print('Same row, same position',sum(x==y for x,y in zip(a,b)))
print('Ordered reference JSONL SHA256',fingerprint(a))
print('Ordered export normalized to JSONL SHA256',fingerprint(b))
print('Multiset intersection of prompt and answer',count(a,b,ref))
print('Multiset intersection of task and answer',count(a,b,lambda x:(task(x),x['completion'])))
for k in ['initials','repair','completion']:
    p=[x for x in a if task(x)==k]
    q=[x for x in b if task(x)==k]
    print(k, 'pre-rewrite, export, identical pairs, identical task and answer',len(p),len(q),count(p,q,ref),count(p,q,lambda x:x['completion']))
# Restore the source ordering explicitly documented by curriculum.py and pilot_curriculum.py.
from curriculum import rank, rows, DATA
import re
old={ref(x):(m['source'],m['task']) for x,m in zip(a,lineage)}
def source_key(x):
    return (tuple(v for v in x['prompt'].splitlines() if v.startswith(('Partner: ','Writer: '))),x['completion'])
sources=collections.defaultdict(set)
for x,m in zip(rows(DATA/'train.jsonl'),rows(DATA/'train.lineage.jsonl')):
    if m['task']=='initial':
        sources[source_key(x)].add(m['source'])
restored=[]
for x in b:
    if ref(x) in old:
        sid,t=old[ref(x)]
    else:
        assert task(x)=='repair'
        found=sources[source_key(x)]
        assert len(found)==1,('ambiguous or unknown history and reference',len(found))
        sid=next(iter(found))
        cues=re.findall('^.+ with a different word starting with (.+)$',x['prompt'],re.M)
        assert cues
        t='prefix' if any(len(c)>1 for c in cues) else 'marked'
    restored.append((rank(sid+'/'+t+'/shuffle'),x))
assert len(set(k for k,_ in restored))==len(b)
canonical=fingerprint([x for _,x in sorted(restored)])
plan=json.loads((Path(__file__).parent/'../../evaluation/tm2-prospective-lock-plan.json').read_text(encoding='utf-8'))
expected=plan['source_materials_sha256']['primary']
print('Order restored per curriculum.py',canonical)
print('TM2 lock digest',expected)
print('Same digest',canonical==expected)
