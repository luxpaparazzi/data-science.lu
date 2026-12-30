"""Check place, ownership and generated example references retained from the v320 release."""
import json,re
from pathlib import Path
from xml.etree import ElementTree as ET
root=Path(__file__).resolve().parents[1]
c=json.loads((root/'atlas-content.json').read_bytes())
def topics(v):
    if isinstance(v,list):
        for item in v: yield from topics(item)
    elif isinstance(v,dict):
        if 'share_lesson' in v: yield v
        else:
            for item in v.values(): yield from topics(item)
pages={v['id']:v for v in topics([c['root_pages'],c['chapters']])}
assert set(pages)==set(c['reading_order']) and len(pages)==len(c['reading_order'])==266
assert not pages['data_disciplines']['examples'] and not pages['data_disciplines']['example_boxes']
assert [k for k,p in pages.items() for e in p.get('examples',[]) if e['id']=='calc-1']==['project_healthcare']
assert len(c['workflow_map']['stage_definitions'])==9
assert len(c['release_320']['new'])==len(c['release_320']['updates'])==19
assert [x['target'] for x in c['site_tools_menu']][3:5]==['visualisation_frameworks','hf_ecosystem']
import subprocess,sys
subprocess.run([sys.executable,'-B',str(root/'quality-checks/build-review.py'),'--check'],check=True)
units=c['interaction_units']
placements=c['interaction_placements']
assert len(placements)==60 and len(set(a['topic'] for a in placements))==34
assert set(units)==set(c['review_units'])
for item in placements:
    key=item['topic']
    body=pages[key]['implementation_sections'][item['section']]['body']
    assert body.count('data-atlas-interaction="'+item['id']+'"')==1
    assert 'data-preview="review/' not in body
    for attr in ['fragment','config','control']:assert (root/item[attr]).is_file()
    target,_,frag=item['preview'].partition('#')
    if frag:assert 'id="'+frag+'"' in (root/target).read_text(encoding='utf-8'),item
for name,ids in c['review_units'].items():
    assert set(ids)=={a['topic'] for a in placements if a['unit']==name}
for k in c['release_320']['new']:
    p=pages[k]
    for svg in [p['path'],p['portrait']['path'],p['share_path'],*p['share_lesson']['artwork'].values()]:
        ET.parse(root/svg)
    for png in [p['png_path'],p['portrait']['png_path'],p['open_graph']['image_path'],p['pinterest']['image_path']]:
        assert (root/png).read_bytes()[:8]==b'\x89PNG\r\n\x1a\n',png
print('Verified all v320 placements, review files, original workflow, moved example and new artwork.')
