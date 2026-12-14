"""Re-score supplied predictions, or regenerate them offline with --rebuild."""
import argparse
import gzip
import pathlib
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
RESULTS = HERE / 'results'

def run(*cmd):
    subprocess.run(cmd, check=True, cwd=HERE)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--rebuild', action='store_true',
                        help='Also require the original corpus archive and Node 24')
    options = parser.parse_args()
    if not options.rebuild:
        run(sys.executable, 'score.py', RESULTS, '--verify')
        print('Recorded predictions reproduce the summary.')
        return
    fresh = HERE / '.cache' / 'fresh'
    run(sys.executable, 'prepare.py')
    run(sys.executable, '../model/train.py', '--verify')
    run('node', 'fit.cjs', '--verify')
    for script in ['run.cjs', 'keys.cjs', 'cache-profile.cjs']:
        run('node', script, fresh)
    for name in ['dev', 'test', 'keyboard', 'cache', 'sessions']:
        file = name + '.jsonl.gz'
        if gzip.decompress((fresh / file).read_bytes()) != gzip.decompress((RESULTS / file).read_bytes()):
            raise RuntimeError('Regenerated predictions differ for ' + name)
    run(sys.executable, 'score.py', fresh)
    for file in ['summary.json', 'cachedev.json']:
        if (fresh / file).read_bytes() != (RESULTS / file).read_bytes():
            raise RuntimeError('Regenerated ' + file + ' differs')
    print('Verified both models, all prediction streams, cache tuning and summary.')

if __name__ == '__main__':
    main()
