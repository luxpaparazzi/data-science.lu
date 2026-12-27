"""Run from the package with CHROMIUM set to an installed browser."""
from pathlib import Path
import os,json,io,contextlib,tempfile,subprocess,sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
folder=root/'browser-labs/population'
book=json.loads((folder/'Population.ipynb').read_text())
with contextlib.chdir(folder):
 for year,expect in [('2026','690,959'),('2025','681,973')]:
  variables={}
  with contextlib.redirect_stdout(io.StringIO()) as f:
   for c in book['cells']:
    if c['cell_type']=='code':
     exec(''.join(c['source']).replace('2026',year),variables)
  assert expect in f.getvalue()
print('Both notebook years passed')
with tempfile.TemporaryDirectory() as tmp:
 subprocess.run([sys.executable,'-B',str(root/'Demo-Luxembourg-Population/stage-jupyterlite.py'),tmp],check=True)
 for name in ['Population.ipynb','population.csv']:
  assert (Path(tmp)/'tools/population'/name).read_bytes()==(folder/name).read_bytes()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
 for width in [1380,390]:
  p=b.new_page(offline=True,viewport={'width':width,'height':910})
  errors=[];libs=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('request',lambda r:libs.append(r.url) if r.url.endswith(('python-core.js','geo-packages.js')) else None)
  p.goto((root/'index.html').as_uri()+'#python-jupyter')
  p.set_default_timeout(12000)
  for id in ['python-jupyter','python-jupyter-notebooks','python-jupyterlab','python-jupyterlite','python-jupyterlite-pyodide','python-jupyterlab-alternatives','python-jupyter-demos','python-pyodide','python-webassembly','python-geospatial','javascript-hyparquet']:
   p.evaluate('id=>location.hash=id',id);p.wait_for_timeout(200)
   node=p.locator('#'+id);node.wait_for()
   y=node.bounding_box()['y']
   assert 0<y<215,(id,y)
  assert p.locator('#goal,#match,#modes,header [download]').count()==0
  for k,key in [('js','javascript-hyparquet'),('geo','python-geospatial'),('py','python-pyodide')]:
   p.evaluate('id=>location.hash=id',key);p.wait_for_timeout(240)
   panel=p.locator('details[data-viewer="browser-labs/'+k+'-lab.html"]')
   panel.locator('summary').first.click()
   fr=panel.frame_locator('iframe')
   fr.locator('pre.src').first.wait_for(state='attached')
   assert not fr.locator('[download],#pq,#source,#nb,#script').count()
   assert fr.locator('body').evaluate('el=>el.scrollWidth<=el.clientWidth+2')
   if k=='js':
    fr.locator('#fields button').nth(1).click();fr.locator('#apply').click();fr.locator('#run3').click()
    fr.locator('#o3').filter(has_text='8986').wait_for()
   panel.locator('summary').first.click()
  assert not libs,libs
  assert not errors,errors
  print(width,'links and interactive panels passed',flush=True)
  p.close()
 b.close()
