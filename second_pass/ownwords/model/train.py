"""Train a portable count LM on the original English Turk train split, Python 3.12."""
import argparse
from collections import Counter, defaultdict
from hashlib import sha256, md5
import json
from pathlib import Path
import re
import zipfile

ROOT = Path(__file__).resolve().parent
MEMBER = "turk/turk_train_orig.json"
ARCHIVE = ROOT.parents[1] / ".cache" / "turk.zip"
PATTERN = re.compile("[a-z0-9]+(?:'[a-z0-9]+)*")


def train(path):
    archive = Path(path).read_bytes()
    if md5(archive).hexdigest() != 'c5aaad77983f902f87b70b746982a855':
        raise ValueError("Expected the public Multilingual Turk v1 archive")
    with zipfile.ZipFile(path) as z:
        raw = z.read(MEMBER)
    dialogs = json.loads(raw)
    sequences = []
    casing = defaultdict(Counter)
    for d in dialogs:
        if not d["dialog"].startswith("turk_train_"):
            raise ValueError("Unexpected split")
        for turn in d['turns']:
            t = turn['turn'].replace('’', "'")
            ws = PATTERN.findall(t.lower())
            if not ws: continue
            sequences.append(ws)
            for token in re.findall("[A-Za-z0-9]+(?:'[A-Za-z0-9]+)*",t)[1:]:
                casing[token.lower()][token] += 1
    counts = Counter(w for ws in sequences for w in ws)
    vocab = [""] + sorted(counts, key=lambda w:(-counts[w],w))
    ids = {w:i for i,w in enumerate(vocab)}
    names={}
    for w,surface in casing.items():
        name,n=surface.most_common(1)[0]
        if n>=2 and n>=.8*surface.total() and name!=w and w in ids: names[ids[w]]=name
    triples=Counter()
    for ws in sequences:
        seq = [0, 0, *(ids[w] for w in ws), 0, 0]
        triples.update(zip(seq, seq[1:], seq[2:]))
    # The transition matrix is reconstructed from this trigram sufficient statistic.
    data = dict(version=1,source='Keith Vertanen, Multilingual Turk v1 (original English train), CC BY 4.0, doi:10.5281/zenodo.23565608',
                corpus_sha256=sha256(raw).hexdigest(),dialogues=len(dialogs),
                utterances=len(sequences),words=sum(counts.values()),
                vocab=vocab,caps=names,counts=[len(sequences)]+[counts[w] for w in vocab[1:]],
                triples=[x for key,n in sorted(triples.items()) for x in (*key,n)])
    text = ('/* Derived aggregate counts, Keith Vertanen, https://zenodo.org/records/23565608. '
            'CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ */\n'
            '(function(g,w){if(typeof module!=="undefined"&&module.exports){module.exports=w;}'
            'else g.OwnWordsWeights=w;})(globalThis,'
            +json.dumps(data,separators=(',',':'),sort_keys=True)+');\n')
    return data,text.encode('utf-8')


if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--archive',type=Path,default=ARCHIVE)
    cli.add_argument('--verify',action='store_true')
    args=cli.parse_args()
    model,asset=train(args.archive)
    dst=ROOT/'weights.js'
    if args.verify:
        if asset!=dst.read_bytes(): raise ValueError("Weights differ")
    else:
        dst.write_bytes(asset)
    print(json.dumps(dict(dialogues=model['dialogues'],turns=model['utterances'],words=model['words'],
                          vocab=len(model['vocab'])-1,trigrams=len(model['triples'])//4,
                          bytes=len(asset),sha256=sha256(asset).hexdigest()),indent=2))
