"""Test the existing four technical interactions on file and local HTTP readers."""
import os, threading, json
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
def run(browser,base,width):
 p=browser.new_page(viewport={'width':width,'height':1150})
 p.set_default_timeout(12000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(base+'#duckdb-storage')
 p.wait_for_selector('atlas-explorer article',state='attached')
 assert p.locator('atlas-explorer').count()==7
 for key,kind in [('duckdb-storage','columns'),('group_comparisons_reverse','mix'),('git_fundamentals','staging'),('data_fundamentals','fundamentals')]:
  p.evaluate('k=>location.hash=k',key)
  el=p.locator('atlas-explorer[data-kind='+kind+']')
  el.scroll_into_view_if_needed()
  el.locator('article').wait_for()
  assert el.evaluate('e=>e.shadowRoot.querySelector("article").scrollWidth<=e.clientWidth+1')
  def capture(n):
   if os.getenv('ATLAS_SHOTS') and base.startswith('http'):
    p.wait_for_timeout(160)
    el.screenshot(path=os.path.join(os.environ['ATLAS_SHOTS'],kind+str(width)+'-'+str(n)+'.png'))
  def pick(i):
   btn=el.locator('button').nth(i);btn.focus();btn.press('Enter')
   assert btn.evaluate('b=>b.matches(":focus")')
  def check(*terms):
   text=el.locator('article').inner_text()
   assert all(term in text for term in terms),text[:350]
  capture(0)
  if kind=='columns':
   check('35.00','55.00','2 of 4')
   pick(1);check('30.00','60.00','3 of 4')
   capture(1)
   pick(2);check('1 of 4')
   assert el.locator('table').last.locator('tbody td:last-child').all_text_contents()==['2','2']
   capture(2);pick(0);check('35.00','55.00')
  elif kind=='mix':
   check('63.00%','77.00%','14.00 percentage')
   pick(1);check('75.00%','65.00%','10.00 percentage')
   capture(1);pick(0);check('Clinic B leads')
  elif kind=='fundamentals':
   for j in [1,2,3,0]:pick(j)
   pick(5);check('Noah has borrowed The Time Machine.')
   el.locator('button').nth(6).press('Enter')
   check('Noah has borrowed The Time Machine and Treasure Island.')
   pick(8);check('14 °C');capture(1)
   pick(4);check('Emma has borrowed Frankenstein.')
   pick(9);check('21 °C')
   assert el.locator('.fundTables table').nth(1).locator('tbody tr').count()==2
   assert el.locator('button').nth(6).is_enabled()
  else:
   pick(1);check('Git recorded 2025');capture(1)
   pick(1);check('No staged changes')
   pick(2);pick(0);pick(1);check('Git recorded 2026')
   capture(2);pick(2);check('year = 2024')
  assert el.evaluate('e=>e.shadowRoot.querySelector("article").scrollWidth<=e.clientWidth+1')
 assert not p.locator('atlas-explorer[data-kind=history],.nextStep').count()
 assert p.locator('section[data-subject]').count()==len(list((root/'metadata'/'introductions').glob('*.html')))
 assert p.locator('.connections').count()>100
 for k in ['history_of_data','data_fundamentals']:
  p.evaluate('k=>location.hash=k',k)
  p.wait_for_timeout(300)
  assert p.locator('section[data-subject='+k+']').count()==1
  if os.getenv('ATLAS_SHOTS'):p.screenshot(path=os.path.join(os.environ['ATLAS_SHOTS'],k+str(width)+'.png'))
 assert not errors,errors
 print(base.split(':')[0],width,'passed',flush=True)
 p.close()
with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as srv,sync_playwright() as pw:
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 for w in [1380,390,768]:
  run(b,'http://127.0.0.1:'+str(srv.server_port)+'/index.html',w)
 run(b,(root/'index.html').as_uri(),375)
 b.close();srv.shutdown()
