"""Check the first render, initial requests and opt-in SQL boundaries."""
import http.server,functools,threading,os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=root))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 for width in [1280,390]:
  for demo in ['business_intelligence','machine_learning']:
   p=b.new_page(viewport=dict(width=width,height=890))
   p.set_default_timeout(16000)
   requests=[];errors=[]
   p.on('request',lambda r:requests.append(r.url))
   p.on('pageerror',lambda e:errors.append(str(e)))
   base='http://127.0.0.1:'+str(server.server_port)+'/demos/'+demo+'/'
   for mode in ['analyse','present','compare-js','compare-parquet','explore']:
    p.goto(base+('' if mode=='analyse' else '?view=result&sectionCheck='+mode)+'#'+mode,wait_until='load')
    assert not p.locator('.reportGate').count()
    p.locator('#result').wait_for(state='visible')
    frame=p.frame_locator('#result')
    frame.locator('body').wait_for(state='visible')
    p.wait_for_function("()=>document.querySelector('#result').contentDocument.body.innerText.trim().length>180")
    if mode=='explore':
     frame.locator('#saved-output').wait_for(state='visible')
     assert frame.locator('#saved-output svg').count()
     assert frame.locator('#saved-output').bounding_box()['height']>350
     assert frame.locator('#activate').is_visible()
    if mode=='analyse':
     assert frame.locator('pre').count()>10
    print(width,demo,mode,len(frame.locator('body').inner_text()),flush=True)
   blocked=[r for r in requests if any(x in r.lower() for x in ['jupyterlite','pyodide','engine.json','.wasm','/query.js','/vendor/engine-','.worker.js'])]
   assert not blocked and not errors,(blocked,errors)
   p.close()
 b.close()
server.shutdown()
