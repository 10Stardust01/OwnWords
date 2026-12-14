"""Paired reader preflight. Run --sample, then --model PATH --out FRESH.jsonl.
A single isolated prompt per call, without retrieval or cross-request conversation."""
import argparse, hashlib, json, subprocess, time, secrets, urllib.request,os
from pathlib import Path
from collections import defaultdict
ROOT=Path(__file__).resolve().parent
LOCAL=ROOT.parents[2]/'.local'
def digest(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def sample():
    by=defaultdict(dict)
    for line in (ROOT.parent/'data/dev.inputs.jsonl').read_text(encoding='utf8').splitlines():
        r=json.loads(line); by[r['id'].rsplit('/',1)[0]][r['task']]=r
    cases=[]; seen=set()
    for k in sorted(by,key=lambda k:hashlib.sha256(('dev13/'+k).encode()).digest()):
        if len(by[k])!=3 or k.split('/')[0] in seen:continue
        seen.add(k.split('/')[0])
        cases.extend(by[k][s] for s in ('initial','marked','prefix'))
        if len(cases)==72:break
    assert len(cases)==72
    (ROOT/'inputs.jsonl').write_bytes(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in cases).encode())
    for task in ['initial','marked','prefix']:
        (ROOT/(task+'.json')).write_bytes(json.dumps({str(i//3):r['prompt'] for i,r in enumerate(cases) if r['task']==task},indent=1).encode())

def run(model,out):
    key=secrets.token_urlsafe(24)
    exe=LOCAL/'llama'/'llama-server.exe'
    port='18854'
    auth=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    auth.addheaders=[('Authorization','Bearer '+key)]
    url='http://127.0.0.1:'+port
    args=[str(exe),'-m',str(model),'-ngl','0','-t','6','-c','2048','-np','1','--no-webui','--offline','--host','127.0.0.1','--port',port,'--reasoning','off']
    inputs=ROOT/'inputs.jsonl'
    prompts=[dict(id='copy',prompt='Copy exactly this sentence and nothing else: I like green apples.'),dict(id='edit',prompt='Substitute the word red with blue. Output only the new sentence. The sky is red.')]
    prompts.extend(json.loads(l) for l in inputs.read_text(encoding='utf8').splitlines())
    info=dict(model=digest(model),runtime=digest(exe),inputs=digest(inputs),temperature=0,seed=11,max_tokens=96)
    with out.open('x',encoding='utf8',newline='\n') as f:
        proc=subprocess.Popen(args,env=dict(os.environ,LLAMA_API_KEY=key),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        try:
            for _ in range(180):
                if proc.poll() is not None: raise RuntimeError('Server did not start')
                try:
                    with auth.open(url+'/health',timeout=3) as res:
                        if res.status==200:break
                except OSError:time.sleep(.5)
            else: raise TimeoutError()
            for r in prompts:
                body=dict(messages=[{'role':'user','content':r['prompt']}],temperature=0,seed=11,max_tokens=96,cache_prompt=False)
                t=time.perf_counter()
                with auth.open(url+'/v1/chat/completions',json.dumps(body).encode(),timeout=180) as res:
                    a=json.load(res); c=a['choices'][0]
                row=dict(id=r['id'],out=c['message']['content'],ms=round(1000*(time.perf_counter()-t)),usage=a['usage'],stop=c['finish_reason'],**info)
                print(json.dumps(row),file=f,flush=True)
        finally:
            if proc.poll() is None:
                proc.terminate();proc.wait(timeout=20)
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--model',type=Path,default=LOCAL/'qwen.gguf')
    ap.add_argument('--sample',action='store_true')
    ap.add_argument('--out',type=Path)
    args=ap.parse_args()
    if args.sample: sample()
    if args.out: run(args.model,args.out)
