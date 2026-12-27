from pathlib import Path
import os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width in [390,820,1440]:
        p=b.new_page(viewport=dict(width=width,height=920))
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.goto((root/'index.html').as_uri()+'#integrating_sensor_data')
        c=p.locator('section[data-subject=integrating_sensor_data]')
        c.locator('.haChapter').first.wait_for()
        assert c.locator('.haChapter').count()==14
        assert c.locator('.snippet').count()==9
        assert c.locator('atlas-explorer').count()==3
        assert c.locator('.haCode pre').evaluate_all('(nodes)=>nodes.every(n=>n.querySelector("span"))')
        print(width,c.locator('.haChapter').evaluate_all('(all)=>all.map(n=>n.scrollWidth-n.clientWidth)'),flush=True)
        assert p.evaluate('document.body.scrollWidth <= innerWidth+1')
        assert c.locator('.haChapter pre .k').first.evaluate('e=>getComputedStyle(e).color')=='rgb(255, 149, 206)'
        c.locator('.haChapter').nth(3).locator('.haCode').first.scroll_into_view_if_needed()
        if os.getenv('PREVIEW'):p.screenshot(path=os.getenv('PREVIEW')+str(width)+'.png')
        snippet=c.locator('.snippet').filter(has_text='Annual sensor volume').first
        c.locator('details.exampleCode').filter(has_text='Annual sensor volume').locator(':scope > summary').click(timeout=5000)
        snippet.locator('button.editSnippet').click(timeout=4000)
        edit=snippet.locator('textarea').last
        edit.fill('print(1)',timeout=4000)
        snippet.locator('button.resetSnippet').click(timeout=4000)
        assert 'annual(' in snippet.inner_text()
        c.locator('.haChapter a[href="#web_api_data_import"]').first.click(timeout=5000)
        p.wait_for_function('location.hash==="#web_api_data_import"',timeout=4000)
        assert not errors,errors
        p.close()
    b.close()
