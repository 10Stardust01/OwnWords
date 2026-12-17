"""Compare raw GGUF tensor regions and tokenizer metadata without decoding weights."""
import mmap, hashlib, struct, json, re, sys
from pathlib import Path

def inspect(path):
    with path.open('rb') as f, mmap.mmap(f.fileno(),0,access=mmap.ACCESS_READ) as buf:
        def num(fmt='Q'):
            return struct.unpack('<'+fmt,buf.read(struct.calcsize('<'+fmt)))[0]
        def string():
            return buf.read(num()).decode()
        def skip(kind,n=1):
            if kind==8:
                for _ in range(n):
                    buf.seek(num(),1)
            elif kind==9:
                for _ in range(n):
                    skip(num('I'),num())
            else:
                buf.seek(n*[1,1,2,2,4,4,4,1,0,0,8,8,8][kind],1)
        def digest(i,j):
            return hashlib.sha256(memoryview(buf)[i:j]).hexdigest()
        assert buf.read(4)==b'GGUF' and num('I')==3
        count,fields=num(),num()
        meta={}
        for _ in range(fields):
            name=string()
            start=buf.tell()
            skip(num('I'))
            meta[name]=digest(start,buf.tell())
        entries=[]
        for _ in range(count):
            name=string()
            shape=[num() for _ in range(num('I'))]
            kind=num('I')
            entries.append((num(),name,shape,kind))
        start=(buf.tell()+31)//32*32
        entries.sort()
        tensors={}
        for (i,name,shape,kind),end in zip(entries,entries[1:]+[(len(buf)-start,)]):
            tensors[name]=(shape,kind,digest(start+i,start+end[0]))
        return meta,tensors

root=Path('.local/ow2')
ref,weights=inspect(root/'final/base/model.gguf')
for arm in sys.argv[1:]:
    m,w=inspect(root/'OwnWords-2B-Q4_K_M.gguf' if arm=='incumbent' else root/'final'/arm/'model.gguf')
    assert sorted(weights)==sorted(w) and all(w[k][:2]==weights[k][:2] for k in weights)
    changed=[k for k in weights if weights[k]!=w[k]]
    diff=[k for k in sorted(set(m)|set(ref)) if m.get(k)!=ref.get(k)]
    extra=[k for k in changed if not re.fullmatch(r'blk\.\d+\.(ffn_(up|down|gate)|attn_(q|k|v|output))\.weight',k)]
    if arm!='incumbent':
        assert not diff and not extra and len(changed)==96
    print(json.dumps(dict(arm=arm,tensors=len(w),changed=len(changed),metadataDiff=diff,outsideProjections=len(extra))),flush=True)
