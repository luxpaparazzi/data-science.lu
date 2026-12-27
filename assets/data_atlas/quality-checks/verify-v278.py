"""Check offline reader layout, files, hotspots and interaction in Chromium."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
    for width in (390,1380):
        p=browser.new_page(offline=True,viewport=dict(width=width,height=920))
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto((root/'index.html').as_uri()+'#data_disciplines',wait_until='domcontentloaded',timeout=90000)
        p.wait_for_timeout(650)
        stats=p.evaluate("""()=> {
          const all=s=>[...document.querySelectorAll(s)],stacks=all('.stackTable'),ha=document.querySelector('.sensorTasks');
          const resources=all('.topicFiles a[download]');
          const previews=[...all('atlas-explorer').flatMap(x=>[...x.shadowRoot.querySelectorAll('.methodOverview')]),...all('.methodOverview')];
          const links=all('.spots a');
          return [all('section[data-subject]').length,all('summary,.quickAccess a,.quickAccess button').filter(n=>/^(diagram links|links$)/i.test(n.textContent.trim())).length,
          links.length,links.filter(a=>!a.title&&!a.ariaLabel).length,
          all('.snippet').length,all('.codehead a[download], figcaption a[download]').length,
          resources.length,new Set(resources.map(a=>a.closest('[data-subject]').dataset.subject+a.href)).size,
          stacks.length,stacks.every(s=>s.offsetWidth>0&&s.querySelector('.stackWrap').scrollWidth<=s.clientWidth+1&&[...s.querySelectorAll('tr:not(.group)')].every(r=>!r.querySelector('td')||[...r.querySelectorAll('td')].filter(c=>c.offsetWidth>0).length===4)),
          ha.scrollWidth<=ha.clientWidth+1,previews.length,previews.every(s=>s.scrollWidth<=s.clientWidth+1&&s.offsetWidth>0),
          all('.snippet').every(s=>getComputedStyle(s).backgroundColor==='rgb(39, 40, 34)' && s.querySelector('.copySnippet'))]
        }""")
        print(width,stats,flush=True)
        assert stats==[220,0,885 if width==390 else 883,0,409,0,242,242,7,True,True,5,True,True],stats
        a=p.locator('[data-subject=data_disciplines] .spots a').first
        href=a.get_attribute('href')
        a.focus(timeout=6000)
        p.keyboard.press('Enter')
        p.wait_for_function('h=>location.hash===h',arg=href,timeout=5000)
        p.go_back(wait_until='domcontentloaded')
        p.wait_for_function("location.hash==='#data_disciplines'",timeout=6000)
        assert not errors,errors
        p.close()
    browser.close()
