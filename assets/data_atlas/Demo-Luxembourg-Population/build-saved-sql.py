"""Regenerate the two display-only SQL snapshots after publishing the reports."""
import functools,http.server,json,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=root))
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 for sub in ('','ds/'):
  p=b.new_page(viewport={'width':1024,'height':920})
  p.goto('http://127.0.0.1:'+str(srv.server_port)+'/'+sub+'explore.html')
  p.locator('#activate').click()
  p.locator('#firstView').wait_for(state='hidden')
  p.locator('#density-comparison').wait_for(state='visible')
  p.wait_for_function("document.querySelector('#density-comparison').shadowRoot.querySelector('#engineNote').textContent.includes('1,600')")
  panel=p.evaluate("""ds=>{
   function freeze(node){
    const copy=node.cloneNode(true)
    const picks=node.querySelectorAll('select')
    copy.querySelectorAll('select').forEach((el,i)=>el.replaceWith(document.createTextNode(picks[i].selectedOptions[0]?.textContent||'')))
    const inputs=node.querySelectorAll('input')
    copy.querySelectorAll('input').forEach((el,i)=>el.replaceWith(document.createTextNode(inputs[i].value)))
    copy.querySelectorAll('script,iframe,canvas,link,button[hidden],noscript').forEach(e=>e.remove())
    copy.querySelectorAll('button,a').forEach(e=>{e.removeAttribute('href');e.disabled=true;e.style.cursor='default'})
    copy.querySelectorAll('*').forEach(el=>{for(const a of [...el.attributes])if(a.name.startsWith('on'))el.removeAttribute(a.name)})
    return copy.innerHTML
   }
   const map=document.querySelector('#density-comparison')
   const section=document.querySelector(ds?'#ready':'#report')
   const holder=document.createElement('div')
   holder.append(section.cloneNode(true))
   const mapHolder=document.createElement('div')
   mapHolder.append(...[...map.shadowRoot.childNodes].map(x=>x.cloneNode(true)))
   const panel=freeze(section)
   return {map:freeze(mapHolder),panel}
  }""",bool(sub))
  assert len(panel['map'])>5000 and len(panel['panel'])>500
  panel['css']=(root/sub/('present.css' if sub else 'report.css')).read_text(encoding='utf8')
  script=(root/'source/saved-output.js').read_text(encoding='utf8').replace('/*SAVED_DATA*/',json.dumps(panel,ensure_ascii=False))
  (root/sub/'saved-sql.js').write_text(script,encoding='utf8')
  print(sub,len(script))
  p.close()
 b.close()
srv.shutdown()
