"""Construct a blinded pilot from original English dialogues, never the generated variants."""
import hashlib,json,random,re,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parent
ARCHIVE=ROOT.parent/'.cache'/'turk.zip'
def tokens(s):
    return re.findall("[a-z0-9]+(?:'[a-z0-9]+)*",s.lower().replace("’","'"))
def load(split):
    assert hashlib.md5(ARCHIVE.read_bytes()).hexdigest()=='c5aaad77983f902f87b70b746982a855'
    with zipfile.ZipFile(ARCHIVE) as z:
        return json.loads(z.read('turk/turk_'+split+'_orig.json'))

def sample():
    rng=random.Random(131226)
    pool=load('test')
    cases=[]
    for item in rng.sample(pool,48):
        ts=item['turns']
        pos=rng.randrange(1,len(ts))
        past=[' '.join(tokens(t['turn'])) for t in ts[:pos]]
        target=tokens(ts[pos]['turn'])
        assert target
        cases.append(dict(dialog=item['dialog'],position=pos,context=past,
                          cue=''.join(x[0] for x in target),target=target))
    return cases

def dump(p,obj):
    (ROOT/p).write_bytes((json.dumps(obj,ensure_ascii=True,indent=1)+'\n').encode())
if __name__=='__main__':
    rows=sample()
    dump('input.json',{str(i):[r['context'],r['cue']] for i,r in enumerate(rows)})
    dump('reference.json',rows)
    print(len(rows),sum(len(r['target']) for r in rows))
