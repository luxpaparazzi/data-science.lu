"""Run from the extracted Atlas with Playwright and optional CHROMIUM."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import http.server, threading, functools, os, json, sys
root=Path(__file__).resolve().parents[1]
class Silent(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Silent,directory=root))
threading.Thread(target=server.serve_forever,daemon=True).start()
site='http://127.0.0.1:'+str(server.server_port)+'/'
cases=json.loads((root/'sample_data/git-lab/exercises.js').read_text(encoding='utf8').split(' = ',1)[1].strip()[:-1])
checks=['8,986','Working tree clean','+ year = 2026','Add notes','Unstaged analysis.py','Visible  analysis.py','Common base','year = 2025','Years agree','2 parent(s)','Simulated push','Fast-forward ·','[origin/feature/plots]']
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=b.new_page(viewport={'width':1180,'height':920},permissions=['clipboard-write','clipboard-read'])
 p.set_default_timeout(10000)
 failures=[]
 p.on('pageerror',lambda e:failures.append(str(e)))
 p.on('request',lambda r:failures.append(r.url) if r.url.startswith('http') and not r.url.startswith(site) else None)
 def ready():
  p.wait_for_function("()=>document.querySelector('#status').textContent.length>0&&!document.querySelector('#run').disabled")
  assert 'Stopped' not in p.inner_text('#status'),p.inner_text('#status')
 def click(id):
  p.click('#'+id);ready()
 for source in sys.argv[1:] or [site+'sample_data/git-lab/index.html',(root/'sample_data/git-lab/index.html').as_uri()]:
  p.goto(source)
  ready()
  for i,t in enumerate(cases):
   if i==6:p.set_viewport_size(dict(width=360,height=844))
   p.select_option('#exercise',t['id']);ready()
   assert p.input_value('#commands')==t['commands'] and not p.inner_text('#result')
   click('run')
   text=p.inner_text('#result')
   assert checks[i] in text,(i,text)
   assert all(part.strip() in text for part in t['output']),(i,text)
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),i
   print(t['id'],p.inner_text('#status'),flush=True)
   if i==9:
    click('reset');click('step')
    assert '<<<<<<<' in p.inner_text('#rows')
    p.fill('#commands',t['commands'].replace('2026','2025'))
    for _ in range(5):click('step')
    assert p.inner_text('#rows').count('2025')==3
    assert p.locator('#graph circle').count()==4 and p.locator('#graph path').count()==4
   if i==11:
    p.select_option('#history',index=1);ready();click('run')
    assert 'refused' in p.inner_text('#result') and '2025' in p.inner_text('#rows')
  p.select_option('#exercise',cases[2]['id']);ready()
  for _ in range(3):click('step')
  assert '2026' in p.inner_text('#rows') and '2025' in p.inner_text('#rows')
  p.fill('#commands','git status\nnot-a-command')
  p.click('#run');p.wait_for_function("()=>document.querySelector('#status').textContent.includes('Unsupported')")
  click('reset');click('run')
  if source.startswith('http'):
   p.click('#copy');p.wait_for_function("()=>document.querySelector('#status').textContent.includes('Copied')")
   assert p.evaluate('navigator.clipboard.readText()')==cases[2]['commands']
  print('PASS',source,b.version)
 assert not failures,failures
 b.close()
server.shutdown()
