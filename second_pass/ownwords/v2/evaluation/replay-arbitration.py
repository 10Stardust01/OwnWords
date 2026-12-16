"""No remote calls. Supply the directory containing the two frozen development archives."""
import json,random,hashlib,sys,zipfile,subprocess
from pathlib import Path
here=Path(__file__).resolve().parent
d=Path(sys.argv[1]) if len(sys.argv)>1 else Path.home()/'Downloads'
def read(file,key,digest):
 p=d/file
 assert hashlib.sha256(p.read_bytes()).hexdigest()==digest
 with zipfile.ZipFile(p) as z:return json.loads(z.read(key))
x=read('ownwords-external-evidence.zip','ownwords-external-fixture.json','69e13687515e688b0f0c6cd40df8967a26e8567d180eb0baa62c993fe100e2e6')
y=read('ownwords-2b-evidence.zip','ownwords-2b-external.json','a04e61030d66284b3445c0ebbdcd3cac8b4cd0dcac2e0c8176b4281af0d19f70')
def run(*args):
 return json.loads(subprocess.check_output(['node',str(here/'arbitration.cjs'),*args],input=json.dumps([x,y]).encode()))
if '--stress' in sys.argv:
 data={source:run('--stress',source) for source in ('base2','adapted2','adapted4_archive')}
 result=here/'stress-results.json'
 if '--save' in sys.argv:result.write_bytes((json.dumps(data,indent=2)+'\n').encode())
 else:assert json.loads(result.read_bytes())==data
 for key,v in data.items():print(key,v)
 sys.exit()
r=run()
def interval(rows,k):
 rng=random.Random(106)
 pairs=[(v[k][0]+v[k][1]/4,v['proposed'][0]+v['proposed'][1]/4) for v in rows]
 def pct(a):
  b,w=map(sum,zip(*a))
  return round(100*(1-w/b),4)
 vals=sorted(pct(rng.choices(pairs,k=len(rows))) for _ in range(3000))
 return [pct(pairs),vals[74],vals[-76]]
print(r['quality'])
for key,rows in list(r['scenarios'].items()):
 assert len(rows)==200
 out={}
 for name in rows[0]:
  taps,views,shown,hits,calls=map(sum,zip(*(v[name] for v in rows)))
  out[name]=dict(cost=taps+views/4,taps=taps,views=views,neuralShown=shown,hits=hits,calls=calls)
 out['gainVsLocal']=interval(rows,'local')
 out['gainVsExisting']=interval(rows,'existing')
 r['scenarios'][key]=out
 print(key,[v['cost'] for v in list(out.values())[:6]],out['gainVsLocal'],out['gainVsExisting'])
target=here/'arbitration-results.json'
quality=here.parent/'core/quality.cjs'
module="'use strict';\n// Beta(1,1) posterior means for eligible local and neural offers. Development only.\nmodule.exports="+json.dumps(r['quality'])+";\n"
if '--save' in sys.argv:
 target.write_bytes((json.dumps(r,indent=2)+'\n').encode())
 quality.write_bytes(module.encode())
else:
 assert json.loads(target.read_bytes())==r and module==quality.read_text()
