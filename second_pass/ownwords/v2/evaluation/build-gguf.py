"""Offline Windows conversion. Run with Python -B from repository root."""
import hashlib, json, math, shutil, struct, subprocess, sys
from pathlib import Path
import torch
from safetensors import safe_open
from safetensors.torch import load

root = Path('.local/ow2')
up = root/'upstream'
work = root/'final'
base = next(up.glob('*.safetensors'))
def sha(p):
    with p.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()

base_hash = sha(base)
assert base_hash == 'aa33250c4fc64891ddfaba3a314fd9542ea371843c387178b425fbcc5ed680b1'
for arm in sys.argv[1:]:
    assert arm in ('word','reply','mixed','base','original')
    label = 'original' if arm == 'base' else arm
    report = json.loads((Path(__file__).parent.parent/'release'/f'{label}-2b.json').read_text())
    archive = Path.home()/'Downloads'/f'OwnWords-{label}-2B.tgz'
    assert sha(archive) == report['archiveSHA256']
    def member(name):
        return subprocess.check_output(['tar','-xOf',archive,'./'+name])
    folder = work/arm
    merged = folder/'merged'
    merged.mkdir(parents=True,exist_ok=True)
    out = folder/'model.gguf'
    assert not out.exists()
    print('Merging',arm,flush=True)
    shutil.copyfile(up/'config.json',merged/'config.json')
    for name in ['tokenizer.json','tokenizer_config.json','chat_template.jinja','special_tokens_map.json']:
        (merged/name).write_bytes(member(name))
    adapter = {} if arm=='base' else load(member('adapter_model.safetensors'))
    with safe_open(base,framework='pt',device='cpu') as model, (merged/'model.safetensors').open('wb') as f:
        header = {'__metadata__':{'format':'pt'}}
        pos = 0
        for key in model.keys():
            shape = model.get_slice(key).get_shape()
            end = pos+2*math.prod(shape)
            header[key] = dict(dtype='F16',shape=shape,data_offsets=[pos,end])
            pos = end
        buf = json.dumps(header,separators=(',',':')).encode()
        buf += b' '*(-len(buf)%8)
        f.write(struct.pack('<Q',len(buf))+buf)
        for key in model.keys():
            t = model.get_tensor(key).half()
            stem = 'base_model.model.'+key.removesuffix('.weight')
            if stem+'.lora_A.weight' in adapter:
                a,b = (adapter.pop(stem+'.lora_'+x+'.weight') for x in 'AB')
                t.add_(((b@a)*(report['alpha']/report['rank'])).half())
                assert torch.isfinite(t).all()
            t.numpy().tofile(f)
            del t
        assert not adapter and f.tell()==8+len(buf)+pos
    with (folder/'conversion.log').open('w') as log:
        for cmd in [[sys.executable,'-B',work/'convert_hf_to_gguf.py',merged,'--outtype','f16','--no-mtp','--outfile',folder/'f16.gguf'],
                    [work/'quantizer/llama-quantize.exe',folder/'f16.gguf',out,'Q4_K_M','4']]:
            print(cmd[0],flush=True)
            subprocess.run(cmd,stdout=log,stderr=subprocess.STDOUT,check=True)
    receipt = dict(arm=arm,base=base_hash,adapter=None if arm=='base' else report['adapterSHA256'],
                   template=sha(merged/'chat_template.jinja'),artifact=sha(out),torch=str(torch.__version__),
                   f16=sha(folder/'f16.gguf'),quantizer=sha(work/'quantizer/llama-quantize.exe'))
    (folder/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
    print(receipt,flush=True)
