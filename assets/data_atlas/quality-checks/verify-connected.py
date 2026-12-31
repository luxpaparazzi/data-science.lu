"""Verify the v326 catalogue, connected preview and full reader. Optional --browser uses Playwright."""
from pathlib import Path
import json, os, sys, struct
from xml.etree import ElementTree as ET
root=Path(__file__).resolve().parents[1]
data=json.loads((root/'atlas-content.json').read_bytes())
def records(node):
    if isinstance(node,list):
        for v in node:yield from records(v)
    elif isinstance(node,dict):
        if 'share_lesson' in node:yield node
        else:
            for v in node.values():yield from records(v)
pages={r['id']:r for r in records([data['root_pages'],data['chapters']])}
cc=data['connected_chapters']
routes=cc['routes']
assert data['schema_version']==57 and data['atlas_version']==326
assert len(pages)==len(set(data['reading_order']))==len(data['reading_order'])==294
assert set(pages)==set(data['reading_order'])
assert len(cc['order'])==len(set(routes.values()))==45
assert cc['order']==[routes[k]for g in cc['groups']for k in g['ids']]
assert len(set(cc['new_topics']))==28 and set(cc['new_topics'])<=pages.keys()
assert len(set(x['id']for x in cc['examples']))==len(cc['examples'])==214
assert set(cc['order'])=={k for k in pages if 'connected' in pages[k]}
assert all(item['topic'] in pages for item in cc['targets'].values())
for a in cc['examples']:
    assert cc['targets'][a['id']]['topic']==routes[a['owner']]
for k in cc['order']:
    doc=pages[k]['connected']
    assert routes[doc['key']]==k
    assert all(t['target'] in pages for t in doc['links'])
    assert all(any(e['id']==ex['native_id'] for e in pages[k]['examples']) for ex in doc['snippets'])
for k in cc['new_topics']:
    row=pages[k]
    for name in (row['path'],row['portrait']['path'],row['share_path'],*row['share_lesson']['artwork'].values()):
        ET.parse(root/name)
    for name,width,height in [(row['png_path'],2000,None),(row['open_graph']['image_path'],1200,630),(row['pinterest']['image_path'],1000,1500)]:
        w,h=struct.unpack('>II',(root/name).read_bytes()[16:24])
        assert w==width and (height is None or h==height),name
for g in cc['groups']:
    pos=[data['reading_order'].index(routes[k])for k in g['ids']]
    assert sorted(pos)==pos,g['label']
assert data['interaction_units']['frameworks']['config']['chapter_end']['formula_numbers']==[1,5]
assert 'Raspberry Pi' not in [r['label']for g in data['tools_navigation']if g['landing']=='smart_home_iot' for r in g['children']]
print('PASS 294 topics, 45 connected records, 28 new artwork sets and 214 example destinations')
if '--browser' in sys.argv:
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        page=browser.new_page(offline=True,viewport=dict(width=1450,height=920))
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto((root/cc['preview']).as_uri(),timeout=60000)
        page.wait_for_timeout(650)
        assert page.evaluate('order.length')==45
        assert page.evaluate('exampleIndex.length')==214
        assert not page.evaluate('''[...document.querySelectorAll('#content a[href^="#"]')].filter(a=>!document.getElementById(a.getAttribute('href').slice(1))).map(a=>a.getAttribute('href'))''')
        assert page.evaluate('''document.getElementById('fwMount').shadowRoot.querySelectorAll('#equations>div').length''')==2
        for w in [390,1450]:
            page.set_viewport_size(dict(width=w,height=895))
            page.wait_for_timeout(350)
            for name in routes:
                page.evaluate('id=>go(id)',name)
                page.wait_for_timeout(65)
                assert page.evaluate('id=>current===id && by(id).scrollWidth<=by(id).clientWidth+1',name),(name,w)
        errors_run=page.evaluate('''async()=>{const bad=[];let n=0;for(const [id,x] of Object.entries(examples)){if(x.local)continue;n++;let out=await runExample(sourceFor(x,x.code));if(out.trim()!==x.output.trim())bad.push(id)}return [n,bad]}''')
        assert errors_run==[78,[]],errors_run
        page.goto((root/'index.html').as_uri()+'#mqtt',timeout=90000)
        page.wait_for_selector('section[data-subject=mqtt]',state='attached',timeout=60000)
        assert page.locator('section[data-subject]').count()==294
        assert page.locator('.connectedOpen').count()==45
        for key in cc['order']:
            assert page.locator('section[data-subject="'+key+'"] .connectedOpen').get_attribute('href')==cc['preview']+'#'+pages[key]['connected']['key']
        assert not errors,errors[:5]
        browser.close()
        print('PASS 45 pages at both widths, 78 browser results, complete reader and 45 interactive links')
