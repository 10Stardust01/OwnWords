"""Guard against accidental comparability, scoring and packaging regressions."""
import copy,json
from pathlib import Path
from score import HERE,load,parse,validate,judge,digest,replay,compare_config
def expect_rejection(fn):
    try:fn()
    except (ValueError,KeyError):return
    raise AssertionError('Accepted invalid experiment')
cases,gold=load()
pr=next(r for r in cases.values() if r['task']=='prefix')
ok=lambda guess:judge(pr,gold[pr['id']],guess,'stop')
assert ok(gold[pr['id']])['raw_exact']
assert not ok(pr['draft'])['gated_valid']
assert not ok('')['gated_valid']
assert not ok(gold[pr['id']].upper())['gated_valid']
trailing=ok(gold[pr['id']]+'!  ')
assert trailing['gated_exact'] and not trailing['raw_valid']
raw=parse(HERE/'q4.jsonl')
meta,_=validate(raw,cases)
assert all(meta['probe_results'].values())
expect_rejection(lambda:validate(raw[:-1],cases))
expect_rejection(lambda:validate(raw+[raw[-1]],cases))
for key,value in [('temperature',1),('model','a'*64),('inputs','b'*64),('runtime','d'*64),('ms',-10)]:
    broken=copy.deepcopy(raw);broken[-1][key]=value
    expect_rejection(lambda:validate(broken,cases))
# This fixture checks metadata rejection only. No model predictions are synthesized.
tag='7'*64
cfg=dict(tokenizer_sha256=tag,template_sha256=tag,precision='fixture',device='fixture',base_revision=tag,runner_sha256=digest(HERE/'run.py'),context=2048,threads=6,tools=[],memory=False,reasoning='off')
alt=dict(meta,model=tag)
attest=dict(base=dict(cfg,model=meta['model']),adapted=dict(cfg,model=tag))
assert compare_config(meta,alt,attest)
expect_rejection(lambda:compare_config(meta,meta,attest))
for k in cfg:
    broken=copy.deepcopy(attest)
    broken['base'][k]='unmatched'
    expect_rejection(lambda:compare_config(meta,alt,broken))
assert replay()==json.loads((HERE/'scores.json').read_text(encoding='utf8'))
print('Passed preflight replay, input/format constraints and mismatched-configuration rejection.')
