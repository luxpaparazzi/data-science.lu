"""Read-only integrity and reader checks for catalogue presentation fields."""
from pathlib import Path
from collections import Counter
from html.parser import HTMLParser
import json, os, sys
from directories import validate

ROOT = Path(__file__).resolve().parents[1]
def walk(x):
    if isinstance(x,dict):
        yield x
        for v in x.values():
            yield from walk(v)
    elif isinstance(x,list):
        for v in x:
            yield from walk(v)

class Slots(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
    def handle_starttag(self,tag,attrs):
        if tag=='span' and 'data-atlas-box' in dict(attrs):
            self.ids.append(dict(attrs)['data-atlas-box'])

def text(row,key):
    assert isinstance(row.get(key),str) and row[key].strip(), (row.get('id'),key)
    return row[key]

def check(c):
    assert c['schema_version']==57
    validate(c)
    assert 'seo.display_title' in c['blog_policy']['card']['fields']
    records=[v for v in walk(c) if 'seo' in v]
    assert len(records)==len(c['reading_order'])+sum(len(c[m['collection']])+1 for m in c['directory_pages'].values())
    for r in records:
        text(r['seo'],'display_title')
        text(r['seo'],'title')
    topics = {t['id']:t for t in records if 'heading' in t}
    assert Counter(topics.keys())==Counter(c['reading_order'])
    for k in c['project_order']:
        text(topics[k],'legend_label')
    groups=Counter()
    indexed=Counter()
    labels=0
    for k,t in topics.items():
        text(t['heading'],'title')
        examples={e['id']:e for e in t.get('examples',[])}
        assert len(examples)==len(t.get('examples',[])), k
        sections=t.get('duckdb_sections') or t.get('implementation_sections',[])
        used=[]
        slots=[]
        for i,s in enumerate(sections):
            parser=Slots()
            parser.feed(s.get('body',''))
            parser.close()
            slots.extend((i,slot) for slot in parser.ids)
        bound=[]
        for b in t.get('example_boxes',[]):
            assert b['project_id'] is None or b['project_id'] in c['project_order'],k
            assert b['introduction'] and all(s.strip() for s in b['introduction']),k
            if 'section_index' in b:
                n=b['section_index']
                assert type(n) is int and 0<=n<len(sections), (k,n)
                indexed[k]+=1
                if t.get('integrated_article'):
                    bound.append((n,b['groups'][0]['example_ids'][0]))
            for g in b['groups']:
                groups[g['kind']]+=1
                text(g,'description')
                text(g,'label')
                if g['kind']=='implementation':
                    assert g['example_ids']
                    labels+=g['label']!=examples[g['example_ids'][0]]['language']
                    for eid in g['example_ids']:
                        text(examples[eid],'title')
                        used.append(eid)
                elif g['kind']=='worked_example':
                    assert t.get('worked_example'), k
                else:
                    assert g['kind']=='simulation' and (t.get('experiment') or t.get('ar_explorer') or t.get('acf_explorer')),k
        assert Counter(used)==Counter(examples.keys()),k
        assert slots==bound and len(slots)==len(set(slots)),(k,slots,bound)
        pin=t['pinterest']
        obj=t['seo']['json_ld']['@graph'][0]['primaryImageOfPage']
        for field,source in [('name','title'),('description','description'),('encodingFormat','image_type'),('url','image_url'),('contentUrl','image_url')]:
            assert text(obj,field)==text(pin,source),(k,field)
    print(len(records),'destinations,',len(topics),'topics,',sum(indexed.values()),'indexed boxes across',len(indexed),'topics,',labels,'labels distinct from their code language,',dict(groups))

def browser_check():
    # Deliberately use text impossible to obtain by stripping a brand or adding a prefix.
    from playwright.sync_api import sync_playwright
    import functools, http.server, threading
    class Handler(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a): pass
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        base='http://127.0.0.1:%s/'%server.server_port
        mutated=json.loads((ROOT/'atlas-content.json').read_bytes())
        rec={r['id']:r for r in walk(mutated) if 'seo' in r}
        title='Test & check | A < B'
        legend='Care & treatment <case>'
        rec['data_disciplines']['seo']['display_title']=title
        rec['project_healthcare']['legend_label']=legend
        for r in rec.values():
            if r.get('editorial',{}).get('blog_status') in mutated['blog_policy']['include_statuses']:
                r['seo']['display_title']=title
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        page=browser.new_page(viewport={'width':1280,'height':800})
        page.route('https://**',lambda route:route.abort())
        page.route('**/atlas-content.json',lambda route:route.fulfill(json=mutated))
        page.goto(base+'blog.html',wait_until='domcontentloaded')
        assert page.locator('article a').first.text_content()==title
        page.goto(base+'index.html#data_disciplines',wait_until='domcontentloaded')
        page.wait_for_selector('[data-subject="project_healthcare"] #code-calc-1',state="attached",timeout=45000)
        assert page.locator('[data-subject="data_disciplines"] .projectSamples').count()==0
        assert page.locator('[data-subject="project_healthcare"] #code-calc-1').count()==1
        row=page.locator('[data-subject="project_healthcare"] .projectSamples legend a').first
        assert row.text_content().strip()==legend
        page.locator('#search').fill('Data Disciplines')
        page.wait_for_function("""t=>[...document.querySelectorAll('#tree a[href="#data_disciplines"]')].some(a=>a.textContent===t)""",arg=title)
        for key,field in [('temporal_dependence','ar_explorer'),('autocorrelation_pacf','acf_explorer')]:
            c=rec[key][field]
            lab=page.locator('.tsLab[data-topic-id="'+key+'"]')
            assert lab.get_attribute('aria-label')==c['title']
            assert lab.locator('p').text_content()==c['introduction']
            old=lab.locator('output').text_content()
            assert old and len(c['controls'])==2
            for i,control in enumerate(c['controls']):
                inp=lab.locator('input').nth(i)
                assert float(inp.input_value())==c[control['field']]
                inp.evaluate("(e)=>{e.value=e.min;e.dispatchEvent(new Event('input',{bubbles:true}))}")
                assert lab.locator('output').text_content()!=old
                lab.locator('button').evaluate('e=>e.click()')
                assert lab.locator('output').text_content()==old
            print(key,'initial values, interactive recalculation and reset passed')
        browser.close()
        server.shutdown()
        print('Isolated browser fixtures passed for search, blog and linked project legend.')

if __name__=='__main__':
    source=(ROOT/'atlas-content.json').read_bytes()
    check(json.loads(source))
    if '--browser' in sys.argv:
        browser_check()
    assert source==(ROOT/'atlas-content.json').read_bytes()
