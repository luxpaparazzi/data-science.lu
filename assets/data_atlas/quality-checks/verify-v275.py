"""Check the two Venn layouts, exports and interactive link regions."""
import json, os, struct, xml.etree.ElementTree as ET
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
v=next(c['landing_page'] for c in json.loads((root/'infographics.json').read_text())['chapters'] if c['landing']=='computing_disciplines')
for i,name in enumerate([v['path'],v['portrait']['path'],v['share_path'],*v['share_lesson']['artwork'].values()]):
    content=(root/name).read_text()
    labels=[t.text for t in ET.fromstring(content).iter('{http://www.w3.org/2000/svg}text')]
    assert 'Applications' not in labels and labels.count('Software engineering')==1
    assert ('Data-Science.lu' in content)==(i>=2)
    assert 'Cycling performance' not in content
for f,size in [(v['png_path'],(2000,1263)),(v['open_graph']['image_path'],(1200,630)),(v['pinterest']['image_path'],(1000,1500))]:
    assert struct.unpack('>II',(root/f).read_bytes()[16:24])==size
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width,layout in [(1440,v),(390,v['portrait'])]:
        p=browser.new_page(viewport=dict(width=width,height=920))
        p.goto((root/'index.html').as_uri()+'#computing_disciplines')
        obj=p.locator('object[data-file="'+layout['path']+'"]').first
        obj.wait_for(state='attached')
        obj.scroll_into_view_if_needed()
        anchors=obj.locator('xpath=following-sibling::div[1]/a')
        assert anchors.evaluate_all('(a)=>a.map(e=>e.hash.slice(1))')==v['map_links']
        assert anchors.evaluate_all('(a)=>a.every(e=>e.getBoundingClientRect().width>0)')
        print(width,layout['path'],'five targets')
        p.close()
    browser.close()
