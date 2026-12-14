"""Pilot only. Never call these records a blind test."""
from random import Random
from metric import ALPH, expand

BASIC="""Encode a support metric in exactly four characters, in this order:
1 E count update rows, T count distinct tickets, P count distinct requesters.
2 S solved rows only, A any status.
3 H human-authored only, A any author.
4 L take the last update per ticket before filtering, A keep full history before filtering.
Use ? for EACH unresolved position. Request overrides current defaults. Ignore retired notes. Output only the code."""
GUIDE="""Treat the four choices independently even when counts coincide. Silence is unknown, not permission for all. Apply current settings first, then explicit changes. Corrections replace just the affected position. If a setting is explicitly undecided, clear it. A ticket can have multiple updates and one requester can have many tickets. Human refers to the update author, not the requester. Status is after each update."""
WORDS=[
 dict(E=['count updates','one per log entry','count individual edits'],
      T=['count unique tickets','one per case','deduplicate by ticket'],
      P=['unique requesters','count distinct customers','one per requester']),
 dict(S=['solved rows only','keep solved status only','exclude unsolved entries'],
      A=['any status','no status filter','include unsolved too']),
 dict(H=['human authors only','exclude bot edits','only staff writes'],
      A=['all authors','allow bots too','no author filter']),
 dict(L=['take the last row per ticket first','latest per case before filters','start with the final update of each ticket'],
      A=['scan full history','start from all revisions','look across the whole timeline'])]
SHIFT=[
 dict(E=['tally each change separately','one mark for each edit'],
      T=['a case can contribute at most once','use the number of different case IDs'],
      P=['collapse across cases filed by the same person','how many different people raised these']),
 dict(S=['drop anything still open on that line','only if marked resolved at that step'],
      A=['open and resolved both qualify','disregard the resolution state']),
 dict(H=['discard automated writes','limit to changes made by a person'],
      A=['machine edits are welcome alongside manual ones','authorship is immaterial']),
 dict(L=['discard superseded entries within each case up front','work on the closing snapshot of each case before selection'],
      A=['retain intermediate steps as well as the last','feed the unabridged change trail into selection'])]
SLOTS=['counting unit','status filter','author filter','history selection']

def generate(seed,n,shift=False):
    rng=Random(seed)
    vocab=SHIFT if shift else WORDS
    result=[]
    seen=set()
    while len(result)<2*n:
        gold=[rng.choice(a) for a in ALPH]
        for i in rng.sample(range(4),rng.choice([0,0,1,1,1,2,3])):
            gold[i]='?'
        k=rng.randrange(4)
        other=rng.choice([x for x in ALPH[k]+'?' if x!=gold[k]])
        old,default,request=[],[],[]
        if rng.random()<.6:
            j=rng.randrange(4)
            old.append(rng.choice(vocab[j][rng.choice(ALPH[j])]))
        for j,(a,c) in enumerate(zip(ALPH,gold)):
            if j==k:
                if rng.random()<.5:
                    default.append(rng.choice(vocab[j][rng.choice(a)]))
            elif c!='?':
                if rng.random()<.35:
                    default.append(rng.choice(vocab[j][c]))
                else:
                    if rng.random()<.4:
                        default.append(rng.choice(vocab[j][next(x for x in a if x!=c)]))
                    request.append(rng.choice(vocab[j][c]))
        request.append('{}')
        for parts in (default,request):
            rng.shuffle(parts)
        fmt=('Retired: '+', '.join(old)+'. ' if old else '')+'Current defaults: '+(', '.join(default) or 'none')+'. Request: '+', '.join(request)+'.'
        pair=[]
        for v in (gold[k],other):
            clause=(SLOTS[k]+' undecided') if v=='?' else rng.choice(vocab[k][v])
            mask=gold.copy()
            mask[k]=v
            pair.append(dict(group=f'{seed}-{len(result)//2}',text=fmt.format(clause),gold=''.join(mask),axis=k))
        if any(r['text'] in seen for r in pair):
            continue
        seen.update(r['text'] for r in pair)
        result.extend(pair)
    rng.shuffle(result)
    return result

def lex(text):
    """Strong grammar-aware rules for the training register."""
    import re
    mask=['?']*4
    text=text.lower().split('retired:')[-1] if 'retired:' not in text.lower() else text.lower().split('current defaults:')[-1]
    for segment in re.split('[.,]',text):
        for i,vocab in enumerate(WORDS):
            if SLOTS[i]+' undecided' in segment:
                mask[i]='?'
            for c,terms in vocab.items():
                if any(t in segment for t in terms):
                    mask[i]=c
    return ''.join(mask)
