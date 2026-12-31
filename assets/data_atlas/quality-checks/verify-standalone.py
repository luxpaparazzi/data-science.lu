"""Exercise all standalone units against captured v323 results using only the supplied runtime."""
import os, functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=os.getenv('ATLAS_STANDALONE_ROOT',str(ROOT)))) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base='http://127.0.0.1:%s/'%server.server_port
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    page=browser.new_page()
    page.goto(base+'interactions/standalone/units.json')
    import json
    folder=ROOT/'interactions/standalone'
    units=json.loads((folder/'units.json').read_text())
    expected=json.loads((folder/'expected.json').read_text())
    errors=[];requests=[]
    page.on('pageerror',lambda e: errors.append(e.stack[:260]))
    page.on('console',lambda msg:errors.append(msg.text[:240]) if msg.type=='error' else None)
    page.on('response',lambda r:errors.append([r.status,r.url]) if r.status>=400 else None)
    page.on('request',lambda r:requests.append(r.url))
    page.set_default_timeout(12000)
    for name,spec in units.items():
        errors.clear();requests.clear()
        page.goto(base+('interactions/standalone/host.html?unit='+name),wait_until='domcontentloaded')
        page.wait_for_function('document.documentElement.dataset.ready||document.documentElement.dataset.error')
        assert page.evaluate('document.documentElement.dataset.ready')==name,errors
        assert not any('/review/' in path or path.endswith(spec['owner']) for path in requests)
        page.wait_for_timeout(160)
        result=[]
        if 'map' in spec:
            if name.endswith('explore'):
                assert not any('/vendor/duckdb' in path or '/vendor/engine' in path for path in requests)
                assert page.locator('#saved-output').count()==1
                page.evaluate('async()=>await window.activateSQL()')
                page.wait_for_timeout(300)
                assert page.locator('#saved-output').count()==0,(name,errors,page.locator('body').inner_text()[:250])
            def capture():
                return page.evaluate("""()=>{const r=document.getElementById('density-comparison').shadowRoot;return ['focusName','focusPop','focusArea','mapTitle','k'].map(k=>r.getElementById(k).textContent.trim().replace(/\\s+/g,' '))}""")
            page.wait_for_function("document.getElementById('density-comparison')?.shadowRoot?.querySelector('#focusName')?.textContent")
            result.append(capture())
            page.evaluate("""()=>{const r=document.querySelector('#density-comparison').shadowRoot;const city=r.querySelector('#city');city.selectedIndex=city.selectedIndex===1?2:1;city.dispatchEvent(new Event('change',{bubbles:true}))}""")
            page.wait_for_timeout(220)
            result.append(capture())
            assert result[0][0]!=result[1][0],(name,result)
            page.evaluate("""()=>{const r=document.querySelector('#density-comparison').shadowRoot;r.querySelector('#measure').value='density';r.querySelector('#measure').dispatchEvent(new Event('change',{bubbles:true}));r.querySelector('#flip').click()}""")
            page.wait_for_timeout(120)
            result.append(capture())
        if name=='compose-generator':
            page.fill('#port','80')
            assert page.locator('#generate').is_disabled()
            page.fill('#port','9123');page.select_option('#rule','no')
            result.append(page.locator('#yaml').text_content())
            with page.expect_download() as dl:page.click('#generate')
            result.append(dl.value.path().read_text())
            page.get_by_text('Reset',exact=True).first.click()
            assert page.input_value('#port')=='8080'
        if name=='directional-flows':
            result.append(page.locator('#total').text_content())
            page.select_option('#focus','DI');page.select_option('#period',index=1)
            result.append(page.locator('#total').text_content())
            for label in ('Locations CSV','Flows CSV'):
                with page.expect_download() as dl:page.get_by_text(label,exact=True).click()
                result.append(dl.value.path().read_text())
            page.locator('#links g').first.evaluate('e=>e.dispatchEvent(new MouseEvent("click",{bubbles:true}))')
            assert page.input_value('#focus')=='LU'
        if name=='commuting-map':
            result.append(page.locator('#subtotal').text_content())
            page.select_option('#country',index=1)
            result.append(page.locator('#subtotal').text_content())
            page.click('#reset')
            assert page.locator('#subtotal').text_content()==result[0]
        if name=='weather':
            for index in range(page.locator('#nav button').count()):
                page.locator('#nav button').nth(index).click()
                result.append(page.locator('h2').first.inner_text())
                if page.locator('select').count():page.locator('select').first.select_option(index=0)
            page.get_by_text('Reset view',exact=False).first.click()
            with page.expect_download() as dl:page.get_by_text('Export Findel',exact=False).first.click()
            result.append(len(dl.value.path().read_bytes()))
        assert result and not errors,(name,errors)
        print(name,str(result[0])[:58],flush=True)
        assert result==expected[name],(name,result,expected[name])
    errors.clear()
    page.goto(base+'interactions/standalone/units.json')
    page.set_viewport_size(dict(width=390,height=844))
    page.evaluate("""async()=>{
      const api=await import('/interactions/standalone/index.mjs')
      const a=document.createElement('div'),b=document.createElement('div')
      document.body.replaceChildren(a,b)
      const left=await api.mount(a,'compose-generator'),right=await api.mount(b,'compose-generator')
      const port=instance=>instance.frame.contentDocument.querySelector('#port')
      port(left).value='9444'
      port(left).dispatchEvent(new Event('input'))
      if(port(right).value!=='8080')throw Error('shared state')
      const fresh=await left.reset()
      if(port(fresh).value!=='8080'||left.frame.isConnected)throw Error('reset')
      fresh.destroy();right.destroy()
      if(document.querySelector('iframe'))throw Error('teardown')
      const view=await api.mount(a,'bi-compare-parquet')
      if(view.frame.contentDocument.querySelector('#status').textContent!=='Parquet · Hyparquet')throw Error('Parquet label')
      view.destroy()
    }""")
    print('PASS simultaneous mounts, reset, disposal and Parquet mode')
    for key in ['bi-present','ml-present']:
        page.evaluate("""async id=>{
          const {reportEditor}=await import('/interactions/standalone/editor.mjs')
          const editor=await reportEditor(id)
          const frame=document.createElement('iframe')
          frame.setAttribute('sandbox','allow-scripts')
          document.body.replaceChildren(frame)
          editor.preview(frame,{...editor.original,HTML:'<p id="changed">Edited</p>'+editor.original.HTML})
        }""",key)
        frame=page.frames[-1]
        frame.wait_for_selector('#changed',state='attached')
        frame.wait_for_selector('html[data-ready=true]',state='attached')
        assert frame.locator('#density-comparison #focusName').text_content()
        print('PASS sandbox draft',key)
    assert not errors,errors[:3]
    browser.close()
    server.shutdown()
