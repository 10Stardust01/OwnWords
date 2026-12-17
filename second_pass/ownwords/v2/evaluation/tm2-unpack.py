"""Extract exactly the audited fixture and manifest into local-only storage."""
import hashlib,json,sys,zipfile
from pathlib import Path
audit=json.loads(Path(__file__).with_name('tm2-locked-fixture-audit.json').read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
archive=Path(sys.argv[1])
if sha(archive.read_bytes())!=audit['archive_sha256']:raise ValueError('wrong archive')
out=Path('.local/ow2/tm2')
out.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(archive) as z:
    files={sha(data):data for data in (z.read(n) for n in z.namelist())}
    for name in ['fixture','manifest']:
        content=files[audit[name+'_sha256']]
        path=out/(name+'.json')
        if path.exists():
            if sha(path.read_bytes())!=sha(content):raise ValueError('existing member differs')
        else:
            with path.open('xb') as fp:fp.write(content)
print('Archive and two locked members verified.')
