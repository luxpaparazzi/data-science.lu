"""Check the computing chapter from a fresh local extraction."""
import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
d=json.loads((root/'infographics.json').read_text())
assert d==json.loads((root/'atlas-offline.js').read_text().split('=',1)[1].strip().rstrip(';'))
key='computing_disciplines'
v=next(c['landing_page'] for c in d['chapters'] if c['landing']==key)
for layout in [v,v['portrait']]:
    assert [a['target'] for a in layout['hotspots']]==v['map_links']
    for h in layout['hotspots']:
        assert 0<=h['left']<h['left']+h['width']<=100 and 0<=h['top']<h['top']+h['height']<=100
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width in [360,820,1440]:
        p=b.new_page(viewport=dict(width=width,height=890))
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.goto((root/'index.html').as_uri()+'#'+key)
        p.locator('.cpProject').wait_for(state='attached')
        assert p.locator('.cpCase').count()==4
        assert p.locator('.cpRole').count()==18
        assert p.locator('.cpAtlas,.cpRole,.cpCase').evaluate_all('(a)=>a.every(e=>e.scrollWidth<=e.clientWidth+1)')
        assert p.locator('#tree a[href="#computing_disciplines"]').count()==1
        if width==1440:
            p.locator('#search').fill('Cycling')
            assert p.locator('#tree a[href="#computing_disciplines"]').count()==1
            p.locator('#search').fill('')
        p.locator('.cpTry summary').focus()
        p.keyboard.press('Enter')
        assert p.locator('.cpTry[open]').count()==1
        assert not errors,errors
        print(width,'px, passed')
        p.close()
    b.close()
