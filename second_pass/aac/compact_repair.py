"""Measure the compact model on the same strong first-stage repair states.
Uses a loopback-only, verified llama.cpp runtime. Generates only missing words."""
from prepare import ROOT,tokens
from repair import read
import subprocess, urllib.request, hashlib, time,json

def query(history,signal,prior):
    slots=[w for w in signal if not w.startswith('=')]
    template=' '.join(w[1:] if w.startswith('=') else w+'___' for w in signal)
    u="Fill each blank with a word that starts with the given letters. Give only the missing words in order, separated by spaces. Do not repeat the incorrect word.\nConversation:\n"+'\n'.join(history)+'\nRejected: '+prior+'\nReply: '+template+'\nMissing words:'
    grammar='root ::= '+' " " '.join(json.dumps(c)+" [a-z0-9']{0,19}" for c in slots)
    return u,grammar

def run():
    runtime=ROOT.parents[1]/'.local'
    with open(runtime/'qwen.gguf','rb') as f:
        assert hashlib.file_digest(f,'sha256').hexdigest()=='aaf42c8b7c3cab2bf3d69c355048d4a0ee9973d48f16c731c0520ee914699223'
    cmd=[str(runtime/'llama'/'llama-server.exe'),'-m',str(runtime/'qwen.gguf'),'-ngl','0','--offline','--no-webui',
         '--host','127.0.0.1','--port','18849','-c','2048','-np','1','-t','6','--reasoning','off']
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    url='http://127.0.0.1:18849'
    with (ROOT/'compact.jsonl').open('x') as out,(ROOT.parent/'.cache'/'repair.log').open('w') as log:
        p=subprocess.Popen(cmd,stdout=log,stderr=log,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        try:
            for _ in range(180):
                if p.poll() is not None: raise RuntimeError('Server stopped')
                try:
                    with opener.open(url+'/health',timeout=3) as r:
                        if r.status==200: break
                except OSError: time.sleep(.5)
            else: raise TimeoutError()
            for k,(history,sig,prior) in read('feedback.json').items():
                prompt,grammar=query(history,sig,prior)
                for seed,temp in [(11,0),(17,.7),(23,1.)]:
                    body=dict(messages=[dict(role='user',content=prompt)],grammar=grammar,temperature=temp,seed=seed,max_tokens=96)
                    start=time.perf_counter()
                    with opener.open(url+'/v1/chat/completions',json.dumps(body).encode(),timeout=150) as r:
                        a=json.load(r)
                    rec=dict(id=k,output=a['choices'][0]['message']['content'],temp=temp,seed=seed,
                             ms=round((time.perf_counter()-start)*1000),usage=a['usage'],finish=a['choices'][0]['finish_reason'])
                    print(json.dumps(rec),file=out,flush=True)
        finally:
            if p.poll() is None:
                p.terminate()
                p.wait(timeout=15)
if __name__=='__main__': run()
