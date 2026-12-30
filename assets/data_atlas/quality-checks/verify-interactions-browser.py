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
    page.add_script_tag(url=base+'interactions/runtime/plotly-basic.min.js')
    page.evaluate("""async()=>{
      const {loadUnit}=await import('/interactions/index.mjs')
      const json=path=>fetch('/interactions/'+path+'.json').then(r=>r.json())
      const cfg=unit=>json(unit+'/config')
      const check=(condition,message)=>{if(!condition)throw Error(message)}
      const pop=await json('inputs/population')
      const roc=await loadUnit('roc'), config=await cfg('roc')
      const runtime=await fetch('/interactions/runtime/python-worker.gz.b64').then(r=>r.text())
      const runner=roc.pythonRunner(config,pop,runtime)
      try{
        for(const cut of [10,12,10]){
          const figure=await runner.run(cut),rates=roc.summarize(config,pop,cut)
          check(figure.data[1].x[0]===rates.x&&figure.data[1].y[0]===rates.y,'ROC point')
        }
      }finally{runner.dispose()}
      const plot=await loadUnit('plotly'), settings=await cfg('plotly')
      for(const lang of ['python','javascript']){
        const node=document.createElement('div')
        document.body.append(node)
        const dispose=await plot.mount(window.Plotly,node,settings,lang)
        check(node.data[1].y[0]===15,'Saved average')
        if(lang==='javascript'){
          node.emit('plotly_sliderchange',{step:{value:'5'}})
          check(node.data[1].y[0]===16.6,'Recalculated average')
        }
        dispose();node.remove()
      }
      const m=await loadUnit('frameworks'), c=await cfg('frameworks')
      for(const [index] of c.kits.entries()){
        const {example,stylesheet,theme}=m.select(c,index,'layout')
        const raw=await fetch('/interactions/frameworks/'+example).then(r=>r.json())
        const css=await fetch('/interactions/frameworks/'+stylesheet).then(r=>r.text())
        const frame=document.createElement('iframe')
        frame.setAttribute('sandbox','allow-same-origin')
        frame.srcdoc=m.outputDocument(m.result(raw,css),theme)
        await new Promise(resolve=>{frame.onload=resolve;document.body.append(frame)})
        check(frame.contentDocument.body.textContent.includes('2025'),'Framework '+index)
        frame.remove()
      }
      const hf=await loadUnit('hugging-face'),io=await loadUnit('iot'),room=await loadUnit('sqlrooms')
      check(hf.bill(await cfg('hugging-face'),.4,1800,31).total===21,'Billing')
      check(io.history(await cfg('iot'),'06:15',false).rows.length===0,'Credentials')
      check(room.compare(await cfg('sqlrooms'),pop,'Decline').total===-318,'SQLRooms')
    }""")
    print('Browser module checks passed')
    browser.close()
    server.shutdown()
