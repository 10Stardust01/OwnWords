"""Package this implementation over the unchanged earlier research archive."""
from pathlib import Path,PurePosixPath
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import hashlib,re,sys,tempfile,subprocess,os
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
NAME='OwnWords-implementation.zip'
BASE='OwnWords-research.zip'
PREV='4f2acd1f7613514d44399d07d6a73cfb4562080ffb38873f53a75b58c0943f97'
def sha(b):return hashlib.sha256(b).hexdigest()
def check(path):
    with tempfile.TemporaryDirectory() as scratch:
        dest=Path(scratch)
        with ZipFile(path) as zip:
            assert zip.testzip() is None
            for key in zip.namelist():
                assert (dest/key).resolve().is_relative_to(dest) and ':' not in key
            zip.extractall(dest)
        root=dest/'second_pass/ownwords'
        for f in root.rglob('*.md'):
            for raw in re.findall(r'\]\(([^)\s]+)\)',f.read_text('utf8')):
                link=raw.split('#')[0]
                if link and '://' not in link:
                    assert (f.parent/link).exists(),(f,link)
        for file in [root/'verify.py',dest/'second_pass/verify.py']:
            subprocess.run([sys.executable,'-B',str(file)],check=True,cwd=file.parent,env={**os.environ,'PYTHONUTF8':'1'})
        print('Clean extraction and prior evidence verified.',flush=True)
def build():
    if not __debug__:raise ValueError('Assertions required')
    assert sha((ROOT/BASE).read_bytes())==PREV
    with ZipFile(ROOT/BASE) as old:
        items={n:old.read(n) for n in old.namelist()}
    items['EARLIER-HANDOFF.md']=items.pop('START-HERE.md')
    for p in HERE.rglob('*'):
        rel=p.relative_to(HERE)
        if any(x in rel.parts for x in ('.cache','__pycache__','.git','node_modules')) or not p.is_file():continue
        assert p.suffix in {'.py','.js','.cjs','.md','.json','.gz','.jsonl','.css','.html'} or p.name=='.gitignore',rel
        assert not p.is_symlink() and p.resolve().is_relative_to(HERE)
        name=p.relative_to(ROOT).as_posix()
        assert name not in items,name
        items[name]=p.read_bytes()
    items['START-HERE.md']=b"""# OwnWords review package

Open [the working offline app](second_pass/ownwords/OwnWords.html) and choose **Try a repair**. Add the letter **c** to the selected prefix. The model proposes two changes while keeping all other wording intact.

- [Read the current implementation guide](second_pass/ownwords/README.md)
- [Read the scientific findings](second_pass/ownwords/SCIENCE.md)
- [Check the competition narrative and remaining gates](second_pass/ownwords/SUBMISSION.md)
- [Review platform costs and authorizations](second_pass/ownwords/adaption/OPERATIONS.md)

Run the following in the extracted root with Python 3.12 and Node 24.

~~~text
python -B second_pass/ownwords/verify.py
~~~

The top-level README and earlier handoff are historical records. The [previous study](second_pass/README.md) and the [MetricWitness fallback](README.md) retain their original manifests. Never upload the review archive as a dataset or release. It includes held-out answers, internal evidence and account estimates.
"""
    manifest=''
    for key,raw in sorted(items.items()):
        assert '..' not in PurePosixPath(key).parts and not key.startswith('/') and '\\' not in key
        if not key.endswith('.gz'):
            for sign in [b'X-Amz-'+b'Signature=',b'X-Amz-'+b'Credential=',b'BEGIN '+b'PRIVATE KEY',b'AKIA'+b'IOSFODNN7EXAMPLE']:
                assert sign not in raw,key
        manifest+=sha(raw)+'  '+key+'\n'
    items['IMPLEMENTATION.sha256']=manifest.encode()
    dest=ROOT/NAME
    with ZipFile(dest,'w') as out:
        for key in ['START-HERE.md']+sorted(set(items)-{'START-HERE.md'}):
            meta=ZipInfo(key,(2026,12,14,0,0,0))
            meta.external_attr=0o100644<<16
            out.writestr(meta,items[key],compress_type=ZIP_DEFLATED,compresslevel=8)
    print('Archive',len(items),'files,',dest.stat().st_size,'bytes, SHA-256',sha(dest.read_bytes()),flush=True)
    return dest
if __name__=='__main__':
    check(ROOT/NAME if '--verify' in sys.argv else build())
