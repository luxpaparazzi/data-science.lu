"""Run local controller checks. Requires Playwright and Chromium. No remote inference."""
import os, functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT))) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base='http://127.0.0.1:%s/'%server.server_port
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    page=browser.new_page()
    page.goto(base+'version.txt')
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.evaluate("""async()=>{
      const get=path=>fetch(path).then(r=>r.json())
      const bindings=await get('/interactions/legacy/bindings.json'), cat=await get('/atlas-content.json'), topics={}
      function walk(x){if(!x||typeof x!=='object')return;if(x.share_lesson)topics[x.id]=x;else Object.values(x).forEach(walk)}
      walk([cat.root_pages,cat.chapters])
      const selectors={apiFilter:'#count52',energy:'#calc613 output',temperature:'#rt',routes:'#routebuttons button',compatibility:'#pair61',transport:'#apiCompare .mode',cost:'#cost'}
      const failures=[]
      for(const [id,b] of Object.entries(bindings)){
        const root=document.createElement('section'),t=topics[id]
        document.body.replaceChildren(root)
        if(b.fields.includes('implementation_sections'))root.innerHTML=t.implementation_sections.map(s=>s.body).join('')
        const module=await import('/interactions/legacy/'+b.module)
        for(const name of b.functions)try{
          module[name](root,t)
          const target=selectors[name]||'table,svg,canvas'
          if(!root.querySelector(target)) throw Error('missing '+target)
        }catch(e){failures.push(id+' '+name+' '+e.stack.slice(0,200))}
      }
      if(failures.length)throw Error(failures.join(' / '))
    }""")
    print("PASS 13 bindings")
    page.goto(base+'review/responsive.html')
    import json
    expected=json.loads((ROOT/'interactions/responsive/expected.json').read_text())
    page.wait_for_selector('#stats0',state='attached',timeout=3000)
    for width in [1440,390,820]:
        page.set_viewport_size(dict(width=width,height=950))
        page.wait_for_timeout(200)
        page.evaluate("""expected=>{
          const scope=document.querySelector('#atlas').shadowRoot
          const find=id=>scope.getElementById(id)
          const stats=()=>Array.from(scope.querySelectorAll('[id^=stats]'),x=>x.textContent).join('|')
          const check=(v,m)=>{if(!v)throw Error(m)}
          check(document.body.scrollWidth<=innerWidth+1,'overflow '+document.body.scrollWidth)
          check(stats()===expected.initial.join('|'),stats())
          function set(id,value){const e=find(id);e.value=value;e.dispatchEvent(new Event('input',{bubbles:true}))}
          set('zoom',200);check(stats()!==expected.initial.join('|'),'zoom');find('reset').click()
          check(stats()===expected.initial.join('|'),'reset')
          const buttons=scope.querySelectorAll('[data-idx]')
          check(buttons.length===18,'measurements '+buttons.length)
          for(const btn of buttons){btn.click();set('knob',find('knob').max);find('restart').click()}
          for(let i=0;i<3;i++){const panel=find('pattern'+i).querySelector('.result');set('demo'+i,find('demo'+i).min);let min=panel.offsetWidth;set('demo'+i,find('demo'+i).max);check(panel.offsetWidth>min,'panel '+i)}
        }""",expected)
    assert not errors,errors[:3]
    print('PASS responsive')
    browser.close()
    server.shutdown()
