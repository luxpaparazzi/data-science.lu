from pathlib import Path
import os, json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
def topics(value):
    if isinstance(value, dict):
        if value.get("id") == "home_assistant" and value.get("examples"):
            yield value
        for child in value.values():
            yield from topics(child)
    elif isinstance(value, list):
        for child in value:
            yield from topics(child)

topic, = topics(json.loads((root/'atlas-content.json').read_text(encoding="utf-8")))
annual, = [e for e in topic['examples'] if e['id']=='home-assistant-annual_volume']
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width in [390,820,1440]:
        p=b.new_page(viewport=dict(width=width,height=920))
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.goto((root/'index.html').as_uri()+'#home_assistant')
        c=p.locator('section[data-subject=home_assistant]')
        c.locator('.haChapter').first.wait_for()
        assert c.locator('.integratedUnit').count()==len(topic['implementation_sections'])==7
        assert c.locator('.haChapter').count()==10
        pipeline=p.locator('section[data-subject=iot_data_pipelines]')
        assert pipeline.locator('.haChapter').count()==1
        c.locator('#gap').evaluate("e=>{e.checked=true;e.dispatchEvent(new Event('change'))}")
        assert '€0.8544 to €1.2104' in c.locator('#cost').text_content()
        anchors = c.locator('.snippet').evaluate_all('nodes=>nodes.map(n=>n.id)')
        assert sorted(anchors)==sorted(e['example_anchor'] for e in topic['examples'])
        assert c.locator('atlas-explorer').count()==1 and pipeline.locator('atlas-explorer').count()==2
        assert c.locator('.haCode pre').evaluate_all('(nodes)=>nodes.every(n=>n.querySelector("span"))')
        print(width,c.locator('.haChapter').evaluate_all('(all)=>all.map(n=>n.scrollWidth-n.clientWidth)'),flush=True)
        assert p.evaluate('document.body.scrollWidth <= innerWidth+1')
        assert c.locator('.haChapter pre .k').first.evaluate('e=>getComputedStyle(e).color')=='rgb(255, 149, 206)'
        c.locator('.haChapter .haCode').first.evaluate("n=>{for(let a=n;a;a=a.parentElement)if(a.matches('details'))a.open=true;n.scrollIntoView()}")
        if os.getenv('PREVIEW'):p.screenshot(path=os.getenv('PREVIEW')+str(width)+'.png')
        snippet=c.locator('#'+annual['example_anchor']).locator('xpath=ancestor::*[contains(concat(" ",normalize-space(@class)," ")," atlasSplit ")][1]')
        snippet.evaluate("el=>{for(let p=el.parentElement;p;p=p.parentElement)if(p.matches('details'))p.open=true}")
        snippet.locator('button.editSnippet').click(timeout=4000)
        edit=snippet.locator('textarea').last
        edit.fill('print(1)',timeout=4000)
        snippet.locator('button.resetSnippet').click(timeout=4000)
        assert 'annual(' in snippet.inner_text()
        jump=c.locator('a[href="#web_api_data_import"]').first
        jump.evaluate("n=>{for(let a=n;a;a=a.parentElement)if(a.matches('details'))a.open=true}")
        jump.click(timeout=5000)
        p.wait_for_function('location.hash==="#web_api_data_import"',timeout=4000)
        assert not errors,errors
        p.close()
    b.close()
