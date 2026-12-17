"""Stage only approved files, optionally build Kaggle metadata. Never uploads."""
import hashlib,json,re,shutil,sys
from pathlib import Path
here=Path(__file__).resolve().parent
lock=json.loads((here/'selection.json').read_bytes())
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
src,out=map(Path,sys.argv[1:3])
model='OwnWords-2B-Q4_K_M.gguf'
for file,key in [(model,'gguf'),('chat_template.jinja','template')]:
    if sha(src/file)!=lock[key]:raise ValueError(file)
if sha(src/'LICENSE')!=json.loads((here/'artifact-audit.json').read_bytes())['reference_files']['LICENSE']:raise ValueError('LICENSE')
for name in ['HuggingFace','Kaggle']:
    folder=out/name
    folder.mkdir(parents=True,exist_ok=True)
    names=[model,'chat_template.jinja','LICENSE','NOTICE.txt','README.md','model.json']
    if set(p.name for p in folder.iterdir())-set(names+['SHA256SUMS','model-instance-metadata.json'] if name=='Kaggle' else names+['SHA256SUMS']):raise ValueError('unexpected release file')
    for file in names:
        source=here/'MODEL_CARD.md' if file=='README.md' else here/file if file=='NOTICE.txt' else src/file
        if file=='model.json':
            meta=json.loads(source.read_bytes())
            assert set(meta)=={'model','protocol','sha256','template','reference','source_run'}
            assert meta['sha256']==lock['gguf'] and meta['template']==lock['template'] and meta['source_run']==lock['run']
        if not (folder/file).exists() or sha(folder/file)!=sha(source):shutil.copyfile(source,folder/file)
    (folder/'SHA256SUMS').write_bytes(''.join(sha(folder/f)+'  '+f+'\n' for f in names).encode())
assert sha(out/'HuggingFace/SHA256SUMS')==sha(out/'Kaggle/SHA256SUMS')
if len(sys.argv)>3:
    owner=sys.argv[3]
    assert re.fullmatch('[a-zA-Z0-9_-]+',owner)
    card=(here/'MODEL_CARD.md').read_text(encoding='utf8').split('---',2)[2].strip()
    (out/'Overview').mkdir(exist_ok=True)
    shared={'ownerSlug':owner,'licenseName':'Apache 2.0'}
    def write(file,obj):
        (out/file).write_text(json.dumps({**shared,**obj},indent=2),encoding='utf8')
    write('Overview/model-metadata.json',dict(title='OwnWords 2B',slug='ownwords-2b',isPrivate=False,
        subtitle='English draft repair and word completion for writer-controlled assistive communication',description=card))
    write('Kaggle/model-instance-metadata.json',dict(modelSlug='ownwords-2b',instanceSlug='q4-k-m',framework='GGUF',
        overview='Text-only Q4_K_M GGUF for local llama.cpp inference. Validate every edit and require writer confirmation.',
        usage=card.split('## Run locally')[1].split('## Provenance')[0].strip(),fineTunable=False,trainingData=[],
        modelInstanceType='ExternalVariant',externalBaseModelUrl='https://huggingface.co/Qwen/Qwen3.5-2B'))
print('Release manifest',sha(out/'HuggingFace/SHA256SUMS'))
