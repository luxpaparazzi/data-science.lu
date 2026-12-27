"""Audit the local examples, protocol comparison, anchors and runtime metadata."""
import json, tempfile, os, shutil, sys, zipfile, subprocess, contextlib, io
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
def walk(x):
 if isinstance(x,list):
  for v in x:yield from walk(v)
 if isinstance(x,dict):
  yield x
  for v in x.values():yield from walk(v)
pages={v['id']:v for v in walk(json.loads((root/'infographics.json').read_text())['chapters']) if 'editorial' in v}
names=['web_api_data_import','integrating_sensor_data']
for name in names:
 item=pages[name]
 assert sorted(e['id'] for e in item['examples'])==sorted(i for s in item['implementation_sections'] for i in s.get('example_ids',[]))
 for e in item['examples']:
  if not e['browser_runnable']:
   assert e['id']=='api-weather-live' and e['browser_reason'] and e['browser_blockers']==['url_reader']
   compile(e['setup']+'\n'+e['code'],e['id'],'exec')
   continue
  with tempfile.TemporaryDirectory() as tmp:
   for file in e['required_files']:
    assert file['access']=='local'
    path=Path(tmp)/file['path'];path.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(root/file['path'],path)
   os.chdir(tmp)
   out=io.StringIO()
   try:
    with contextlib.redirect_stdout(out):exec(e['setup']+'\n'+e['code'],{})
    assert e['saved_text']==out.getvalue().strip(),e['id']
   finally:os.chdir(root)
 print(name,'staged input checks passed',flush=True)
with tempfile.TemporaryDirectory() as tmp:
 with zipfile.ZipFile(root/'sample_data/web_api_examples.zip') as archive:
  assert not archive.testzip()
  archive.extractall(tmp)
 for f in Path(tmp,'code').glob('*.py'):
  subprocess.run([sys.executable,'-B',f],cwd=tmp,check=True,stdout=subprocess.DEVNULL)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 for width in [390,820,1440]:
  pg=b.new_page(viewport=dict(width=width,height=895));pg.set_default_timeout(10000)
  errors=[]
  pg.on('pageerror',lambda e: errors.append(str(e)))
  pg.goto((root/'index.html').as_uri()+'#api-overview')
  pg.locator('#apiCompare select').wait_for()
  c=pg.locator('[data-subject=web_api_data_import]')
  assert c.locator('.snippet').count()==12
  assert c.locator('.snippet[data-browser-runnable=false]').count()==1
  assert c.locator('.snippet[data-browser-runnable=false]').get_attribute('data-browser-reason')
  for key in ['rest','events','topics','webhook']:
   pg.select_option('#apiCompare select',key)
   pg.check('#apiCompare input')
   if key!='webhook':
    assert pg.inner_text('#apiCompare .middle')=='Missed'
    pg.click('#apiCompare .recover')
    assert 'recovered' in pg.inner_text('#apiCompare .middle')
   else:assert 'late' in pg.inner_text('#apiCompare .middle')
   pg.click('#apiCompare .reset')
  assert pg.evaluate('document.body.scrollWidth <= innerWidth+1')
  for key in ['ha-history','api-rest','ha-interfaces','api-events','ha-feeds','api-topics','ha-features','api-weather']:
   pg.locator('.haChapter a[href="#'+key+'"]').first.click()
   pg.wait_for_function('location.hash==="#'+key+'"')
   assert pg.evaluate('document.activeElement.id')==key
  fold=c.locator('details.exampleCode').filter(has_text='Prepare an HTTP request').first
  fold.locator('summary').first.click()
  fold.locator('button.editSnippet').first.click()
  fold.locator('textarea').last.fill('print(1)')
  fold.locator('button.resetSnippet').first.click()
  assert 'get_method' in fold.inner_text()
  assert not errors,errors
  if os.getenv('PREVIEW'):pg.screenshot(path=os.getenv('PREVIEW')+str(width)+'.png')
  print(width,'routing, recovery, flags and editor passed',flush=True)
  pg.close()
 b.close()
