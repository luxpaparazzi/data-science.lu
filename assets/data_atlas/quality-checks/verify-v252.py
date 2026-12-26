"""Run from the ZIP root with CHROMIUM set to the browser executable."""
from pathlib import Path
import json, os, threading
from xml.etree import ElementTree as ET
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
data=json.loads((root/'infographics.json').read_text())
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
    def handle(self):
        try: super().handle()
        except (BrokenPipeError,ConnectionResetError):pass
def walk(x):
    if isinstance(x,dict):
        if 'editorial' in x:yield x
        else:
            for a in x.values():yield from walk(a)
    elif isinstance(x,list):
        for a in x:yield from walk(a)
pages={v['id']:v for v in walk([data['root_pages'],data['chapters']])}
dates={e.findtext('{*}loc'):e.findtext('{*}lastmod') for e in ET.parse(root/'metadata/sitemap-atlas.xml').getroot()}
def check(browser,base,width):
    p=browser.new_page(viewport={'width':width,'height':940})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(base+'index.html#duckdb')
    p.wait_for_selector('#content [data-subject=duckdb] h1')
    assert p.locator('[data-subject=duckdb] h1').evaluate("e=>getComputedStyle(e).outlineStyle")=='none'
    assert not p.locator('.flowToggle,.flowWindow').count()
    allrows=p.locator('#content>section[data-subject]').evaluate_all("""els=>els.map(e=>[e.dataset.subject,e.querySelector('.atlas-date')?.textContent||'', [...e.querySelectorAll('.contextWorkflow dd')].map(a=>a.textContent),[...e.querySelectorAll('[data-implementation]')].map(a=>a.href)])""")
    assert len(allrows)==len(pages)
    pairs=set()
    for key,label,lines,dest in allrows:
        v=pages[key]
        day=dates[v['seo']['canonical_url']]
        assert label==('Last updated: '+'.'.join(day.split('-')[::-1]) if day else ''),key
        assert lines==[r['application'] for r in v.get('contextual_workflow',[])],key
        for href in dest:pairs.add((key,href))
    assert len(pairs)==32
    p.goto(base+'index.html#duckdb-wasm')
    p.wait_for_selector('button[data-demo=patients]')
    for kind,expected in [('patients','35.00'),('check','100'),('csv','213766'),('parquet','3205')]:
        button=p.locator('button[data-demo="'+kind+'"]')
        assert button.count()==1
        button.evaluate("e=>e.closest('details').open=true")
        box=button.locator('xpath=../..')
        def run(value):
            button.click()
            box.locator('.liveDuck table').wait_for(timeout=60000)
            assert value in box.locator('.liveDuck table').inner_text()
        run(expected)
        if kind in ('patients','csv'):
            box.locator('.editSnippet').click()
            field=box.locator(':scope > textarea')
            field.fill(field.input_value().replace('2026','2025').replace('AVG','MAX').replace('average_age','maximum_age'))
            run('40' if kind=='patients' else '210561')
            box.locator('.resetSnippet').click()
            run(expected)
    print(width,'validated all topic dates, workflow rows and SQL drills')
    p.close()
    for variant,folder in [('bi','luxembourg-population'),('ds','luxembourg-population-ds-ml')]:
        p=browser.new_page(viewport={'width':width,'height':940})
        p.on('pageerror',lambda e: errors.append(str(e)))
        for mode,docs in data['implementation_guides'][variant].items():
            dest=base+'demos/'+folder+'/index.html#'+mode
            for key,_ in docs:pairs.remove((key,dest))
            if width>700 or mode=='analyse':p.goto(dest,wait_until='domcontentloaded')
            else:p.evaluate('mode=>location.hash=mode',mode)
            p.wait_for_function('m=>window.demoShareState && window.demoShareState().mode===m',arg=mode)
            p.wait_for_function('key=>document.querySelector("#tip .techDocs a")?.hash==="#"+key',arg=docs[0][0])
            assert p.locator('#tip .techDocs a').evaluate_all('a=>a.map(x=>x.href)')==[base+'index.html#'+k for k,_ in docs]
            assert p.locator('#tip').evaluate('e=>e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1')
            if mode=='explore':
                p.frame_locator('#result').locator('#activate').click()
                p.wait_for_function("()=>document.getElementById('tip').textContent.includes('SQL active')",timeout=60000)
                assert p.locator('#tip a[href$="#duckdb"]').is_visible()
        p.close()
    assert not pairs and not errors,(pairs,errors)
    print(width,'verified 32 reciprocal destinations and both SQL dashboards')
if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=root)) as srv:
        threading.Thread(target=srv.serve_forever,daemon=True).start()
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
            for width in (1380,390):check(browser,'http://127.0.0.1:'+str(srv.server_port)+'/',width)
            browser.close()
        srv.shutdown()
