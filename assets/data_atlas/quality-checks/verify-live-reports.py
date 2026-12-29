"""Check both private Quarto demos. CHROMIUM and PYODIDE_DIR are optional.""" 
import os
from pathlib import Path
import functools,threading,http.server,sys
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(Path(__file__).resolve().parents[1])));threading.Thread(target=srv.serve_forever,daemon=True).start()
url='http://127.0.0.1:%d/Demo-Luxembourg-Population/'%srv.server_port
def mirror(r):
 f=Path(os.environ['PYODIDE_DIR'],r.request.url.split('/')[-1]);print('fetch',f.name)
 r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*','Content-Type':{'.mjs':'text/javascript','.js':'text/javascript','.wasm':'application/wasm'}.get(f.suffix,'application/octet-stream')})
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 for width in [1280,390]:
  for ds in [False,True]:
   p=br.new_page(viewport={'width':width,'height':810});p.set_default_timeout(30000)
   p.on('console',lambda m:print(m.type,m.text[:180])if m.type=='error'else None)
   errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
   if os.getenv('PYODIDE_DIR'):p.route('https://cdn.jsdelivr.net/pyodide/**',mirror)
   p.goto(url+('ds/' if ds else '')+'index.html?view=both'+(''if ds else '&section=rank')+'#present',wait_until='domcontentloaded')
   p.wait_for_selector('#editPython')
   print(width,ds,p.locator('#match').inner_text()[:140],p.evaluate('document.body.scrollWidth'))
   if not ds:
    assert p.locator('#reportSection').input_value()=='rank'
    for k in ['place','','rank']:
     p.select_option('#reportSection',k);p.wait_for_timeout(240)
     p.wait_for_function("() => (document.getElementById('result').contentWindow.scrollY > 0) === "+('true' if k else 'false'))
   f=p.frame_locator('#result');sel='#scores'if ds else '#rate'
   saved=f.locator(sel).text_content()
   filters=f.locator('#period' if ds else '#year')
   filters.select_option('2025')
   p.wait_for_timeout(350)
   before=f.locator(sel).text_content()
   p.click('#webPreview');p.wait_for_function('document.querySelector(".webDraft textarea").value.length>100')
   frame=p.frame_locator('.webDraft iframe')
   frame.locator(sel).wait_for(state="attached")
   assert frame.locator(sel).text_content()==before
   html= p.locator('.webDraft textarea')
   html.fill('<p id="layoutSample">Report preview</p>'+html.input_value())
   p.click('.webDraft [data-apply]');frame.locator('#layoutSample').wait_for()
   p.select_option('.webDraft select',label='CSS')
   css=p.locator('.webDraft textarea');css.fill(css.input_value()+'\nbody{color:rgb(123, 123, 43)!important}')
   p.click('.webDraft [data-apply]');p.wait_for_timeout(500)
   assert frame.locator('body').evaluate("e=>getComputedStyle(e).color")=='rgb(123, 123, 43)'
   p.select_option('.webDraft select',label='JavaScript')
   css.fill(css.input_value()+'\ndocument.body.dataset.checked=42;')
   p.click('.webDraft [data-apply]');frame.locator('body[data-checked]').wait_for()
   p.click('.webDraft [data-clear]');p.click('.webDraft [data-close]')
   print('sandbox passed')
   p.click('#editPython');d=p.locator('#draftPython');p.wait_for_function('document.querySelector("#draftPython").value.length>100')
   src=d.input_value();d.fill(src.replace('mean(errors)','round(mean(errors),1)') if ds else src.replace('100 * change / previous','50 * change / previous'))
   p.click('#runPython');p.wait_for_function("document.querySelector('#runPython').disabled===false",timeout=30000)
   print(p.inner_text('#pythonState')[:280],before[:80],f.locator(sel).text_content()[:80])
   assert before!=f.locator(sel).text_content() and filters.input_value()=='2025'
   if width==1280:
    d.fill('raise ValueError("invalid input")');p.click('#runPython');p.wait_for_function("!document.querySelector('#runPython').disabled")
    assert before!=f.locator(sel).text_content()and 'invalid input'in p.inner_text('#pythonState')
   p.click('#resetPython');assert before==f.locator(sel).text_content()and d.input_value()==src
   if not ds:
    d.fill(src.replace('[:10]','[:5]'));p.click('#runPython')
    p.wait_for_function("!document.querySelector('#runPython').disabled",timeout=60000)
    assert 'Top 5' in f.locator('#barNote').text_content()
    p.click('#resetPython')
   assert not errors,errors
   p.close()
 br.close()
