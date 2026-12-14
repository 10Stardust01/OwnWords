"""Run from second_pass. Standard library only, no network calls."""
import hashlib, json,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path[:0]=[str(HERE/'aac'),str(HERE/'pilot')]
from prepare import sample,load,tokens
from repair import read,plan
import score,audit,controls
def verify(full=False):
    if not __debug__: raise RuntimeError('Enable assertions')
    assert score.simulate()==read('scores.json')
    assert read('controls.json')['blind_repair']['exact']==18
    assert json.loads((HERE/'pilot'/'results.json').read_text(encoding='utf-8-sig'))==audit.run()
    assert read('feedback.json')==plan()
    rows=read('reference.json')
    assert read('input.json')=={str(i):[r['context'],r['cue']] for i,r in enumerate(rows)}
    assert len({r['dialog'] for r in rows})==len(rows)==48
    obs=read('scores.json')['observations']
    assert sum(min(x['marked']['actions'],x['feedback']['actions']) for x in obs)==534
    assert all(len(read('memory.json')['by_dialogue'][k])==280 for k in ('both','static'))
    print('Blinded prediction and regression replays passed')
    if full:
        import memory,rank,build_train
        assert sample()==rows
        assert controls.measure()==read('controls.json')
        targets={' '.join(tokens(t['turn'])) for split in ('train','dev') for d in load(split) for t in d['turns']}
        assert not any(' '.join(x['target']) in targets for x in rows)
        assert build_train.build()==read('generation.json')
        print('Public inputs and draft generation match')
        for module in [memory,rank]:
            r=module.run()
            name=module.__name__+'.json'
            assert json.loads(json.dumps(r))==read(name),name
            print(name,'verified')
    if (HERE/'MANIFEST.sha256').exists():
        for line in (HERE/'MANIFEST.sha256').read_text().splitlines():
            digest,path=line.split('  ',1)
            assert hashlib.sha256((HERE/path).read_bytes()).hexdigest()==digest,path
        print('Package hashes verified')
if __name__=='__main__': verify('--corpus' in sys.argv)
