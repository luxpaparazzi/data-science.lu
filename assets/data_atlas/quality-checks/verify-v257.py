"""Regression checks for the reviewed v257 evidence, static introductions and live DOM.
The receipt detects changes since manual verification. A fresh passage requires a
fresh source review. It cannot be approved by automatically rewriting the receipt.
"""
import csv
import hashlib
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

if not __debug__:
    raise RuntimeError('Run without -O')
root = Path(__file__).resolve().parents[1]
data = json.loads((root / 'infographics.json').read_text(encoding='utf-8'))
assert data == json.loads((root / 'atlas-offline.js').read_text(encoding='utf-8').split('window.atlasOffline = ', 1)[1].strip()[:-1])

def pages(item):
    if isinstance(item, list):
        for value in item:
            yield from pages(value)
    elif isinstance(item, dict):
        if 'editorial' in item and 'seo' in item:
            yield item
        else:
            for value in item.values():
                yield from pages(value)

with (root / 'release-history/v257-quote-checks.csv').open(encoding='utf-8-sig') as file:
    checked = list(csv.reader(file))[1:]
rows = list(pages(data))
passages, guides, study, retained, static, checks, links = [], [], [], [], [], [], []
panels = 0
for row in rows:
    key = row['id']
    intro = (root / 'metadata/introductions' / (key + '.html')).read_text(encoding='utf-8')
    static.append('<section data-subject="' + key + '">' + intro + '</section>')
    notes = row.get('notes', [])
    urls = []
    claims = [n for n in notes if n['placement'] == 'claims']
    assert bool(row.get('claims_heading')) == bool(claims) == bool(row.get('claims_context')), key
    panels += bool(claims)
    for n in notes:
        assert n['text'].strip() and len(n['sources']) == n['inline_count'] == int(n['quote']), key
        if n['quote']:
            s = n['sources'][0]
            assert s['label'] == s['author'] + ' — ' + s['title'] + ' · ' + s['locator']
            digest = hashlib.sha256(json.dumps([n['text'], s], ensure_ascii=False, sort_keys=True).encode()).hexdigest()
            checks.append([key, s['author'], s['title'], s['locator'], s['url'], digest])
            passages.append([key, '“'+n['text']+'”', '['+s['label']+']', s['url'], bool(n in claims)])
            urls.append(s['url'])
        else:
            assert n['placement'] == 'inline' and n['role'] == 'explanation', key
            guides.append([key,n['text']])
            for item in n.get('resource_links', []):
                links.append([key,item['text'],item['url']])
    for i in row.get('intro_paragraphs', []):
        ex = row['explanation']
        retained.append([key, ([ex['summary']] + ex['paragraphs'])[i + 1]])
    for t in row.get('study_topics', []):
        study.extend([[key,r['name'],r['url']] for r in t['readings']])
    graph = row['seo']['json_ld']['@graph']
    assert [u for g in graph for u in g.get('citation', [])] == urls, key
    assert all(g.get('citation', True) for g in graph)
    head = (root / 'metadata/heads' / (key + '.html')).read_text(encoding='utf-8')
    assert all(u in head for u in urls) and ('"citation"' in head) == bool(urls), key

assert checks == [r[1:] for r in checked], 'Passage, order or credit changed since the manual source review.'
assert [len(rows),panels,len(passages),len(guides),len(links),len(retained),len(study)] == [210,10,17,63,2,21,4]
assert sum(p[-1] for p in passages) == 16

def validate(pg,mode,width):
    pg.locator('.claims').evaluate_all('els=>els.forEach(el=>el.open=true)')
    result = pg.evaluate("""() => {
        const get = selector => [...document.querySelectorAll('#content '+selector)];
        const key = e => e.closest('[data-subject]').dataset.subject;
        const pairs = get('.quotation').map(e=>{
            const q=e.querySelector('.verbatim'), s=e.querySelector('.sourceNote'), a=s.querySelector('a');
            if (e.querySelectorAll('a').length!==1 || ![q,s.querySelector('em'),a].every(n=>getComputedStyle(n).fontStyle==='italic'))
                throw Error('Bad attribution on '+key(e));
            return [key(e),q.textContent,s.textContent,a.getAttribute('href'),!!e.closest('.claims')];
        });
        const items = selector => get(selector).map(e=>[key(e), e.textContent, e.getAttribute('href')]);
        return {pairs, study:items('.studyReadings a'), links:items('.resourceLink'),
            quotes:get('.sourceNote').length, claims:get('.claims').length,
            overflow:get('.claims,.quotation,.studyReadings').filter(e=>e.clientWidth && e.scrollWidth>e.clientWidth+2).map(key)};
    }""")
    assert result['pairs'] == passages and result['quotes'] == len(passages), (mode,width,'credits')
    assert result['claims'] == panels and result['study'] == study and result['links'] == links, (mode,width,'references')
    assert not result['overflow'], (mode,width,result['overflow'])
    # The reader turns a sentence prefix into a bold run-in heading without its full stop.
    bad = pg.evaluate("""values => values.filter(([key, text])=>{
        const el=document.querySelector('#content>section[data-subject="'+key+'"]');
        const normal=s=>s.replace(/\\s+/g,' ').trim();
        if(!el) return true;
        if(normal(el.textContent).includes(normal(text))) return false;
        return !Array.from(el.querySelectorAll('.technicalColumns p > strong:first-child')).some(h =>
            text.startsWith(h.textContent+'. ') && normal(h.parentElement.textContent).includes(normal(text.replace(h.textContent+'. ',h.textContent+' ')))
        );
    })""",guides+retained)
    assert not bad,(mode,width,bad[:2])
    print(mode, width, '17 italic quotation and credit pairs, 63 explanations, 21 retained paragraphs, 6 independent resource links')

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
    for width in [1380,390]:
        pg = browser.new_page(viewport={'width':width,'height':920})
        errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.route('https://**', lambda r: r.abort())
        pg.goto((root/'index.html').as_uri()+'#bi_overview', wait_until='domcontentloaded')
        pg.wait_for_selector('#content .claims', state='attached',timeout=20000)
        validate(pg,'reader',width)
        pg.close()
        pg = browser.new_page(viewport={'width':width,'height':920})
        pg.set_content('<meta charset="utf-8"><main id="content">'+''.join(static)+'</main>')
        pg.add_style_tag(content=(root/'atlas-reader.css').read_text(encoding='utf-8'))
        pg.add_style_tag(content='body,#content,#content>section{width:100%!important;height:auto!important;display:block!important;box-sizing:border-box;position:static!important;padding:4px!important;margin:0!important}')
        validate(pg,'static',width)
        pg.close()
        assert not errors,errors
    browser.close()
