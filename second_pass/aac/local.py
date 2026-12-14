"""Local Windows pilot. Launch from second_pass. Server remains on loopback."""
import json,hashlib,subprocess,urllib.request,time,argparse
from pathlib import Path
from prepare import ROOT
def run(few=False):
    data=json.loads((ROOT/'input.json').read_text())
    runtime=ROOT.parents[1]/'.local'
    with open(runtime/'qwen.gguf','rb') as f:
        assert hashlib.file_digest(f,'sha256').hexdigest()=='aaf42c8b7c3cab2bf3d69c355048d4a0ee9973d48f16c731c0520ee914699223'
    cmd=[str(runtime/'llama'/'llama-server.exe'),'-m',str(runtime/'qwen.gguf'),'-ngl','0','--offline','--no-webui',
         '--host','127.0.0.1','--port','18849','-c','2048','-np','1','-t','6','--reasoning','off']
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    url='http://127.0.0.1:18849'
    with (ROOT/('few.jsonl' if few else 'q4.jsonl')).open('x') as out,(ROOT.parent/'.cache'/'server.log').open('w') as log:
        p=subprocess.Popen(cmd,stdout=log,stderr=log,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        try:
            for i in range(180):
                if p.poll() is not None: raise RuntimeError('Server stopped')
                try:
                    with opener.open(url+'/health',timeout=3) as r:
                        if r.status==200: break
                except OSError: time.sleep(.5)
            else: raise TimeoutError()
            for key,(past,cue) in data.items():
                prompt="Predict three different natural replies for a communication keyboard. Each letter of the initials is the first letter of exactly one word. Lowercase. Keep contractions. Put one suggestion per line. Example: ily means i love you.\nPrior turns:\n"+'\n'.join(past)+'\nInitials: '+cue+'\nReplies:'
                line=' " " '.join(json.dumps(c)+" [a-z0-9']{0,19}" for c in cue)
                grammar='root ::= line "\\n" line "\\n" line\nline ::= '+line
                body=dict(messages=[dict(role='user',content=prompt)],grammar=grammar,temperature=0,seed=11,max_tokens=256)
                if few:
                    intro="""Complete abbreviated replies using the conversation. Return exactly three different possible sentences, one per line. No labels, explanations or numbering. Use one word for each initial in order. Contractions count as one word.

Partner: How is the trip going?
Initials: wah
we're almost home
we are here
we're all happy

Partner: Who called?
Initials: iwm
it was mom
it was mike
it was me
"""
                    query=intro+'\nConversation:\n'+'\n'.join(past)+'\nInitials: '+cue
                    body=dict(messages=[dict(role='user',content=query)],temperature=0,seed=11,max_tokens=160)
                start=time.perf_counter()
                with opener.open(url+'/v1/chat/completions',json.dumps(body).encode(),timeout=180) as r:
                    a=json.load(r)
                record=dict(id=key,outputs=a['choices'][0]['message']['content'].splitlines(),
                            ms=round((time.perf_counter()-start)*1000),usage=a['usage'],finish=a['choices'][0]['finish_reason'])
                print(json.dumps(record),file=out,flush=True)
        finally:
            if p.poll() is None:
                p.terminate()
                p.wait(timeout=15)
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--few',action='store_true')
    run(ap.parse_args().few)
