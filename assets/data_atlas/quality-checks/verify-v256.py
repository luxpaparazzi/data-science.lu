"""Run from the Atlas root with Playwright and CHROMIUM."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json
from PIL import Image
root=Path(__file__).resolve().parents[1]
def walk(x):
 if isinstance(x,list):
  for y in x:yield from walk(y)
 elif isinstance(x,dict):
  if 'share' in x and 'id' in x:yield x
  else:
   for y in x.values():yield from walk(y)
t={x['id']:x for x in walk(json.loads((root/'infographics.json').read_text()))}
s=[x for x in t['duckdb']['duckdb_sections'] if x.get('anchor')]
assert len(s)==6 and s[1]['title']=='DuckDB vs SQLite and PostgreSQL'
for a in s:
 g=a['graphic']
 for f in [g['path'],g['portrait']['path'],g['share_path'],g['social']['source'],g['pinterest']['source']]:assert (root/f).is_file()
 for f,size in [(g['png_path'],(1500,640)),(g['social']['image_path'],(1200,630)),(g['pinterest']['image_path'],(1000,1500))]:
  with Image.open(root/f) as img:assert img.size==size
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 for w in [1380,390]:
  p=br.new_page(viewport={'width':w,'height':930})
  p.set_default_timeout(10000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto((root/'index.html').as_uri()+'#duckdb-systems')
  p.wait_for_selector('#duckdb-systems')
  assert p.locator('#duckdb-systems').inner_text()==s[1]['title']
  assert p.locator('a.atlasToolLink[href="#duckdb-wasm"]').count()
  assert p.locator('[data-subject=duckdb] .topicFiles a[download]').count()==24
  for x in s:
   h=p.locator('#'+x['anchor'])
   h.evaluate('e=>location.hash=e.id')
   h.scroll_into_view_if_needed()
   im=p.locator('#'+x['anchor']+' + figure img')
   im.scroll_into_view_if_needed()
   im.evaluate('e=>e.decode()')
   assert im.evaluate('e=>e.naturalWidth')==(1500 if w>680 else 500)
   assert im.evaluate('e=>e.getBoundingClientRect().right<=innerWidth+2')
   if os.getenv('ATLAS_SHOTS') and x['anchor'] in ['duckdb-systems','duckdb-files']:
    h.evaluate('e=>e.scrollIntoView({block:"start"})')
    p.wait_for_timeout(300)
    p.screenshot(path=os.path.join(os.environ['ATLAS_SHOTS'],x['anchor']+str(w)+'.png'))
  assert p.locator('.du-links a').count()==sum(len(x['concept_links']) for x in t['duckdb']['duckdb_sections'])
  assert not errors,errors
  print(w,'all 6 graphics, 24 grouped artwork files, contextual references and Wasm links passed')
  p.close()
 br.close()
