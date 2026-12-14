"""Blind agent predictions. No latency or decoding settings are imputed."""
import json, sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
P=HERE.parent/'preflight'
sys.path.insert(0,str(P))
from score import load,judge,TASKS,digest

def read(path):
    def pairs(p):
        assert len(dict(p))==len(p)
        return dict(p)
    return json.loads(path.read_text(encoding='utf-8-sig'),object_pairs_hook=pairs)
def replay():
    cases,gold=load()
    by_id={}; summary={}; hashes={}
    for task in TASKS:
        prompts=read(P/(task+'.json'))
        answers=read(HERE/(task+'.json'))
        hashes[task]={'prompts':digest(P/(task+'.json')),'answers':digest(HERE/(task+'.json'))}
        assert set(prompts)==set(answers)=={str(i) for i in range(24)}
        keys=[k for k,r in cases.items() if r['task']==task]
        for j,key in enumerate(keys):
            assert prompts[str(j)]==cases[key]['prompt']
            out=answers[str(j)]
            assert isinstance(out,str) and out
            by_id[key]=judge(cases[key],gold[key],out,'stop')
        summary[task]={field:sum(by_id[k][field] for k in keys)
                       for field in ['raw_exact','word_exact','raw_valid','gated_exact','gated_valid','editable','correct_editable','direct_edits','remaining_edits']}
    return dict(hashes=hashes,summary=summary,by_id=by_id)
if __name__=='__main__':
    result=replay()
    file=HERE/'results.json'
    if '--save' in sys.argv:
        with file.open('x',encoding='utf8',newline='\n') as f:print(json.dumps(result,indent=2),file=f)
    else:assert result==read(file)
    print(json.dumps(result['summary'],indent=2))
