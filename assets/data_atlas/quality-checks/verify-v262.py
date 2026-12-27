"""Run from the extracted archive with Playwright and Chromium."""
from pathlib import Path
import os,json,sqlite3,threading,functools
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
q=(root/'browser-labs/change.sql').read_text()
with sqlite3.connect('file:'+(root/'sample_data/population.sqlite').as_posix()+'?mode=ro',uri=True) as db:
 assert db.execute(q).fetchone()==(2026,100,690959,8986)
 assert db.execute(q.replace('-- ','')).fetchone()==(2026,9,56562,1049)
def verify(b,base,width):
 p=b.new_page(viewport=dict(width=width,height=890))
 p.set_default_timeout(12000)
 errors=[];starts=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:starts.append(r.url) if '/browser-labs/' in r.url else None)
 p.goto(base+'index.html#javascript_visualisation',wait_until='domcontentloaded')
 chapter=p.locator('[data-subject=javascript_visualisation]')
 chapter.locator('.implementationUnit').first.wait_for()
 assert chapter.locator('.implementationUnit').count()==5
 assert chapter.locator('a[href^="demos/"]').count()==10
 assert not starts
 def panel(owner,n):
  h=owner.locator('details.atlasBenchmark').nth(n)
  h.locator('summary').focus()
  p.keyboard.press('Enter')
  h.locator('iframe').wait_for()
  return h.frame_locator('iframe')
 c=panel(chapter,0)
 for lib in ['d3','chart','plot']:
  c.locator('[data-lib='+lib+']').click()
  for y in ['2011','2012','2026']:
   c.locator('#year').select_option(y)
   v=c.locator('#numbers').evaluate("""(e,l)=>{const w=e.ownerDocument.defaultView;const d=l==='d3'?Array.from(w.document.querySelectorAll('#draw rect'),el=>el.__data__.residents):l==='chart'?w.Chart.getChart('canvas').data.datasets[0].data:w.document.querySelector('#plot').data[0].x;return d}""",lib)
   expected=[r[0] for r in db.execute('select sum(residents) from annual where year=? group by canton order by sum(residents) desc limit 5',(y,))]
   assert v==expected,(lib,y,v,expected)
  c.locator('#pick').select_option('Luxembourg')
 c.locator('#reset').click()
 assert c.locator('#pick').input_value()=='Capellen'
 c.locator('details').first.locator('summary').click()
 assert c.locator('pre').count()==3
 def run(f):
  f.locator('#go').click();f.locator('#go:enabled').wait_for()
  return f.locator('#status').inner_text()
 a=panel(chapter,1)
 assert 'agree' in run(a) and a.locator('#pout').inner_text()=='690,959'
 a.locator('#area').select_option('Capellen');assert 'agree' in run(a) and a.locator('#jout').inner_text()=='56,562'
 a.locator('#js').fill('function total(rows){return rows.length}')
 assert 'differ' in run(a)
 a.locator('#py').fill('def total(rows):\n    return len(rows)')
 assert 'agree' in run(a) and a.locator('#pout').inner_text()=='9'
 a.locator('#reset').click();assert 'agree' in run(a) and a.locator('#pout').inner_text()=='690,959'
 p.evaluate("location.hash='sql_basics'");p.wait_for_timeout(500)
 s=panel(p.locator('[data-subject=sql_basics]'),0)
 run(s);assert '8986' in s.locator('#results').inner_text()
 s.locator('#sql').fill(q.replace('-- ',''));run(s);assert '1049' in s.locator('#results').inner_text()
 s.locator('#sql').fill('select missing from annual');assert 'missing' in run(s)
 s.locator('#reset').click();run(s);assert '690959' in s.locator('#results').inner_text()
 for f in (a,c,s):
  assert f.locator('body').evaluate('e=>e.scrollWidth<=e.clientWidth+2')
 assert not errors,errors
 p.close();print(base.split(':')[0],width,'passed')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
 for base,width in [(root.as_uri()+'/',1380),('http://127.0.0.1:'+str(server.server_port)+'/',390)]:
  verify(b,base,width)
 b.close()
server.shutdown()
