"""Replay all checked-in results without network, training, access keys or user data."""
import hashlib, json, os, subprocess, sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor,as_completed
from bundle import package
ROOT=Path(__file__).resolve().parent
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def run(command):
    directory,script,*args=command
    runner=[sys.executable,'-B'] if script.endswith('.py') else ['node']
    p=subprocess.run(runner+[script,*args],cwd=ROOT/directory,capture_output=True,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1','PYTHONUTF8':'1'})
    if p.returncode:
        raise RuntimeError(str(command)+'\n'+(p.stdout+p.stderr).decode('utf8','replace')[-1700:])
    return directory+'/'+script+' '+' '.join(args)
def verify():
    if not __debug__:raise RuntimeError('Run Python with assertions enabled')
    assert (ROOT/'OwnWords.html').read_bytes()==package()
    rec=json.loads((ROOT/'adaption/ledger.json').read_bytes())
    assert digest(ROOT/'data/canary.jsonl')==rec['events'][0]['sha256']
    for row in rec['events'][1:]:
        f=ROOT/'adaption'/row['configuration']
        assert digest(f)==row['local_configuration_sha256'] and json.loads(f.read_bytes())['estimate'] is True
    assert sum(rec['contingent_allocation_only'].values())==rec['before']['credits']
    receipts=json.loads((ROOT/'adaption/receipts.json').read_bytes())
    assert receipts['after_upload']['row_count']==25 and receipts['after_upload']['status']=='awaiting_input'
    assert receipts['adaptive_data']['estimated_credits']==rec['events'][1]['estimated_credits']
    assert receipts['adaptive_data']['run_id'] is None and receipts['adaptive_data']['estimate']
    assert receipts['adaptive_data']['blueprint']==json.loads((ROOT/'adaption/pilot-estimate.json').read_bytes())['brand_controls']['blueprint']
    for stage in ('before','after'):
        quote=receipts['invent_'+stage]
        assert quote['estimate'] and quote['id'] is None and quote['available_credits']==rec[stage]['credits']
    manifest=ROOT.parent.parent/'IMPLEMENTATION.sha256'
    if manifest.exists():
        for row in manifest.read_text('utf8').splitlines():
            expected,rel=row.split('  ',1)
            file=(manifest.parent/rel).resolve()
            assert file.is_relative_to(manifest.parent) and digest(file)==expected,rel
        print('Archive hashes passed')
    tasks=[('.', 'tests.cjs'),('model','test.cjs'),('data','verify_data.py'),
        ('preflight','score.py'),('preflight','check_score.py'),('general','replay.py'),
        ('matched','checks.py'),('matched','score.py','dev'),('matched','score.py','test'),
        ('clarify','checks.cjs'),('clarify','score.cjs'),('clarify','sensitivity.cjs'),
        ('eval','replay.py'),('eval','mechanism.py'),('timing','score.py')]
    with ThreadPoolExecutor(max_workers=3) as pool:
        for task in as_completed(pool.submit(run,x) for x in tasks):
            print('PASS',task.result(),flush=True)
    print('All 15 checks passed. Offline bundle, local quote files and replay results agree.')
if __name__=='__main__':verify()
