"""Check the full reader, inline benchmark controls, lazy loading and desktop/mobile sizing."""
from pathlib import Path
import os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
    def handle(self):
        try: super().handle()
        except (BrokenPipeError,ConnectionResetError):pass
def shot(p,name):
    if os.getenv('ATLAS_SHOTS'):p.screenshot(path=os.path.join(os.environ['ATLAS_SHOTS'],name+'.png'))
def align(item):
    item.evaluate("""e=>{const r=document.getElementById('content');r.scrollTop+=e.getBoundingClientRect().top-r.getBoundingClientRect().top-10}""")
def test(br,base,width):
    pg=br.new_page(viewport=dict(width=width,height=890))
    pg.set_default_timeout(12000)
    hits=[];errors=[]
    pg.on('pageerror',lambda e: errors.append(str(e)))
    pg.on('request',lambda r:hits.append(r.url))
    pg.goto(base+'#duckdb-performance')
    entry=pg.locator('#duckdb-benchmark')
    entry.wait_for()
    pages=pg.locator('#content>section')
    assert pages.count()==210
    viewers=pg.locator('.atlasBenchmark')
    print(width,viewers.evaluate_all('els=>els.map(e=>e.closest("section").dataset.subject)'))
    assert viewers.count()==10
    assert not pg.locator('#content a:not([download])[href*="benchmark.html"],#content a.btn').count()
    assert not pg.locator('.atlasBenchmark iframe').count()
    assert not any('benchmark.html' in u or 'engine-' in u for u in hits)
    assert not pg.evaluate("""()=>[...document.querySelectorAll('#content>section')].some(s=>{
      const links=[...s.querySelectorAll('a[href]:not([download])')].map(a=>a.getAttribute('href')).filter(h=>h.includes('.html')&&!h.startsWith('http'));
      return new Set(links).size!==links.length;
    })""")
    if os.getenv('ATLAS_SHOTS'):
        entry.locator('..').screenshot(path=os.path.join(os.environ['ATLAS_SHOTS'],'after'+str(width)+'.png'))
    summary=entry.locator('summary')
    summary.focus();summary.press('Enter')
    frame=entry.frame_locator('iframe')
    frame.locator('#run').wait_for()
    pg.wait_for_timeout(350)
    align(entry);shot(pg,'expanded'+str(width))
    assert not any('engine-' in u for u in hits)
    assert frame.locator('body').evaluate('e=>e.scrollWidth<=innerWidth+1'), 'overflow'
    frame.locator('#kind').select_option('sum')
    summary.press('Space');pg.wait_for_timeout(120)
    assert not entry.evaluate('e=>e.open')
    summary.press('Enter')
    assert frame.locator('#kind').input_value()=='sum'
    assert len([u for u in hits if 'benchmark.html?' in u])==1
    frame.locator('#kind').select_option('day')
    frame.locator('#test').select_option('small')
    frame.locator('#run').click()
    frame.locator('#status').filter(has_text='All results matched').wait_for(timeout=90000)
    assert any('engine-' in u for u in hits)
    print(width,'quick run matched, selection preserved, no early engine')
    frame.locator('#stopTest').click()
    frame.locator('#run').wait_for()
    summary.click()
    for det in pg.locator('details[data-viewer="sample_data/clinic_benchmark.html"]').all():
        det.evaluate("""e=>{for(let a=e.parentElement;a;a=a.parentElement)if(a.matches('details'))a.open=true;e.open=true}""")
        f=det.frame_locator('iframe')
        f.locator('#plot').wait_for()
        f.locator('[data-action="Drill"]').click()
        assert f.locator('[data-action="Drill"]').get_attribute('aria-pressed')=='true'
        if det.get_attribute('id')=='clinic-performance':
            align(det);pg.wait_for_timeout(200);shot(pg,'clinic'+str(width))
        assert f.locator('body').evaluate('e=>e.scrollWidth<=innerWidth+1'), 'clinic overflow'
        det.evaluate('e=>e.open=false')
    for anchor in ('duckdb-benchmark','clinic-performance'):
        pg.evaluate('id=>location.hash=id',anchor)
        pg.wait_for_selector('#'+anchor+'[open] iframe')
    assert not errors,errors
    print(width,'9 clinic panels and both deep links OK')
    pg.close()
with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=root)) as srv:
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    with sync_playwright() as pw:
        br=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        for width in (1380,390):test(br,'http://127.0.0.1:'+str(srv.server_port)+'/index.html',width)
        p=br.new_page()
        p.goto((root/'index.html').as_uri()+'#duckdb-benchmark')
        f=p.frame_locator('#duckdb-benchmark iframe')
        f.locator('#kind').select_option('sum')
        assert f.locator('#kind').input_value()=='sum'
        assert not f.locator('#run').is_visible()
        print('File mode shows saved interactive results')
        br.close()
    srv.shutdown()
