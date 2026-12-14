"""Score full, paired, one-shot completions. No model is called by this process."""
from collections import Counter, defaultdict
from pathlib import Path
import argparse
import gzip
import json
import random
import sys

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE.parent))
from preflight.score import DATA, SHA, check, digest, index, judge, norm, parse

TASKS = ('initial', 'marked', 'prefix')
RATE = ('raw_valid', 'raw_exact', 'word_exact', 'gated_valid', 'gated_exact')
SEED, REPS = 1729, 3000


def corpus(split):
    manifest = json.loads((DATA / 'build.json').read_bytes())['sha256']
    use = ['train.jsonl', split+'.inputs.jsonl', split+'.gold.jsonl']
    if split == 'test':
        use.append('dev.gold.jsonl')
    for f in use:
        check(digest(DATA / f) == manifest[f], 'Corpus drift '+f)
    cases, gold = [index(parse(DATA / f)) for f in use[1:3]]
    check(cases.keys() == gold.keys(), 'Bad reference join')
    answers = {k: r['completion'] for k, r in gold.items()}
    for k, r in cases.items():
        check(judge(r, answers[k], answers[k], 'stop')['raw_valid'], 'Invalid reference '+k)
    return cases, answers, {f: manifest[f] for f in use}


def load(path, cases, inputs):
    opener = gzip.open if path.suffix == '.gz' else open
    with opener(path, 'rt', encoding='utf-8-sig') as f:
        header = json.loads(next(f))
        rows = index([json.loads(line) for line in f])
    check(list(rows) == list(cases), 'Missing, unexpected or reordered ID')
    check(set(header) == {'mode', 'model', 'protocol'}, 'Invalid run header')
    cfg = header['protocol']
    check(all(SHA.fullmatch(x) for x in (header['model'], cfg['runtime'], cfg['runner'])), 'Invalid SHA-256')
    check(cfg['inputs'] == inputs and cfg['memory'] is False and cfg['limit'] == 1, 'Wrong protocol')
    for k, r in rows.items():
        check(set(r) == {'id', 'out', 'stop'} and isinstance(r['out'], str)
              and isinstance(r['stop'], str) and r['stop'], 'Invalid prediction '+k)
    return header, rows


def match(a, b):
    cfg = a['protocol']
    check(cfg == b['protocol'], 'Paired settings differ')
    pair = (a['mode'], b['mode'])
    if pair == ('static', 'adaptive'):
        check(a['model'] == b['model'] == digest(HERE.parent / 'model/weights.js')
              and cfg['runtime'] == digest(HERE.parent / 'model/engine.js')
              and cfg['runner'] == digest(HERE / 'run.cjs') and cfg['ranking'] == 'effort',
              'Local artifact or ranking mismatch')
    else:
        check(pair == ('base', 'adapted') and a['model'] != b['model'], 'Expected distinct export pair')
        for k in ('base_revision', 'tokenizer', 'template', 'precision', 'context', 'device',
                  'max_tokens', 'temperature', 'seed', 'reasoning', 'tools'):
            check(k in cfg and cfg[k] is not None and cfg[k] != '', 'Missing '+k)
        check(SHA.fullmatch(cfg['tokenizer']) and SHA.fullmatch(cfg['template'])
              and cfg['tools'] == [] and cfg['reasoning'] == 'off', 'Invalid inference settings')


def close_targets(answers, split):
    """Same criterion as data/verify_data.py, relative to earlier supervised targets."""
    def masked(text):
        tokens = norm(text)
        if len(tokens) >= 5:
            for j in range(len(tokens)):
                yield tuple(tokens[:j] + ['_'] + tokens[j+1:])
    sources = ['train.jsonl'] + (['dev.gold.jsonl'] if split == 'test' else [])
    prior = {pat for f in sources for r in parse(DATA / f) for pat in masked(r['completion'])}
    return {k for k, text in answers.items() if any(pat in prior for pat in masked(text))}


def totals(keys, scores):
    rows = [scores[k] for k in keys]
    return dict(defects=dict(Counter(d for s in rows for d in s['defects'])),
                **{m: sum(s[m] for s in rows) for m in (*RATE, 'correct_editable', 'editable')})


def deltas(keys, cases, a, b):
    # Within each resample, all turns of each drawn dialogue travel together in both arms.
    groups = defaultdict(list)
    for k in keys:
        groups[cases[k]['group']].append(k)
    counts = [len(ids) for ids in groups.values()]
    diffs = {metric: [sum(b[k][metric]-a[k][metric] for k in ids) for ids in groups.values()]
             for metric in RATE}
    rng = random.Random(SEED)
    boots = {m: [] for m in RATE}
    population = range(len(groups))
    for _ in range(REPS):
        draw = rng.choices(population, k=len(groups))
        n = sum(map(counts.__getitem__, draw))
        for m, d in diffs.items():
            boots[m].append(100*sum(map(d.__getitem__, draw))/n)
    report = {}
    for m, vals in boots.items():
        vals.sort()
        report[m] = dict(pp=round(100*sum(diffs[m])/len(keys), 4),
                         ci95=[round(vals[i], 4) for i in (REPS//40, -1-REPS//40)])
    return report


def score(split, left, right):
    cases, gold, data = corpus(split)
    inputs = data[split+'.inputs.jsonl']
    a, b = load(left, cases, inputs), load(right, cases, inputs)
    match(a[0], b[0])
    arms = [{k: judge(r, gold[k], rows[k]['out'], rows[k]['stop']) for k, r in cases.items()}
            for _, rows in (a, b)]
    near = close_targets(gold, split)
    result = {}
    for task in TASKS:
        keys = [k for k, r in cases.items() if r['task'] == task]
        clean = [k for k in keys if k not in near]
        def summary(ids):
            return dict(n=len(ids), groups=len({cases[k]['group'] for k in ids}),
                        left=totals(ids, arms[0]), right=totals(ids, arms[1]),
                        right_minus_left=deltas(ids, cases, *arms))
        result[task] = dict(all=summary(keys), without_near=summary(clean))
    return dict(split=split, data=data, judge=digest(HERE.parent/'preflight/score.py'),
                scorer=digest(__file__), seed=SEED, resamples=REPS, excluded_ids=sorted(near),
                runs=[dict(header=run[0], sha256=digest(path)) for run, path in ((a, left), (b, right))],
                results=result)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('split', choices=['dev', 'test'])
    cli.add_argument('--left', type=Path)
    cli.add_argument('--right', type=Path)
    cli.add_argument('--out', type=Path)
    args = cli.parse_args()
    check(bool(args.left) == bool(args.right), 'Supply both exports together')
    report = score(args.split, args.left or HERE/(args.split+'.static.jsonl.gz'),
                   args.right or HERE/(args.split+'.adaptive.jsonl.gz'))
    if args.out:
        with args.out.open('x', encoding='utf8', newline='\n') as f:
            print(json.dumps(report, indent=2), file=f)
    else:
        check(report == json.loads((HERE/(args.split+'.json')).read_bytes()), 'Replay differs')
    for task, subsets in report['results'].items():
        for name, item in subsets.items():
            print(task, name, item['n'], item['right_minus_left']['gated_exact'])
