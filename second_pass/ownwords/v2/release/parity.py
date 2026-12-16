"""Check native llama.cpp tokens and chat rendering against pinned public files."""
from pathlib import Path
import sys,json,urllib.request,hashlib
from tokenizers import Tokenizer
from jinja2.sandbox import ImmutableSandboxedEnvironment

def post(route,data):
    req=urllib.request.Request('http://127.0.0.1:18783/'+route,json.dumps(data).encode(),{'Content-Type':'application/json'})
    with urllib.request.urlopen(req,timeout=20) as res:return json.load(res)
d=Path(sys.argv[1])
t=Tokenizer.from_file(str(d/'tokenizer.json'))
template=ImmutableSandboxedEnvironment().from_string((d/'chat_template.jinja').read_text(encoding='utf8'))
rows=[]
for text in ["I’m bringing café supplies.", "Please keep my Thursday appointment.", "Send the email with the attachment.", "A\nB", "  Hello  there.", "Nørrebro 東京", "Don't change 1234!", "🙂"]:
    messages=[dict(role='user',content=text)]
    a=template.render(messages=messages,enable_thinking=False,add_generation_prompt=True)
    b=post('apply-template',dict(messages=messages))['prompt']
    ids=t.encode(a,add_special_tokens=False).ids
    actual=post('tokenize',dict(content=b,add_special=False,parse_special=True))['tokens']
    rows.append(dict(probe=text,prompt=a==b,ids=ids==actual,n=len(ids),sha256=hashlib.sha256(a.encode()).hexdigest()))
print(json.dumps(rows,ensure_ascii=True,indent=2))
if not all(x['prompt'] and x['ids'] for x in rows):raise ValueError('tokenization mismatch')
