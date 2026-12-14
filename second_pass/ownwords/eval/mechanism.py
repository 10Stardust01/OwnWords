"""Test whether the measured benefit survives a writer consulting only the first draft."""
from score import HERE, read, tokens, delta
import json
import pathlib
import sys

def compute(directory):
    rows=read(directory,'test')
    result={}
    for arm in ('personal','likelihood','context'):
        for width in (1,3):
            errors=0
            actions=0
            exact=0
            for r in rows:
                y=tokens(r['raw'])
                candidates=r[arm]['first'][:width]
                assert candidates
                missing=min((delta(y,words) for _,words in candidates),key=len)
                errors+=len(missing)
                exact+=int(not missing)
                # Initials, one selection, one confirmation, then open, suffix, close per miss.
                actions+=len(y)+2+sum(len(y[j])+1 for j in missing)
            result[arm+'_'+str(width)]=dict(errors=errors,actions=actions,exact=exact)
    differences=[result['likelihood_'+k]['actions']-result['personal_'+k]['actions'] for k in ('1','3')]
    result['break_even_first_only_fraction']=differences[1]/(differences[1]-differences[0])
    result['longer_than_32']=sum(len(tokens(r['raw']))>32 for r in rows)
    return result

if __name__=='__main__':
    d=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else HERE/'results'
    print(json.dumps(compute(d),indent=2))
