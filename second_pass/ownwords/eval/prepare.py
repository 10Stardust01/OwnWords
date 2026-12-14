"""Build the offline dialogue feed directly from Vertanen's public original English data."""
import hashlib
import json
from pathlib import Path
import zipfile

HERE = Path(__file__).resolve().parent
ARCHIVE = HERE.parents[1] / '.cache' / 'turk.zip'
DIGEST = 'c5aaad77983f902f87b70b746982a855'
def prepare():
    if hashlib.md5(ARCHIVE.read_bytes()).hexdigest() != DIGEST:
        raise ValueError('Wrong corpus revision')
    feed = {}
    with zipfile.ZipFile(ARCHIVE) as z:
        for split, count in [('train', 859), ('dev', 280), ('test', 280)]:
            records = json.loads(z.read('turk/turk_'+split+'_orig.json'))
            assert len(records) == count
            feed[split] = {}
            for row in records:
                turns = row['turns']
                assert [t['id'] for t in turns] == ['A', 'B'] * 3
                feed[split][row['dialog']] = [t['turn'] for t in turns]
            assert len(feed[split]) == count
    cache = HERE / '.cache'
    cache.mkdir(exist_ok=True)
    (cache / 'feed.json').write_bytes(json.dumps(feed, ensure_ascii=True).encode())
    print('Read 859 train, 280 dev, 280 test dialogues from verified original English files.')
if __name__ == '__main__':
    prepare()
