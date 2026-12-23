"""Rebuild both sizes of the Luxembourg study and DS/ML sharing charts.
Run with Python, Playwright and Chromium. Set CHROMIUM to a browser executable
if Chromium is not installed through Playwright.
"""
import base64
import html
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

here = Path(__file__).resolve().parent
demo = here.parent
atlas = demo.parent
output = atlas / 'png'
logo = base64.b64encode((atlas/'data-science-lu-horizontal.svg').read_bytes()).decode()
style = (here/'cards.css').read_text(encoding='utf-8')
rows = json.loads((demo/'data/rows.json').read_text(encoding='utf-8'))
paths = json.loads((demo/'data/map.json').read_text())['paths']
scores = sorted(json.loads((demo/'ds/summary.json').read_text())['models'],key=lambda x:x['test'])
# A new release may require new text, alt descriptions and labels.
assert len(rows) == len(paths) == 100
assert len(scores) == 7 and [m['key'] for m in scores[:2]] == ['average','linear']
assert [round(m['test'],3) for m in scores[:2]] == [1.213,1.243]
assert all(len(m['byYear']) == 3 and set(m['byYear'])=={'2024','2025','2026'} and m['test']<1.5 for m in scores)
current = sum(r['y2026'] for r in rows)
gain = current - sum(r['y2025'] for r in rows)
up = sum(r['y2026']>r['y2025'] for r in rows)
down = sum(r['y2026']<r['y2025'] for r in rows)
assert (current,gain,up,down) == (690959,8986,83,17)


report=json.loads((demo/'ds/density_results.json').read_text())
areas=json.loads((demo/'data/density/areas.json').read_text())
def study():
    shapes=''.join(f'<path fill="{colour}" d="{paths[c]}"/>' for c,r in report['local'].items() for colour in ['#6fe1c5' if r['lower'] else '#ffae6f'])
    return f"""
    <section><h1>Where did Luxembourg <em>grow faster?</em></h1>
    <p>We split 100 municipalities by density in 2011 and compared their average population growth through 2026.</p></section>
    <div class="map"><svg viewBox="0 0 428 608" stroke="#102f44" stroke-width="1.5" fill-rule="evenodd">{shapes}</svg></div>
    <div class="key"><div><i></i><b>+{report['halves']['lower']['mean']:.1f}%</b> Less dense half</div>
    <div><i></i><b>+{report['halves']['upper']['mean']:.1f}%</b> Denser half</div></div>"""

def bi():
    ranked=sorted([(r['y2026']/areas[r['code']],r['municipality']) for r in rows],reverse=True)[:5]
    bars=''.join(f'<div class="item"><span>{name}</span><i style="--width:{v/28}%"></i><b>{v:,.0f}</b></div>' for v,name in ranked)
    return f"""<section><span class="overline">Luxembourg population</span>
      <h1>Two cities, <em>almost tied</em></h1>
      <p>Just <strong>eight residents per km²</strong> separate Luxembourg City and Esch-sur-Alzette. The national average is 267.</p></section>
      <div class="results"><h2>Five densest municipalities</h2><p>Residents per km² · 1 January 2026</p><div class="chart">{bars}</div></div>"""

def ds_ml():
    bars = ''.join(
        '<div class="item"><span>'+html.escape(m['label'])+'</span>'
        + '<i style="--width:'+str(m['test']/1.5*100)+'%"></i>'
        + f'<b>{m["test"]:.3f}</b></div>' for m in scores
    )
    return f"""
    <section>
      <span class="overline">Luxembourg population</span>
      <h1>Can a simple <em>average</em> win?</h1>
      <p>The <strong>three-year average</strong> had the smallest error across 300 forecasts of municipal growth.</p>
    </section>
    <div class="results">
      <h2>Mean absolute error</h2>
      <p>Percentage points · Lower is better</p>
      <div class="chart">{bars}</div>
    </div>"""


def card(name,portrait):
    study_card = name=='study'
    label = 'Studies' if study_card else 'Demo &nbsp; / &nbsp; DS &amp; ML'
    subject = 'Municipal population' if study_card else 'One-year forecasts'
    period = '2025–2026' if study_card else '2024–2026'
    source = 'STATEC &nbsp; · &nbsp; ACT boundaries' if study_card else 'Data-Science.lu &nbsp; · &nbsp; STATEC data'
    if study_card:period='2011–2026'
    if name=='bi':label='Demo &nbsp; / &nbsp; BI';subject='Municipal density';period='2026'
    return f"""<!doctype html>
    <html lang="en-GB">
    <meta charset="utf-8">
    <style>{style}</style>
    <body data-page="{name}" class="{name if study_card else 'ds_ml'} {'pin' if portrait else 'wide'}">
      <header><img src="data:image/svg+xml;base64,{logo}" alt="Data-Science.lu"><span>{label}</span></header>
      <main>{study() if study_card else bi() if name=="bi" else ds_ml()}</main>
      <footer><span>{subject} &nbsp; / &nbsp; {period}</span><span>{source}</span></footer>
    </body></html>"""


if __name__ == '__main__':
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--disable-gpu'])
        for name in ('study','ds_ml','bi'):
            if os.environ.get('ONLY_CARD') not in (None,name): continue
            for suffix,w,h in [('social',1200,630),('pinterest',1000,1500)]:
                page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
                page.set_content(card(name,suffix=='pinterest'))
                page.evaluate('document.fonts.ready')
                assert page.evaluate('document.body.scrollWidth <= innerWidth && document.body.scrollHeight <= innerHeight')
                assert page.evaluate("""() => [...document.querySelectorAll('main > *')].every(e=>
                  e.getBoundingClientRect().bottom<=document.querySelector('footer').getBoundingClientRect().top)""")
                dest = output/('luxembourg_population'+('' if name=='bi' else '_'+name)+'_'+suffix+'.png')
                page.screenshot(path=str(dest))
                print(dest.name,w,h)
                page.close()
        browser.close()
