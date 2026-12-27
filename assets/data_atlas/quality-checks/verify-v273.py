"""Further Reading regression checks. Set CHROMIUM to the local executable."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]
j=json.loads((base/'infographics.json').read_text())
collections=[x['further']['gap'] for c in j['chapters'] for x in [c]+c.get('groups',[]) if x.get('further')]
topics={t['id']:t for g in collections for t in g['topics']}
assert len(topics)==170 and len(collections)==13
assert all(0<len(g['topics'])<=15 for g in collections)
for t in topics.values():
 assert len(t['body'])<=235 and any(a.get('reason') for a in t.get('books',[])+t.get('readings',[])), t['id']
 assert all(k in j['tool_catalogue'] for k in t.get('directory_tool_ids',[]))
 if t.get('practice_link'):assert t['practice_prompt'].count(t['practice_link']['phrase'])==1
 if t['kind']=='tool_overview':assert j['tool_catalogue'][t['product']['tool_id']]['overview_id']==t['id']
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 for width in [1380,390]:
  p=b.new_page(viewport=dict(width=width,height=920))
  p.set_default_timeout(12000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.route('https://**',lambda route:route.abort())
  p.add_init_script("""localStorage.setItem('dataAtlas.openExamples','["Tools","External resources"]')""")
  key='stat-further--markov'
  p.goto((base/'index.html').as_uri()+'#'+key,wait_until='domcontentloaded')
  p.wait_for_selector('#'+key+' h3')
  assert not p.locator('details[open][data-tech="External resources"]').count()
  assert p.locator('.nextstudy .studyIndex a').count()==170
  p.locator('#'+key+' details[data-tech] summary').focus()
  p.keyboard.press('Enter')
  p.wait_for_selector('#'+key+' .resourceBenefit')
  assert p.locator('details[open][data-tech="External resources"]').count()==1
  p.keyboard.press('Enter')
  p.locator('.nextstudy .studyIndex a[href="#stat-further--glm"]').click()
  p.wait_for_function("document.activeElement.id==='stat-further--glm'")
  assert not p.locator('details[open][data-tech="External resources"]').count()
  p.go_back(wait_until='domcontentloaded')
  p.wait_for_function("document.activeElement.id==='stat-further--markov'")
  for old,new in j['further_aliases'].items():
   p.evaluate('id=>location.hash=id',old)
   p.wait_for_function('id=>location.hash.slice(1)===id',arg=new)
  cards=p.evaluate("""()=>{
  for(const d of document.querySelectorAll('details.more'))d.open=true;
  const list=[...document.querySelectorAll('.nextstudy article')];
  let out=list.map(e=>{let b=e.querySelector(':scope>p'),ctx=b.querySelector('.contextLink');if(ctx)ctx.style.display='none';let lines=Math.round(b.offsetHeight/parseFloat(getComputedStyle(b).lineHeight));if(ctx)ctx.style.removeProperty('display');return {id:e.id,lines}});
  for(const d of document.querySelectorAll('.nextstudy article details'))d.open=true;
  return list.map((e,i)=>({...out[i],overflow:e.scrollWidth-e.clientWidth,notes:e.querySelectorAll('.resourceBenefit').length,links:[...e.querySelectorAll('.resources a')].map(a=>a.getAttribute('href'))}))
  }""")
  assert len(cards)==len(topics)
  print(width,'lines',min(x['lines'] for x in cards),max(x['lines'] for x in cards),'overflow',[(x['id'],x['overflow']) for x in cards if x['overflow']>2],flush=True)
  added=[x for x in cards if x['id'].split('--')[-1] in ['ethics', 'causal-diagrams', 'reproducibility', 'process-mining', 'expected-utility', 'queues', 'panel-data', 'dynamic-regression', 'survey-weights', 'measurement', 'signals', 'normalisation', 'glm', 'mixed-effects', 'markov', 'perception', 'complexity', 'algebra', 'software-tests']]
  assert len(added)==19 and all(2<=x['lines']<=4 for x in added),added
  for a in cards:
   assert a['notes'] and a['overflow']<=2,a['id']
   assert all(x['url'] in a['links'] for x in topics[a['id']].get('readings',[])),a['id']
  assert not errors,errors
  p.close()
 b.close()
print('PASS')
