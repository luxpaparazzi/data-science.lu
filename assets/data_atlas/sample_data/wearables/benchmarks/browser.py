from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile,sys,json,psutil,time,threading
from http.server import HTTPServer,SimpleHTTPRequestHandler
server=HTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 for r in range(3):
  with tempfile.TemporaryDirectory() as folder:
   ctx=pw.chromium.launch_persistent_context(folder,executable_path=sys.argv[1],args=['--disable-gpu'])
   page=ctx.pages[0]
   page.goto(f'http://127.0.0.1:{server.server_port}/')
   page.on('console',lambda msg:print(msg.text,file=sys.stderr,flush=True))
   sizes=[]
   def size():
    files=[f for f in Path(folder).rglob('*') if 'IndexedDB' in str(f) and f.is_file()]
    sizes.append(sum(f.stat().st_size for f in files)/1e6)
   page.expose_function('size',size)
   mem=[]
   def sample():
    while active:
     try:mem.append(sum(p.memory_info().rss for p in psutil.Process().children(recursive=True) if 'chrom' in p.name()))
     except psutil.Error:pass
     time.sleep(.02)
   active=True
   th=threading.Thread(target=sample,daemon=True);th.start()
   try:out=page.evaluate(Path('idb.js').read_text())
   finally:active=False;th.join()
   out.update(MB=sizes[0],RSS=max(mem)/1e6,trial=r+1)
   print(json.dumps(out),flush=True)
   ctx.close()
