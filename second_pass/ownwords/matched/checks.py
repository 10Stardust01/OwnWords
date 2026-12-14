"""Small positive and negative controls. No external runs or candidate artifacts."""
from score import load, judge, match, HERE, DATA, digest, index, parse
from copy import deepcopy
from tempfile import TemporaryDirectory
from pathlib import Path
import json


def rejects(fn):
    try:
        fn()
    except (ValueError, KeyError):
        return
    raise AssertionError('Invalid experiment accepted')


def main():
    # Case-sensitive locks, rejection independent of casing and a two-letter prefix.
    row = dict(draft='I  seek, tea!', prefixes=['i','se','t'], locks=['I',None,'tea'],
               rejected=[None,'seek',None])
    score = lambda guess, stop='stop': judge(row, 'I  see, tea!', guess, stop)
    assert score('I  see, tea!')['raw_exact']
    plain = score('I see tea')
    assert plain['gated_exact'] and plain['word_exact'] and plain['defects'] == ['layout']
    assert not score('i see tea')['gated_valid']
    assert not score('I SEEK tea')['gated_valid']
    assert not score('I sip tea')['gated_valid']
    assert not score('I see tea now')['gated_valid']
    assert not score('I  see, tea!', 'length')['gated_valid']
    # Synthetic header fixtures test the contract only.
    sha = 'a'*64
    cfg = dict(runtime=sha, runner=sha, memory=False, inputs=sha, limit=1, base_revision='fixture',
               tokenizer=sha, template=sha, precision='fixture', context=2048, device='fixture',
               max_tokens=96, temperature=0, seed=11, reasoning='off', tools=[])
    a = dict(model='b'*64, mode='base', protocol=cfg)
    b = dict(model='c'*64, mode='adapted', protocol=cfg)
    match(a,b)
    rejects(lambda: match(a,dict(b,model=a['model'])))
    for field in cfg:
        changed = deepcopy(b)
        changed['protocol'][field] = 'changed'
        rejects(lambda: match(a,changed))
    with TemporaryDirectory(dir=HERE) as tmp:
        file = Path(tmp)/'fixture.jsonl'
        item = dict(id='x', out='I see tea', stop='stop')
        def read(rows, inputs=sha):
            file.write_text('\n'.join(map(json.dumps, [a, *rows])), encoding='utf8')
            return load(file, {'x':row}, inputs)
        read([item])
        rejects(lambda: read([]))
        rejects(lambda: read([item, item]))
        rejects(lambda: read([dict(item,id='y')]))
        rejects(lambda: read([item], 'f'*64))
    # The larger local run must reproduce both arms of the smaller development preflight.
    inputs = DATA/'dev.inputs.jsonl'
    cases = index(parse(inputs))
    records = parse(HERE.parent/'preflight/browser.jsonl')
    for mode in ['static','adaptive']:
        _, rows = load(HERE/('dev.'+mode+'.jsonl.gz'), cases, digest(inputs))
        prior = [r for r in records if r['mode'] == mode and r['ranking'] == 'effort']
        assert len(prior)==72 and all(rows[r['id']]['out']==r['out'] for r in prior)
    print('Passed gate, lineage and configuration controls and 144 overlapping preflight comparisons.')


if __name__ == '__main__':
    main()
