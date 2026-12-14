"""Bundle local scripts, learned weights, and styles into an offline, network-denied file."""
import re, hashlib, base64
from pathlib import Path
ROOT=Path(__file__).resolve().parent
def package():
    doc=(ROOT/'index.html').read_text(encoding='utf-8')
    hashes=[]
    def script(match):
        code=(ROOT/match[1]).read_text(encoding='utf-8').rstrip()
        assert '</script' not in code.lower()
        hashes.append("'sha256-"+base64.b64encode(hashlib.sha256(code.encode()).digest()).decode()+"'")
        return '<script>'+code+'</script>'
    doc=doc.replace('<link rel="stylesheet" href="style.css">','<style>'+(ROOT/'style.css').read_text(encoding='utf8')+'</style>')
    tags=re.findall('<script defer src="[^"]+"></script>',doc)
    assert len(tags)==9
    for tag in tags: doc=doc.replace(tag,'')
    scripts=re.sub('<script defer src="([^"]+)"></script>',script,'\n'.join(tags))
    doc=doc.replace('</body>',scripts+'\n</body>').replace("default-src 'self' file:;", "default-src 'none'; script-src "+' '.join(hashes)+';')
    return doc.encode()
if __name__=='__main__':
    data=package()
    (ROOT/'OwnWords.html').write_bytes(data)
    print(len(data),hashlib.sha256(data).hexdigest())
