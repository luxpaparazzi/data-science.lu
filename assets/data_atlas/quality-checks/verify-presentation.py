"""Run from a release checkout with Playwright and optional CHROMIUM executable."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]
data=json.loads((base/'atlas-content.json').read_text(encoding='utf8'))
labels=[g['label'] for g in data['example_groups']]
assert labels[:6]==['Visualisation · Luxembourg Population','Python · Luxembourg Population','Visualisation','Python','SQL · Luxembourg Population','SQL']
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=b.new_page(offline=True,viewport={'width':1440,'height':930})
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(60000)
 p.goto((base/'index.html').as_uri()+'#ds_machine_learning')
 p.wait_for_selector('.riskGroups',state='attached')
 results=p.evaluate("""labels=>{
 const q=(s,r=document)=>[...r.querySelectorAll(s)],bad=[];
 const check=(v,msg)=>{if(!v)bad.push(msg)};
 const pages=q('#content [data-subject]');
 for(const page of pages){
   const panels=q(':scope>details.fold',page);
   let last=-1,seen=new Set();
   for(const panel of panels){
    let label=panel.querySelector('summary').textContent.trim();
    const i=panel.matches('.claims')?0:panel.matches('.exampleCode')?labels.indexOf(label)+2:label==='Tools'?100:label==='External resources'?101:1;
    check(i>=last,'order '+page.dataset.subject+' '+label);
    if(panel.matches('.exampleCode')){
     check(i>1&&!seen.has(label)&&panel.querySelector('.snippet'),'group '+page.dataset.subject+' '+label);seen.add(label)
    }
    last=i;
   }
 }
 for(const group of q('.projectSamples details.exampleCode')){
   check(group.closest('.problem')&&group.querySelector('.snippet')&&group.closest('.problem').firstElementChild.matches('p.problemLead')&&group.querySelector('summary strong')&&/ · [^0-9 ]| · [0-9]+ .+/.test(group.querySelector('summary').textContent),'problem grouping');
 }
 check(q('[data-case]').length===71&&q('.simulation').length===5,'case or simulation count');
 check(q('.shareImages a').length===pages.length,'sharing link count');
 check(!q('.projectSamples h4').some(h=>h.parentNode.matches('.problem')),'redundant problem heading');
 check(!q('.projectSamples summary').some(h=>/^(Worked example|Python coding|Git commands|Examples ·)/i.test(h.textContent.trim())),'generic label');
 const ends=q('.atlasEnding');
 for(const e of ends){
   check(e.querySelector('header').textContent.startsWith('Recap of '),e.id);
   check(q(':scope>h2',e).map(x=>x.textContent).join('|')==='Chapter recap|Explore other Atlas chapters and Demos|Subjects not currently covered in the DataAtlas',e.id+' headings');
   check(e.querySelector(':scope>p a')&&q(':scope>p',e).length>=3,e.id+' links');
   check(e.querySelector(':scope>p a[href^="demos/"]'),e.id+' demo');
   for(const t of q('.recapTopic',e)){
    check(t.querySelector('h4')&&t.querySelector('p')&&t.querySelector('details:not([open]) a')&&q('details',t).length===1,t.id);
   }
 }
 for(const a of q('.atlasEnding a[href^="#"],.atlasCase a[href^="#"]'))check(document.getElementById(a.hash.slice(1))||pages.some(x=>x.dataset.subject===a.hash.slice(1)),a.hash);
 check(!q('[download],.atlas-download,.caseFold[open],.recap[open],.atlasCase .exampleFigure').length,'controls or defaults');
 check(!q('a,button').some(a=>/^download|^export csv/i.test(a.textContent.trim())),'download label '+q('a,button').filter(a=>/^download|^export csv/i.test(a.textContent.trim())).map(e=>e.outerHTML.slice(0,200)));
 check(!q('.recap').some(t=>!t.closest('.atlasEnding')),'formula placement');
 check(new Set(q('.recap tr[id]').map(r=>r.id)).size===188,'formula rows');
 check(!q('.sampleEditor .snippet>pre').some(e=>getComputedStyle(e).backgroundColor!=='rgb(249, 251, 252)'),'dark editor');
 return [bad,[pages.length,ends.length,q('.recapTopic').length,q('.snippet').length,q('.atlasCase').length,q('.atlasEnding>p a').length,q('.exampleCode').length,q('.caseFold').length]]
 }""",labels)
 print(results)
 assert not results[0] and results[1][:5]==[247,14,69,674,71]
 p.set_default_timeout(7000)
 p.locator('[data-subject=ds_machine_learning] details[data-section=plot]:has(.riskGroups)>summary').click()
 box=p.locator('.atlasSplit:has(.riskGroups)')
 grip=box.locator('.splitGrip')
 grip.press('ArrowRight')
 assert grip.get_attribute('aria-valuenow')=='53'
 pos=grip.bounding_box()
 p.mouse.move(pos['x']+6,pos['y']+18)
 p.mouse.down()
 p.mouse.move(pos['x']-75,pos['y']+18,steps=4)
 p.mouse.up()
 assert int(grip.get_attribute('aria-valuenow'))<52
 for name in ['code','results']:
  box.get_by_role('button',name='Hide '+name,exact=True).click()
  assert box.get_attribute('data-only')
  box.get_by_role('button',name='Show '+name,exact=True).click()
 for n in [2,5]:
  box.locator('select.riskGroups').select_option(str(n))
  assert box.locator('.savedOutput svg rect').count()==n*2
  assert 'Predicted, '+str(n) in box.locator('.snippet>pre>code').inner_text()
 box.locator('.resetSnippet').click()
 assert box.locator('.riskGroups').input_value()=='4'
 box.get_by_role('button',name='Full screen',exact=True).click()
 p.wait_for_timeout(240)
 assert box.get_attribute('data-full') is not None
 p.keyboard.press('Escape')
 p.wait_for_timeout(250)
 assert box.get_attribute('data-full') is None
 p.set_viewport_size(dict(width=390,height=844))
 p.wait_for_timeout(300)
 assert box.get_attribute('data-vertical') is not None
 assert box.bounding_box()['width']<=390
 p.evaluate("location.hash=document.querySelector('.recap tr[id]').id")
 p.wait_for_timeout(500)
 assert p.locator('.recap[open]').count()==1
 assert not errors,errors
 b.close()
 print('PASS: disclosures, formula anchors, plot presets, split panes, reset, full screen and mobile')
