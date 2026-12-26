"""Audit Further Reading resources, links and layout. Run with Python Playwright."""
from pathlib import Path
import json,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
catalog=json.loads((root/'infographics.json').read_text())
gaps=[g['further']['gap'] for ch in catalog['chapters'] for g in [ch]+ch.get('groups',[]) if g.get('further')]
topics={t['id']:t for g in gaps for t in g['topics']}
groups=[label for g in gaps for label in g['group_order'] if any(t['group']==label for t in g['topics'])]
for t in topics.values():
    assert not {'tools','related_lessons','related_topics'} & t.keys(),t['id']
    assert all(k in catalog['tool_catalogue'] for k in t.get('directory_tool_ids',[]))
    if t.get('practice_link'):assert t['practice_link']['phrase'] in t['practice_prompt']
    if t.get('context_link'):assert t['context_link']['target'] in topics
    if t['kind']=='tool_overview':assert catalog['tool_catalogue'][t['product']['tool_id']]['overview_id']==t['id']
assert json.loads((root/'atlas-offline.js').read_text().split('window.atlasOffline = ',1)[1].strip()[:-1])==catalog
sql='sql-further--sql-transactions-and-rollback'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width in [1380,390]:
        pg=browser.new_page(viewport={'width':width,'height':920})
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.route('https://**',lambda route:route.abort())
        pg.goto((root/'index.html').as_uri()+'#'+sql,wait_until='domcontentloaded')
        pg.wait_for_selector('#'+sql+' details[open][data-tech="External resources"]')
        assert pg.locator('.nextstudy article .studyLinks, .nextstudy article [data-tech="Tools"], .nextstudy article .nextTool').count()==0
        assert pg.locator('#content .resources h4').get_by_text('Tool references').count()==0
        assert pg.locator('#content > section:not([data-subject="other-tools"]) a[href="'+catalog['tool_catalogue']['mariadb']['reference_url']+'"]').count()==0
        assert pg.locator('[data-subject="other-tools"] .directory tbody tr').count()==len(catalog['tool_catalogue'])
        assert pg.locator('[data-subject="sql_basics"] details[data-tech="Tools"]').count()==1
        assert pg.locator('.nextstudy h2.studyGroup').all_text_contents()==groups
        assert pg.locator('.nextstudy .studyGroup span').count()==0
        result=pg.evaluate("""()=>{
          const cards=[...document.querySelectorAll('.nextstudy article')];
          for(const node of document.querySelectorAll('details.more,.nextstudy article details'))node.open=true;
          return cards.map(e=>({id:e.id,overflow:e.scrollWidth-e.clientWidth,
             links:[...e.querySelectorAll('.contextLink a')].map(a=>a.hash.slice(1)),
             readings:[...e.querySelectorAll('.resources a')].map(a=>a.getAttribute('href')),
             valid:[...e.querySelectorAll('.contextLink a')].every(a=>document.getElementById(a.hash.slice(1))||document.querySelector('[data-subject="'+a.hash.slice(1)+'"]'))}))
        }""")
        assert len(result)==len(topics) and set(t['id'] for t in result)==set(topics)
        for r in result:
            t=topics[r['id']]
            assert r['valid'] and r['links']==[t[k]['target']for k in ['context_link','practice_link']if k in t],r['id']
            assert r['overflow']<=2,(r['id'],r['overflow'])
            for item in t.get('readings',[]):
                assert item['url'] in r['readings'],(r['id'],item['url'])
        sizes=pg.locator('.nextstudy h2.studyGroup').evaluate_all("els=>els.map(e=>getComputedStyle(e).fontSize)")
        assert set(sizes)==({'25px'} if width>700 else {'21px'}),set(sizes)
        pg.evaluate("location.hash='business-intelligence-further--superset'")
        pg.locator('#business-intelligence-further--superset .contextLink a').click(timeout=10000)
        pg.wait_for_function("location.hash==='#kpis_performance_measurement'")
        pg.go_back(wait_until='domcontentloaded')
        pg.wait_for_function("location.hash==='#business-intelligence-further--superset'")
        pg.reload(wait_until='domcontentloaded')
        pg.wait_for_selector('#business-intelligence-further--superset details[data-tech="External resources"][open]')
        assert not errors,errors
        print(width,len(result),'articles',len(groups),'groups',sum(len(r['links'])for r in result),'contextual links. OK')
        pg.close()
    browser.close()
