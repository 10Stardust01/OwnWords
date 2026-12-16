"""Offline comparison against an already downloaded public reference. Never loads pickle."""
import collections, hashlib, json, pathlib, sys, zipfile
import gguf, tokenizers
from jinja2.sandbox import ImmutableSandboxedEnvironment
P=pathlib.Path
def digest(p):
    with p.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()
def check(ok,detail):
    if not ok: raise ValueError(detail)
def load(p):return json.loads(p.read_bytes())
def verify(folder,archive):
    up=folder/'upstream'
    prior=load(P(__file__).resolve().parents[1]/'evaluation/2b-deployment-smoke-audit.json')
    rev=load(up/'revision.json')
    check(rev['sha']==prior['base_revision'] and rev['id']=='Qwen/Qwen3.5-2B','reference')
    check(rev['cardData']['license']=='apache-2.0','license')
    with zipfile.ZipFile(archive) as z:
        meta=json.loads(z.read('ownwords-2b-deployment/deployment-receipt.json'))
        check(meta['source_adapter_sha256']==prior['adapter_sha256'] and meta['source_run']==prior['run'],'source')
        check(meta['public_base_revision']==rev['sha'] and meta['quantization']=='Q4_K_M','recipe')
        for key,file in [('gguf','OwnWords-2B-Q4_K_M.gguf'),('template','chat_template.jinja')]:
            p=folder/file
            with z.open('ownwords-2b-deployment/'+file) as f: inside=hashlib.file_digest(f,'sha256').hexdigest()
            check(prior[key]['sha256']==digest(p)==inside==meta['files'][file]['sha256'] and p.stat().st_size==prior[key]['bytes'],file)
    config=load(up/'config.json')['text_config']
    reader=gguf.GGUFReader(str(folder/'OwnWords-2B-Q4_K_M.gguf'))
    field=lambda k:reader.fields[k].contents()
    check(field('general.architecture')=='qwen35','architecture')
    for a,b in [('block_count','num_hidden_layers'),('embedding_length','hidden_size')]:
        check(field('qwen35.'+a)==config[b],a)
    tensors=collections.Counter(t.tensor_type.name for t in reader.tensors)
    check(len(reader.tensors)==len(set(t.name for t in reader.tensors))==284 and tensors['Q4_K']==126,'tensor inventory')
    public=load(up/'tokenizer.json')
    tokens=field('tokenizer.ggml.tokens')
    merges=field('tokenizer.ggml.merges')
    hf=tokenizers.Tokenizer.from_file(str(up/'tokenizer.json'))
    ids=hf.get_vocab()
    mismatches=[i for w,i in ids.items() if tokens[i]!=w]
    check(not mismatches,('token IDs',len(mismatches),mismatches[:10]))
    check(public['model']['merges']==merges and len(tokens)==config['vocab_size'],'BPE')
    tok_config=load(up/'tokenizer_config.json')
    check(field('tokenizer.ggml.eos_token_id')==hf.token_to_id(tok_config['eos_token'])==248046,'chat EOS')
    check(field('tokenizer.ggml.padding_token_id')==hf.token_to_id(tok_config['pad_token'])==config['eos_token_id']==248044,'padding and text config')
    template=(folder/'chat_template.jinja').read_text(encoding='utf8')
    ref=(up/'chat_template.jinja').read_text(encoding='utf8')
    check(ref.replace("{%- if ns.multi_step_tool %}\n    {{- raise_exception('No user query found in messages.') }}\n{%- endif %}\n",'')==template,'template diff')
    env=ImmutableSandboxedEnvironment()
    renderers=[env.from_string(t) for t in (template,ref)]
    probes=['Replace Tuesday with Thursday.',"I’m here.  Café?",'Nørrebro 東京','A\nB','Please do not open the window.']
    for text in probes:
        a,b=[r.render(messages=[dict(role='user',content=text)],enable_thinking=False,add_generation_prompt=True) for r in renderers]
        check(a==b and hf.encode(a).ids==hf.encode(b).ids,'rendering')
    return dict(reference=rev['sha'],source_run=meta['source_run'],archive_sha256=digest(archive),
        reference_files={k:digest(up/k) for k in ['config.json','tokenizer_config.json','chat_template.jinja','tokenizer.json','LICENSE']},
        tensors=tensors,blocks=config['num_hidden_layers'],hidden=config['hidden_size'],tokens_checked=len(ids),
        extra_gguf_positions=len(tokens)-len(ids),merges=len(merges),text_config_eos=config['eos_token_id'],chat_eos=248046,rendered_probes=len(probes),
        embedded_matches_deployed=field('tokenizer.chat_template')==template if 'tokenizer.chat_template' in reader.fields else False,
        files=meta['files'],receipt_only_conversion=meta['summary'],provider_revision_verified=False,adapter_bytes_verified=False)
if __name__=='__main__':
    result=verify(P(sys.argv[1]),P(sys.argv[2]))
    with P(sys.argv[3]).open('x',encoding='utf8',newline='\n') as f:json.dump(result,f,indent=2);f.write('\n')
    print(result)
