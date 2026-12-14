"""Offline, CPU-only exploratory probe. Run from project root, no remote calls."""
import json, re, random, subprocess, time, urllib.request, hashlib, argparse
from pathlib import Path
from corpus import BASIC, GUIDE, generate

def cases():
    rows=[]
    for i,line in enumerate(Path('lab/challenge.txt').read_text(encoding='utf8').splitlines()):
        code,text=line.split('|')
        rows.append(dict(group='p'+str(i//2),text=text,gold=code))
    return rows

def tok(s):
    return set(re.findall('[a-z]+',s.lower()))
def nearby(text,train,k=3):
    w=tok(text)
    return sorted(range(len(train)),key=lambda i: -len(w & train[i]['bag'])/len(w | train[i]['bag']))[:k]

EXAMPLES="""Example 1. Count unique tickets, solved entries only, any writer, across all changes. => TSAA
Example 2. Defaults: human only, final change per ticket first. Count requesters and include machine authors too. => P?AL
Example 3. Retired: only solved cases. Request: count edits over the complete log. => E??A
Example 4. One per filer. Any status, only manual edits, full history. => PAHA"""
NAMED="""Read the reporting request. Extract four separate choices. Use unknown for every missing or undecided choice. Retired rules no longer apply. Current defaults apply unless the request overrides them.
unit: updates for each change, tickets for distinct cases, people for distinct requesters.
status: solved if restricted to resolved entries, any if open entries explicitly count too.
author: human if only manual changes qualify, any if automation is allowed too.
history: latest if only the final update of each case is considered before filters, full if all revisions are considered.
Example: Count cases with any resolved update ever, no matter who wrote it.
unit=tickets status=solved author=any history=full
Example: Count each filer once. Discard automatic changes.
unit=people status=unknown author=human history=unknown"""
CHOICES=[dict(updates='E',tickets='T',people='P'),dict(solved='S',any='A'),dict(human='H',any='A'),dict(latest='L',full='A')]
NAMED_GRAMMAR='root ::= '+' '.join(json.dumps(key+'=')+' ('+' | '.join(map(json.dumps,[*opts,'unknown']))+')'
    for key,opts in zip(['unit',' status',' author',' history'],CHOICES))

def decode(s):
    return ''.join(d.get(word.split('=')[1],'?') for word,d in zip(s.split(),CHOICES))

def prompt(mode,row,train):
    if mode.startswith('slot'):
        i=int(mode[-1])
        item=[
            'What is being counted? updates = each row or edit. tickets = distinct cases. people = distinct requesters or customers. unknown = no counting unit chosen.',
            'Which status qualifies? solved = resolved entries only. any = explicitly include open and resolved. unknown = no status rule or undecided.',
            'Which authors qualify? human = staff edits only, no automation. any = both human and automatic edits allowed. unknown = no author rule or undecided.',
            'Which history is used? latest = use final state per ticket before filtering. full = look at all changes, ever. unknown = no time rule or undecided.'][i]
        return 'Classify a reporting request. Ignore retired settings. Apply current defaults unless changed. Do not guess.\n'+item+'\nRequest: '+row['text']+'\nAnswer with one option.',[]
    if mode=='named':
        return NAMED+'\nRequest: '+row['text']+'\nExtract the four choices.',[]
    parts=[BASIC]
    if mode!='basic':
        parts.append(GUIDE)
    if mode=='few':
        parts.append(EXAMPLES)
    indices=[]
    if mode=='rag':
        indices=nearby(row['text'],train,4)
        parts.extend(train[i]['text']+' => '+train[i]['gold'] for i in indices)
    parts.append('Metric request: '+row['text']+'\nCode:')
    return '\n'.join(parts),indices

def checksum(path):
    with open(path,'rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--out',default='private/probe.jsonl')
    ap.add_argument('--modes',nargs='+',default=['basic','few','rag'])
    ap.add_argument('--model',default='.local/qwen.gguf')
    ap.add_argument('--server',default='.local/llama/llama-server.exe')
    args=ap.parse_args()
    out=Path(args.out)
    out.parent.mkdir(exist_ok=True,parents=True)
    model_hash=checksum(args.model)
    url='http://127.0.0.1:18847'
    server=[args.server,'-m',args.model,'-ngl','0','--offline','--no-webui','--host','127.0.0.1',
            '--port','18847','-c','2048','-np','1','-t','6','--reasoning','off']
    rows=cases()
    ids=list(range(len(rows)))
    random.Random(134).shuffle(ids)
    train=generate(71,800)
    for row in train:
        row['bag']=tok(row['text'])
    local=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with out.open('x',encoding='utf8') as f,open('.local/server.log','w') as log:
        proc=subprocess.Popen(server,stdout=log,stderr=log,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        try:
            for _ in range(120):
                if proc.poll() is not None:
                    raise RuntimeError('check .local/server.log')
                try:
                    with local.open(url+'/health',timeout=2) as r:
                        if r.status==200: break
                except OSError:
                    time.sleep(.5)
            else:
                raise TimeoutError()
            for mode in args.modes:
                for i in ids:
                    query,indices=prompt(mode,rows[i],train)
                    body=dict(messages=[dict(role='user',content=query)],temperature=0,seed=11,
                              max_tokens=12,grammar='root ::= [ETP?] [SA?] [HA?] [LA?]')
                    if mode=='named':
                        body.update(grammar=NAMED_GRAMMAR,max_tokens=40)
                    if mode.startswith('slot'):
                        body.update(grammar='root ::= '+' | '.join(map(json.dumps,[*CHOICES[int(mode[-1])],'unknown'])))
                    start=time.perf_counter()
                    with local.open(url+'/v1/chat/completions',json.dumps(body).encode(),timeout=120) as r:
                        answer=json.load(r)
                    pred=answer['choices'][0]['message']['content']
                    rec=dict(mode=mode,i=i,pred=pred,ms=round((time.perf_counter()-start)*1000),
                             usage=answer['usage'],model_sha=model_hash,train_indices=indices,request=body,
                             stop=answer['choices'][0]['finish_reason'])
                    if mode=='named':
                        rec.update(raw=pred,pred=decode(pred))
                    print(json.dumps(rec),file=f,flush=True)
                    print(mode,i,pred,rec['ms'],flush=True)
        finally:
            if proc.poll() is None:
                proc.terminate()
                proc.wait(timeout=15)
if __name__=='__main__':
    main()
