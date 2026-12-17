"""Read provider exports via libarchive tar, without unpacking executable content."""
import hashlib,json,math,pathlib,subprocess,sys,collections
import numpy as np
P=pathlib.Path
here=P(__file__).resolve().parent
def sha(path):
    with path.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def read(path):return json.loads(path.read_bytes())
def require(cond,why):
    if not cond:raise ValueError(why)
def verify(arm,path,up,modeldir):
    ledger=read(here.parents[1]/'adaption/ledger.json')
    evidence=read(here.parent/'evaluation/2b-external-audit.json')['checkpoint']
    audit=read(here/'artifact-audit.json')
    runs={x['arm']:x['run_id'] for x in next(e for e in ledger['reconciliations'] if 'matched_format' in e)['matched_format']['arms']}
    runs['incumbent']=audit['source_run']
    run=runs[arm]
    incumbent=arm=='incumbent'
    archive=sha(path)
    if incumbent:require(archive==evidence['archiveSha256'],'wrong original archive')
    def tar(*args):return subprocess.check_output(['tar',*args])
    names=tar('-tf',str(path)).decode().splitlines()
    def get(name):
        matches=[x for x in names if x in (name,'./'+name)]
        require(len(matches)==1,name)
        return tar('-xOf',str(path),matches[0])
    cfg=json.loads(get('adapter_config.json'))
    r=64 if incumbent else 16
    require(cfg['peft_type']=='LORA' and cfg['r']==r and cfg['lora_alpha']==2*r and cfg['base_model_name_or_path'].split('/')[-1]=='Qwen3.5-2B','unexpected adapter')
    raw=get('adapter_model.safetensors')
    digest=hashlib.sha256(raw).hexdigest()
    if incumbent:require(digest==evidence['adapterSha256'],'adapter digest mismatch')
    size=int.from_bytes(raw[:8],'little')
    require(0<size<10**7,'header length')
    tensors=json.loads(raw[8:8+size]);tensors.pop('__metadata__',None)
    payload=memoryview(raw)[8+size:]
    types={'F32':'<f4','F16':'<f2','BF16':'<u2'}
    offset=total=0
    pairs=collections.defaultdict(dict)
    for name,t in sorted(tensors.items(),key=lambda x:x[1]['data_offsets'][0]):
        a,b=t['data_offsets'];dt=t['dtype'];shape=t['shape']
        require(a==offset and a<b<=len(payload) and len(shape)==2 and name.endswith('.weight'),name)
        vals=np.frombuffer(payload[a:b],dtype=types[dt])
        finite=np.all((vals&0x7f80)!=0x7f80) if dt=='BF16' else np.isfinite(vals).all()
        require(len(vals)==math.prod(shape) and finite,name)
        module,side,_=name.rsplit('.',2);pairs[module][side]=shape
        offset=b;total+=len(vals)
    require(offset==len(payload) and total>0,'size')
    dims={'down_proj':(6144,2048),'gate_proj':(2048,6144),'up_proj':(2048,6144),
          'k_proj':(2048,512),'v_proj':(2048,512),'o_proj':(2048,2048),'q_proj':(2048,4096)}
    for name,pair in pairs.items():
        x,y=dims[name.split('.')[-1]]
        require(pair=={'lora_A':[r,x],'lora_B':[y,r]},name)
    if incumbent:require(total==evidence['adapterParameters'] and len(tensors)==evidence['tensors'],'inventory')
    for name in ['config.json','tokenizer.json']:
        require(sha(up/name)==audit['reference_files'][name],name)
    cfg1=json.loads(get('config.json'))['text_config'];cfg2=read(up/'config.json')['text_config']
    diff=sorted(k for k in cfg2 if cfg1.get(k)!=cfg2[k])
    require(set(diff)<= {'use_cache'},diff)
    tok=json.loads(get('tokenizer.json'));base=read(up/'tokenizer.json')
    require(tok['model']['vocab']==base['model']['vocab'],'vocabulary')
    merges=lambda t:[' '.join(x) if isinstance(x,list) else x for x in t['model']['merges']]
    require(merges(tok)==merges(base),'merge rules')
    require(tok['added_tokens'][:len(base['added_tokens'])]==base['added_tokens'],'shared special tokens')
    extra=[x['content'] for x in tok['added_tokens'][len(base['added_tokens']):]]
    template=hashlib.sha256(get('chat_template.jinja')).hexdigest()
    require(template==audit['files']['chat_template.jinja']['sha256'],'template requires separate validation')
    if incumbent:
        for file,meta in audit['files'].items():require(sha(modeldir/file)==meta['sha256'],file)
    return dict(arm=arm,expectedRun=run,archiveSHA256=archive,adapterSHA256=digest,templateSHA256=template,
        base=cfg['base_model_name_or_path'],revision=cfg.get('revision'),textConfigDifferences=diff,
        rank=r,alpha=cfg['lora_alpha'],tensorCount=len(tensors),parameters=total,allFinite=True,
        sharedTokenIDs=len(base['model']['vocab'])+len(base['added_tokens']),extraSpecialTokens=extra,
        sharedMerges=len(merges(tok)),ggufSHA256=audit['files']['OwnWords-2B-Q4_K_M.gguf']['sha256'] if incumbent else None,
        provenance='Recorded export and GGUF hashes verified. Merge not rerun.' if incumbent else 'Run assignment supplied by operator. Confirm against download receipt before comparing.')
if __name__=='__main__':
    arm,archive,up,modeldir,out=sys.argv[1:]
    report=verify(arm,P(archive),P(up),P(modeldir))
    with P(out).open('x',encoding='utf8',newline='\n') as f:json.dump(report,f,indent=2);f.write('\n')
    print(report)
