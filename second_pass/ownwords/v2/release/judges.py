"""Build a judge-facing offline demo and aggregate evidence only. No uploads."""
import sys,hashlib,zipfile
from pathlib import Path
here=Path(__file__).resolve().parent
e=here.parent/'evaluation'
writer=Path(sys.argv[1])
assert hashlib.sha256(writer.read_bytes()).hexdigest()=='6884e9e92828e5f6f27a7148edb62c0f478de31b415d24b74d22c751571d7946'
with zipfile.ZipFile(sys.argv[2],'x',zipfile.ZIP_DEFLATED) as z:
    with zipfile.ZipFile(writer) as source:
        assert source.testzip() is None
        for name in source.namelist():
            assert name.startswith('Writer/') and '..' not in name
            if name!='Writer/NOTICE.txt':z.writestr(name,source.read(name))
    z.write(here/'NOTICE.txt','Writer/NOTICE.txt')
    z.write(here/'SUBMISSION.md','START-HERE.md')
    z.write(here/'MODEL_CARD.md','Model-card.md')
    z.write(writer.parent/'HuggingFace'/'LICENSE','LICENSE')
    for file in ['TM2-REPORT.md','TM2-AMENDMENT.md','tm2-results.json','final-results.json','tm2-locked-fixture-audit.json']:
        z.write(e/file,'Evidence/'+file)
with zipfile.ZipFile(sys.argv[2]) as z:
    assert z.testzip() is None
    print(len(z.namelist()),hashlib.sha256(Path(sys.argv[2]).read_bytes()).hexdigest())
