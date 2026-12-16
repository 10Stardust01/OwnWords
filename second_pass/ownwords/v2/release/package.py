"""Build two private model payloads and a separate offline writer. No publishing code."""
import hashlib,json,pathlib,shutil,subprocess,sys,zipfile
P=pathlib.Path
here=P(__file__).resolve().parent
v2=here.parent
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def require(ok,msg):
    if not ok:raise ValueError(msg)
def write(p,obj):p.write_bytes((json.dumps(obj,indent=2,ensure_ascii=False)+'\n').encode())
def stage(src,out):
    audit=json.loads((here/'artifact-audit.json').read_bytes())
    model='OwnWords-2B-Q4_K_M.gguf'
    for name,desc in audit['files'].items():
        require(sha(src/name)==desc['sha256'],name)
    require(sha(src/'upstream/LICENSE')==audit['reference_files']['LICENSE'],'license')
    out.mkdir(parents=True,exist_ok=False)
    hubs=[out/'HuggingFace',out/'Kaggle']
    hf,kg=hubs
    hf.mkdir()
    for name in [model,'chat_template.jinja']:shutil.copyfile(src/name,hf/name)
    shutil.copyfile(src/'upstream/LICENSE',hf/'LICENSE')
    shutil.copyfile(here/'MODEL_CARD.md',hf/'README.md')
    shutil.copyfile(here/'NOTICE.txt',hf/'NOTICE.txt')
    write(hf/'model.json',dict(protocol='ownwords-repair-v1',model=model,sha256=audit['files'][model]['sha256'],
        template=audit['files']['chat_template.jinja']['sha256'],source_run=audit['source_run'],reference=audit['reference']))
    names=['LICENSE','NOTICE.txt','README.md','chat_template.jinja',model,'model.json']
    hashes={n:sha(hf/n) for n in names}
    (hf/'SHA256SUMS').write_bytes(''.join(sha256+'  '+n+'\n' for n,sha256 in hashes.items()).encode())
    shutil.copytree(hf,kg)
    hashes['SHA256SUMS']=sha(hf/'SHA256SUMS')
    for folder in hubs:
        require(set(p.name for p in folder.iterdir())==set(hashes),'unexpected release file')
        for n,h in hashes.items():require(sha(folder/n)==h,n)
    write(out/'private-handoff.json',dict(publication_authorized=False,hashes=hashes,
        kaggle=dict(title='OwnWords 2B',slug='ownwords-2b',instanceSlug='q4-k-m',format='GGUF',
        subtitle='English repair and completion for writer-controlled assistive communication'),
        pending=['participant owner slug','provider redistribution clearance','accepted Kaggle framework and license','coordination approval']))
    demo=out/'Writer'
    for name in ['ui/broker.cjs','inference/neural-reader.cjs','inference/replacement.cjs','core/bridge.cjs','release/start.cjs']:
        (demo/name).parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(v2/name,demo/name)
    subprocess.run(['node',str(v2/'ui/build.cjs'),str(demo/'release/writer')],check=True)
    shutil.copyfile(here/'DEMO.md',demo/'README.md')
    shutil.copyfile(here/'NOTICE.txt',demo/'NOTICE.txt')
    with zipfile.ZipFile(out/'Writer.zip','x',zipfile.ZIP_DEFLATED) as z:
        for file in sorted(demo.rglob('*')):
            if file.is_file():z.write(file,file.relative_to(out))
    print('Verified identical payloads',hashes['SHA256SUMS'])
if __name__=='__main__':stage(P(sys.argv[1]),P(sys.argv[2]))
