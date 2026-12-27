"""Verify the offline reader, on-demand runtimes and packaged report."""
from pathlib import Path
import os,json,zipfile,sys,csv,collections
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
src=root/'sample_data/quarto'
assert (src/'population.csv').read_bytes()==(root/'sample_data/population_annual.csv').read_bytes()
with zipfile.ZipFile(src/'examples.zip') as ar:
 for name in ar.namelist():assert ar.read(name)==(src/name).read_bytes()
totals=collections.defaultdict(collections.Counter)
for row in csv.DictReader(open(src/'population.csv',encoding='utf8')):
 totals[row['year']][row['canton']]+=int(row['residents'])
assert totals==json.loads((src/'checked.json').read_text())
assert sum(map(len,totals.values()))==192
shots=os.getenv('ATLAS_SHOTS')
def capture(p,name):
 if shots:p.screenshot(path=str(Path(shots)/(name+'.png')))
def open_parent(n):
 n.evaluate("n=>{for(let x=n;x;x=x.parentElement)if(x.tagName==='DETAILS')x.open=true}")
def test(b):
 p=b.new_page(offline=True,viewport=dict(width=1480,height=1000))
 p.set_default_timeout(30000)
 errors=[];libs=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('request',lambda r:libs.append(r.url) if r.url.endswith(('python-core.js','pandas-runtime.js','polars-runtime.js')) else None)
 p.goto((root/'index.html').as_uri()+'#polars',wait_until='domcontentloaded')
 p.locator('[data-subject=polars] .implementationUnit').first.wait_for()
 p.wait_for_timeout(600)
 assert not libs
 for k in ['polars','pandas_sampling','scientific_publishing','python-pyodide']:
  p.evaluate('k=>location.hash=k',k);p.wait_for_timeout(650)
  capture(p,k)
  if k=='python-pyodide':
   panel=p.locator('[data-viewer="browser-labs/pyodide.html"]')
   panel.locator('summary').focus();p.keyboard.press('Enter')
   fr=panel.frame_locator('iframe');fr.locator('#area').select_option('Capellen')
   def run():
    fr.locator('#run').click();fr.locator('#run:enabled').wait_for(timeout=70000);return fr.locator('#value').inner_text()
   assert run()=='56,562'
   if shots:p.locator('iframe[src*="pyodide.html"]').screenshot(path=str(Path(shots)/'worker.png'))
   code=fr.locator('#code');code.fill(code.input_value().split('sum(counts.values())')[0]+'len(counts)')
   assert run()=='12' and 'differs' in fr.locator('#state').inner_text()
   fr.locator('#reset').click();assert run()=='690,959'
  if k not in ['pandas_sampling','polars']:continue
  block=p.locator('[data-subject='+k+'] .snippet').filter(has=p.locator('.runLocal'))
  open_parent(block)
  def execute():
   block.locator('.runLocal').click();block.locator('.runLocal:enabled').wait_for(timeout=70000)
   return block.locator('.localResult').inner_text()
  result=execute();assert '690,959' in result and '56,562' in result,result
  if shots:block.screenshot(path=str(Path(shots)/(k+'-run.png')))
  block.locator('.editSnippet').click()
  setup=block.locator('.inputs textarea');open_parent(setup)
  setup.fill(setup.input_value().replace('2026','2025'))
  result=execute();assert '681,973' in result and '55,513' in result,result
  block.locator('.resetSnippet').click()
  assert not block.locator('textarea').count() and not block.locator('.localResult').inner_text()
  if k=='pandas_sampling':
   panel=p.locator('[data-viewer="browser-labs/rank.html"]')
   panel.locator('summary').click()
   f=panel.frame_locator('iframe')
   for year,lead in [('2011','887'),('2012','2,761')]:
    f.locator('select').select_option(year)
    assert lead in f.locator('#caption').inner_text()
  print(k,'original, edited year and reset passed',flush=True)
 assert not errors,errors
 p.set_viewport_size(dict(width=390,height=844))
 for k in ['pandas_sampling','polars','scientific_publishing','python-overview']:
  p.evaluate('k=>location.hash=k',k);p.wait_for_timeout(450)
  assert p.locator('section[data-subject="'+k+'"]').evaluate('e=>e.scrollWidth<=e.clientWidth+1'),k
 p.goto((src/'report.html').as_uri());text=p.inner_text('body')
 assert '690,959' in text and '8.19%' in text and 'DF_X021' in text
 if shots:
  p.set_viewport_size(dict(width=1050,height=700));capture(p,'report')
 p.close();print('Pyodide, narrow screens and offline report passed',flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
 test(b)
 b.close()
