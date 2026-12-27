"""Re-render the four standalone 2000 px downloads from approved SVGs."""
import json, os
from pathlib import Path
from xml.etree import ElementTree as ET
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
C=json.loads((ROOT/'infographics.json').read_text())
def records(n):
    if isinstance(n,dict):
        yield n
        for v in n.values():yield from records(v)
    elif isinstance(n,list):
        for v in n:yield from records(v)
ids={'sensor_iot_data','integrating_sensor_data','tools-overview'}
paths=[(p['share_path'],p['png_path']) for p in records(C) if p.get('id') in ids and p.get('share_path')]
a=next(p['artwork'] for p in C['study_pages'] if p['id']=='smart_building_study')
paths.append((a['download'],a['png']))
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    page=browser.new_page()
    for source,dest in paths:
        svg=(ROOT/source).read_text()
        w,h=map(float,ET.fromstring(svg).attrib['viewBox'].split()[2:])
        page.set_viewport_size(dict(width=2000,height=round(2000*h/w)))
        page.set_content('<style>body{margin:0}body>svg{display:block;width:100%;height:auto}</style>'+svg)
        page.evaluate('document.fonts.ready')
        page.screenshot(path=str(ROOT/dest))
    browser.close()
