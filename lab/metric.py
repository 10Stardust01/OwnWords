"""MetricWitness. Ordered rows are (ticket, requester, solved, human).
One immutable requester per ticket. Each update records the resulting status.
"""
from functools import lru_cache
from itertools import product
from collections import Counter
import sqlite3

ALPH = ('ETP', 'SA', 'HA', 'LA')
CODES = tuple(''.join(x) for x in product(*ALPH))
def expand(mask):
    if len(mask) != 4 or any(c not in a+'?' for c,a in zip(mask, ALPH)):
        raise ValueError(mask)
    return tuple(''.join(x) for x in product(*(a if c=='?' else c for c,a in zip(mask, ALPH))))

def execute(code, rows):
    grain, status, source, window = code
    if window == 'L':
        rows = {r[0]:r for r in rows}.values()
    keep = [r for r in rows if (status=='A' or r[2]) and (source=='A' or r[3])]
    if grain == 'E':
        return len(keep)
    return len({r[0 if grain=='T' else 1] for r in keep})

def sql_check(tables):
    with sqlite3.connect(':memory:') as db:
        db.execute("CREATE TABLE log(t INTEGER, p INTEGER, s INTEGER, h INTEGER)")
        n=0
        for rows in tables:
            db.execute('DELETE FROM log')
            db.executemany('INSERT INTO log VALUES(?,?,?,?)',rows)
            for code in CODES:
                g,s,h,l=code
                arg={'E':'*','T':'DISTINCT t','P':'DISTINCT p'}[g]
                q=f"""SELECT COUNT({arg}) FROM log WHERE (? OR s=1) AND (? OR h=1)
                      AND (? OR rowid IN (SELECT MAX(rowid) FROM log GROUP BY t))"""
                result=db.execute(q,(s=='A',h=='A',l=='A')).fetchone()[0]
                if result!=execute(code,rows):
                    raise AssertionError((rows,code,result))
                n+=1
    return n

def partitions(n):
    if not n:
        yield ()
        return
    for prev in partitions(n-1):
        for v in range(max(prev,default=-1)+2):
            yield prev+(v,)

def tables(bound=3):
    for n in range(1,bound+1):
        for tickets in partitions(n):
            for people in partitions(max(tickets)+1):
                for bits in product((0,1),repeat=n*2):
                    yield tuple((t,people[t],bits[2*i],bits[2*i+1]) for i,t in enumerate(tickets))

WORLDS=tuple(tables())
SIGNATURE={c:tuple(execute(c,t) for t in WORLDS) for c in CODES}
@lru_cache(None)
def classes(codes):
    by_sig={}
    for c in codes:
        by_sig.setdefault(SIGNATURE[c],c)
    return tuple(by_sig.values())

def action(mask, scope, rows):
    codes=expand(mask)
    vals={execute(c,rows) for c in codes}
    if scope=='once':
        return ('answer',next(iter(vals))) if len(vals)==1 else ('ask',None)
    if scope!='save':
        raise ValueError(scope)
    ids=classes(codes)
    return ('save',classes(CODES).index(next(c for c in classes(CODES)
        if SIGNATURE[c]==SIGNATURE[ids[0]]))) if len(ids)==1 else ('ask',None)

@lru_cache(None)
def witness(codes):
    """Minimize largest remaining class bucket, then rows, then canonical order."""
    ids=classes(codes)
    if len(ids)<2:
        return None
    def key(i):
        return max(Counter(SIGNATURE[c][i] for c in ids).values()), len(WORLDS[i]), i
    return WORLDS[min(range(len(WORLDS)),key=key)]

def dialogue(mask, truth, budget=2):
    candidates=expand(mask)
    transcript=[]
    for _ in range(budget):
        w=witness(candidates)
        if w is None:
            break
        answer=execute(truth,w)
        candidates=tuple(c for c in candidates if execute(c,w)==answer)
        transcript.append((w,answer))
        if not candidates:
            return 'conflict',transcript
    ids=classes(candidates)
    if len(ids)!=1:
        return 'defer',transcript
    return ('correct' if SIGNATURE[ids[0]]==SIGNATURE[truth] else 'wrong'),transcript
