"""Check placement, conditional disclosures and retained code examples."""
from pathlib import Path
import json,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
d=json.loads((root/'infographics.json').read_text())
def rows(o):
 if isinstance(o,list):
  for x in o:yield from rows(x)
 elif isinstance(o,dict):
  if 'editorial' in o and 'seo' in o:yield o
  else:
   for x in o.values():yield from rows(x)
pages=list(rows(d))
assert len(pages)==210
spec={}
for x in pages:
 ns=x.get('notes',[])
 claims=[n for n in ns if n['placement']=='claims']
 assert bool(x.get('claims_heading'))==bool(claims)
 assert (root/'metadata'/'introductions'/(x['id']+'.html')).read_text().count('<summary>Claims / Citations</summary>')==int(bool(claims))
 for n in ns:
  assert n['text'] or n['sources']
  assert n['placement']=='claims' or (-1<=n['after']<len(x['explanation']['paragraphs']) and n['placement']=='inline')
  if n['text']:assert n['text'] not in str(x['explanation'])
 spec[x['id']]=[len(claims),len(ns)-len(claims),sum(len(n['sources']) for n in ns)]
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
 for width in [1380,390]:
  pg=br.new_page(viewport=dict(width=width,height=920))
  pg.route('https://**',lambda r:r.abort())
  errors=[]
  pg.on('pageerror',lambda e: errors.append(str(e)))
  pg.goto((root/'index.html').as_uri()+'#bi_overview',wait_until='domcontentloaded')
  pg.wait_for_selector('#content .claims',state='attached',timeout=12000)
  actual=pg.evaluate("""()=>Object.fromEntries([...document.querySelectorAll('#content>section')].map(e=>[e.dataset.subject,['.claims p','.inlineEvidence','.inlineEvidence .sourceNote a,.claims .sourceNote a'].map(q=>e.querySelectorAll(q).length)]))""")
  bad=[(k,v,actual.get(k)) for k,v in spec.items() if v!=actual.get(k)]
  assert not bad,bad[:12]
  assert pg.locator('#choices label').all_inner_texts() and [t.strip()for t in pg.locator('#choices label').all_inner_texts()]==d['display_preferences']
  assert pg.locator('.claims').count()==10
  assert pg.locator('.exampleCode[data-section="shell"],.exampleCode[data-section="html"],.exampleCode[data-section="http"]').count()==7
  assert pg.locator('#content').inner_text().count('Use a continuous date axis for irregular observations.')<=1
  assert pg.locator('[data-subject=time_series_visualization]').text_content().count('Use a continuous date axis for irregular observations.')==1
  assert pg.locator('.claims').evaluate_all("""els=>els.every(e=>{e.open=true;return e.scrollWidth<=e.clientWidth+1})""")
  assert not errors,errors
  print(width,len(actual),'pages',sum(v[2] for v in spec.values()),'links verified')
  pg.close()
 br.close()
