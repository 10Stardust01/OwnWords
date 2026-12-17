"""Optional offline GPU collector for original adapters. No model downloads or training."""
import argparse,hashlib,json,os,pathlib,subprocess,tempfile,time
P=pathlib.Path
def digest(b):return hashlib.sha256(b).hexdigest()
def canonical(obj):return json.dumps(obj,ensure_ascii=False,separators=(',',':'))
def require(ok,why):
    if not ok:raise ValueError(why)
def main():
    p=argparse.ArgumentParser(description=__doc__)
    for field in ['jobs','archive','receipt','base','output']:p.add_argument(field,type=P)
    p.add_argument('--preflight',action='store_true')
    args=p.parse_args()
    plan=json.loads(args.jobs.read_bytes());receipt=json.loads(args.receipt.read_bytes())
    arm=receipt['arm'];meta=plan['arms'][arm]
    require(meta['run']==receipt['expectedRun'],'run')
    known={'9dfc013860f04c8617537d3dcf212c8c34a8ba21a570161d1eb6abf2204aca60':646,
           'e3bf54532fac5979edfb5d6c4428ce87b686dc959f662e3f3585a7ed27aa8c4c':400}
    require(digest(canonical(plan['jobs']).encode())==plan['plan'] and len(plan['jobs'])==known[plan['plan']],'jobs')
    require(all(digest(j['prompt'].encode())==j['hash'] for j in plan['jobs']),'prompt hash')
    with args.archive.open('rb') as f:
        require(hashlib.file_digest(f,'sha256').hexdigest()==receipt['archiveSHA256'],'archive digest')
    require(args.base.name==plan['base'],'use a local pinned snapshot directory named by revision')
    cfg=json.loads((args.base/'config.json').read_bytes())
    require(cfg['text_config']['hidden_size']==2048 and cfg['text_config']['num_hidden_layers']==24,'base')
    with tempfile.TemporaryDirectory() as tmp:
        for name in ['adapter_config.json','adapter_model.safetensors']:
            members=subprocess.check_output(['tar','-tf',str(args.archive)]).decode().splitlines()
            selected=[s for s in members if s in (name,'./'+name)]
            require(len(selected)==1,'ambiguous archive')
            data=subprocess.check_output(['tar','-xOf',str(args.archive),selected[0]])
            if name.endswith('safetensors'):require(digest(data)==receipt['adapterSHA256'],'adapter')
            (P(tmp)/name).write_bytes(data)
        del data
        if args.preflight:
            print(arm,'verified plan, archive and adapter identity. No model loaded.')
            return
        os.environ['HF_HUB_OFFLINE']='1'
        import torch,transformers,peft
        require(torch.cuda.is_available() and torch.cuda.is_bf16_supported(),'requires BF16 CUDA')
        tok=transformers.AutoTokenizer.from_pretrained(args.base,local_files_only=True,trust_remote_code=False)
        base=transformers.AutoModelForImageTextToText.from_pretrained(args.base,local_files_only=True,trust_remote_code=False,dtype=torch.bfloat16,device_map={'':0})
        model=peft.PeftModel.from_pretrained(base,tmp,is_trainable=False,local_files_only=True).eval()
        loaded=[k for k,_ in model.named_parameters() if '.lora_A.' in k or '.lora_B.' in k]
        require(len(loaded)==receipt['tensorCount'],'module mismatch')
        runtime='adapter:'+plan['base']+':'+torch.cuda.get_device_name(0)+':'+str(torch.__version__)+':'+transformers.__version__+':'+peft.__version__
        header=dict(version=1,runtime=runtime,protocol=plan['protocol'],arm=arm,artifact=receipt['adapterSHA256'],plan=plan['plan'],alias=arm,**meta)
        def predict(text):
            torch.cuda.synchronize();start=time.perf_counter()
            prompt=tok.apply_chat_template([dict(role='user',content=text)],tokenize=False,enable_thinking=False,add_generation_prompt=True)
            ids=tok(prompt,return_tensors='pt',add_special_tokens=False).to('cuda')
            require(ids.input_ids.shape[1]+96<=2048,'context limit')
            with torch.inference_mode():
                out=model.generate(**ids,do_sample=False,max_new_tokens=96,use_cache=True,eos_token_id=[248044,248046],pad_token_id=248044)
            tail=out[0,ids.input_ids.shape[1]:].tolist()
            stop=bool(tail and tail[-1] in (248044,248046))
            raw=tok.decode(tail[:-1] if stop else tail,skip_special_tokens=False,clean_up_tokenization_spaces=False)
            ms=round((time.perf_counter()-start)*1000)
            return dict(raw=raw,ms=ms,reason='timeout' if ms>3000 else 'stop' if stop else 'length')
        for _ in range(2):predict('Warm up. Return OK.')
        with args.output.open('x',encoding='utf8',newline='\n') as f:
            print(canonical(header),file=f)
            for j in plan['jobs']:
                print(canonical(dict(key=j['key'],hash=j['hash'],**predict(j['prompt']))),file=f,flush=True)
if __name__=='__main__':main()
