from playwright.sync_api import sync_playwright
from pathlib import Path as P
import sys,json,time,math
import os,base64,gzip
root=P(__file__).resolve().parents[1]/'demos/self-service-bi'
data=json.loads(gzip.decompress(base64.b64decode((root/'assets/tables.js').read_text().split('="',1)[1][:-2])))
assert len(data)==140

with sync_playwright() as pw:
 for k in sys.argv[1:] or 'gph':
  b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
  p=b.new_page(offline=True,locale='en-GB',viewport=dict(width=1480,height=900))
  p.on('pageerror',lambda e: print('ERR',str(e)[:190]))
  p.goto((root/'index.html').as_uri()+'?tool='+dict(g='graphic-walker',p='perspective',h='huey')[k],wait_until='domcontentloaded')
  p.wait_for_function("document.getElementById('wait').hidden",timeout=20000)
  f=p.frames[-1]
  p.wait_for_timeout(650)
  results=[]
  for i,d in enumerate(data):
   try:
    vals=f.evaluate('async d=>await window.check(d)',d)
    if k=='p': res={str(r['__ROW_PATH__'][0]):r[d['y']] for r in vals if r['__ROW_PATH__']}
    elif k=='g':res={str(r[d['x']]):r['amount'] for r in vals}
    else:res={str(r['grp']):r['amount'] for r in vals}
    assert set(res)==set(d['ref']) and all(math.isclose(res[t] or 0,v,abs_tol=1e-6) for t,v in d['ref'].items()),str(res)[:100]+str(d['ref'])[:100]
    results.append(len(res))
   except Exception as e:
    print('FAIL',k,i,d['title'],str(e)[:200],flush=True);results.append(-1)
   if i%10==0:print(k,i,flush=True)
  assert min(results)>0;print(k,len(results),'tables',sum(results),'groups')
  b.close()
