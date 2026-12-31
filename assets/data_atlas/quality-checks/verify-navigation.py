"""Audit the entire catalogue and the generated sidebar. Use --browser for Chromium."""
import argparse, json, os, re, unicodedata
from collections import Counter
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def normal(value):
    return re.sub(r'[\W_]+','',unicodedata.normalize("NFKC",value).casefold().replace('&','and'))
def topics(value):
    if isinstance(value,list):
        for part in value:yield from topics(part)
    if isinstance(value,dict):
        if 'share_lesson' in value:yield value
        else:
            for part in value.values():yield from topics(part)
def distinct(values):
    values=list(values)
    assert all(values) and len(values)==len(set(values)),[k for k,n in Counter(values).items() if n>1 or not k]
j=json.loads((ROOT/'atlas-content.json').read_bytes())
pages=list(topics([j['root_pages'],j['chapters']]))
order=j['reading_order']
ids=set(order)
distinct(order)
assert Counter(p['id'] for p in pages)==Counter(order)
distinct(p['seo']['canonical_url'] for p in pages)
for menu in ['site_atlas_menu','site_tools_menu']:
    distinct(normal(k['label']) for k in j[menu])
    distinct(k.get('target') or k['targets'][0] for k in j[menu])
    for k in j[menu]:
        entries=k['targets'] if 'targets' in k else [k['target']]
        distinct(entries)
        assert set(entries)<=ids
for key in ['page_aliases','further_aliases']:
    assert set(j[key].values())<=ids and not ids.intersection(j[key])
for key in ['demo_pages','study_pages']:
    distinct(normal(x.get('menu_title') or x['name']) for x in j[key])
    distinct(x['public_path'] for x in j[key])
    assert all((ROOT/x['source_path']).is_file() for x in j[key])
sections={}
for p in pages:
    for entity in p['seo']['json_ld']['@graph']:
        if entity.get('@type')=='BreadcrumbList':
            parts=entity['itemListElement']
            distinct(normal(t['name']) for t in parts)
            distinct(t['item'] for t in parts if t.get('item'))
    for t in p.get('implementation_sections',[])+p.get('duckdb_sections',[]):
        if not t.get('menu_title'):continue
        anchor=t['anchor']
        assert anchor and anchor not in sections and anchor not in ids
        sections[anchor]=[p['id'],t['menu_title']]
categories={};shared=set()
for c in j['chapters']:
    categories.setdefault(c['navigation_group'],c.get('navigation_group_overview',c['landing']))
    if c.get('include_landing_in_list'):shared.add(c['landing'])
    for group in c.get('lesson_groups',[]):
        assert set(group['lessons'])<=ids
        distinct(group['lessons'])
        if group.get('heading_target'):assert group['heading_target'] in group['lessons']
shared.update(categories.values())
distinct(child['id'] for cluster in j['tools_navigation'] for child in cluster['children'])
for group in j['tools_navigation']:
    shared.add(group['landing'])
    children=group['children']
    assert children[0]['id']==group['landing']
    distinct([normal(group['label'])]+[normal(k['label']) for k in children])
    positions=[order.index(k['id']) for k in children]
    assert positions==sorted(positions)
assert j['project_order']==order[2:2+len(j['project_order'])]
print(len(pages),'pages,',len(sections),'named sections,',len(j['chapters']),'chapters verified')
def browser_check():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        page=browser.new_page(viewport={'width':1380,'height':920})
        errors=[]
        page.on('pageerror',lambda e: (print(e.stack,flush=True),errors.append(str(e))))
        page.goto((ROOT/'index.html').as_uri()+'#smart_home_iot',wait_until='domcontentloaded')
        page.wait_for_selector('#tree a[href="#home_assistant"]',state='attached',timeout=90000)
        rows=page.evaluate("""()=>[...document.querySelectorAll('#tree a')].map(a=>{
          let k=a.parentElement,ar=[],parents=[];
          while(k&&k.id!=='tree'){
            if(k.tagName==='DETAILS'&&!k.firstElementChild.contains(a)){
              ar.unshift(k.firstElementChild.textContent.trim());
              parents.unshift(k.firstElementChild.querySelector('a')?.hash.slice(1)||'')
            }
            k=k.parentElement
          }
          const id=a.hash.slice(1),target=document.getElementById(id)
          return [id,a.textContent.trim(),ar,parents,target?.closest('[data-subject]')?.dataset.subject||null,!!target]
        })""")
        if os.getenv('ATLAS_NAV_SNAPSHOT'):
            Path(os.environ['ATLAS_NAV_SNAPSHOT']).write_text(json.dumps(rows,ensure_ascii=False))
        distinct((tuple(path),normal(label)) for _,label,path,*_ in rows)
        for key,label,path,parents,owner,found in rows:
            assert normal(label) and normal(label) not in map(normal,path),(key,label,path)
            assert key in ids or found,(key,label)
            if key in sections:
                topic,title=sections[key]
                assert owner==parents[-1]==topic and label==title,(key,parents,owner)
        assert [*dict.fromkeys(k for k,*_ in rows if k in ids)]==order
        assert Counter(k for k,*_ in rows)==Counter({k:2 if k in shared else 1 for k,*_ in rows})
        assert set(sections)<={r[0] for r in rows}
        assert page.evaluate("""()=>[...document.querySelectorAll('#atlasMenu nav a')].map(e=>[e.textContent,e.hash.slice(1)])""")==[[entry['label'],entry['targets'][0]] for entry in j['site_atlas_menu']]
        for width,height,key,label in [(1380,920,'smart_home_iot','Introduction'),(768,1024,'project_luxembourg_population','Luxembourg Population'),(390,844,'data_disciplines','Overview'),(844,390,'flow_maps','Flow maps & Flowmap City')]:
            page.set_viewport_size(dict(width=width,height=height))
            page.evaluate("k=>location.hash=k",key)
            page.wait_for_function("""k=>document.querySelector('#tree a[aria-current]')?.hash==='#'+k""",arg=key)
            assert page.locator('#tree [aria-current]').all_text_contents()==[label],key
            print('Current link',width,key,label)
        for query,wanted in [('Smart Home & IoT','smart_home_iot'),('Data Fundamentals','data_fundamentals'),('SQL','sql-overview'),('Responsive design','responsive-design'),('Device compatibility','smart_home_iot-part-5'),('Hugging Face','hf_ecosystem'),('History and pagination','web_api_data_import-part-3')]:
            hits=page.evaluate("""q=>{const s=document.querySelector('#search');s.value=q;s.dispatchEvent(new Event('input',{bubbles:true}));return [...document.querySelectorAll('#tree a')].map(a=>a.hash.slice(1))}""",query)
            distinct(hits)
            assert wanted in hits,(query,hits)
        page.evaluate("""()=>{const s=document.querySelector('#search');s.value='';s.dispatchEvent(new Event('input',{bubbles:true}))}""")
        for key in ['responsive-design','smart_home_iot-part-5','wearables_fitness_data-part-2','web_api_data_import-part-3','home_assistant-part-2','duckdb-wasm']:
            page.locator('#tree a[href="#'+key+'"]').evaluate('a=>a.click()')
            page.wait_for_function("""([id,owner])=>location.hash==='#'+id && document.querySelector('#tree [aria-current]')?.hash==='#'+owner""",arg=[key,sections[key][0]])
        assert not errors,errors[:4]
        browser.close()
        print('PASS sidebar order, labels, link ownership, current page, search and section navigation')
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--browser',action='store_true')
    if parser.parse_args().browser:browser_check()
