"""Check supplied mappings and optional offline Chromium output. Never follow outbound URLs."""
import json,sys,os,zipfile
from pathlib import Path
from urllib.parse import urlsplit
root=Path(__file__).resolve().parents[1]
j=json.loads((root/'atlas-content.json').read_text())
links=j['reference_languages']
raw=json.dumps({k:v for k,v in j.items() if k!='reference_languages'},ensure_ascii=False)
for source,targets in links.items():
    assert source in raw or source in raw.replace('&amp;','&'),source
    assert list(targets)==[lang for lang in ['de','lb','fr'] if lang in targets]
    for dest in targets.values():
        u=urlsplit(dest)
        assert u.scheme=='https' and u.hostname and not u.username and dest!=source and not any(c.isspace() for c in dest),dest
for f,value in j['source_previews'].items():assert (root/f).read_bytes()==value.encode(),f
assert not (root/'metadata').exists() and not (root/'quality-checks/directory-examples').exists()
with zipfile.ZipFile(root/'sample_data/home-office.zip') as archive:
    assert archive.testzip() is None
    assert sum(k.endswith('.py') for k in archive.namelist())>=47
    for sql in (root/'sample_data/home-office').glob('*.sql'):
        assert sql.read_bytes()==archive.read('home-office/'+sql.name)
print(len(links),'mapped references,',sum(map(len,links.values())),'language destinations')
if '--browser' in sys.argv:
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None)
        for width in [1280,390]:
            page=browser.new_page(viewport={'width':width,'height':845})
            page.goto((root/'index.html').as_uri()+'#statistics_overview',wait_until='domcontentloaded')
            page.wait_for_selector('.referenceLanguages',state='attached',timeout=60000)
            pairs=page.eval_on_selector_all('.referenceLanguages','as=>as.map(a=>[a.previousElementSibling.getAttribute("href"),Array.from(a.children,b=>[b.hreflang,b.getAttribute("href")])])')
            assert all(list(links[u].items())==[tuple(x) for x in targets] for u,targets in pairs)
            assert len({u for u,_ in pairs})>=752
            assert page.locator('.referenceLanguages a[hreflang="lb"]').count()>=4
            heise=page.eval_on_selector_all('a[href*="www.heise.de/"]','as=>as.map(a=>a.parentElement.textContent)')
            assert len(heise)>=14 and all('[DE]' in s for s in heise) and sum('(Heise+)' in s for s in heise)>=6
            print(width,len(pairs),'pairs of primary link and language group,',len(heise),'Heise links')
            assert page.evaluate("""() => {
                for (const host of document.querySelectorAll('atlas-explorer')){
                    const links=host.shadowRoot?.querySelector('.wearLinks');
                    if(!links)continue;
                    const control=links.closest('article').querySelector('select');
                    for(let i=0;i<control.options.length;i++){
                        control.selectedIndex=i;
                        control.dispatchEvent(new Event('change'));
                        if(links.querySelector('a[href="https://developers.google.com/health/scopes"]'))
                            return !!links.querySelector('a[href="https://developers.google.com/health/scopes?hl=fr"]');
                    }
                }
                return false;
            }"""),'Missing Google Health selector links'
            print('Google Health selector links verified')
            page.close()
        browser.close()
