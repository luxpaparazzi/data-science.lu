"""Optional Chromium checks for the extracted Atlas. Requires Python Playwright."""

import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
DEMO = ROOT / "Demo-Luxembourg-Population"


def require(condition, detail):
    if not condition:
        raise RuntimeError(detail)


def count_examples(tree):
    if isinstance(tree, dict):
        return sum(count_examples(value) for value in tree.values())
    if isinstance(tree, list):
        if tree and isinstance(tree[0], dict) and "code" in tree[0] and "language" in tree[0]:
            return len(tree)
        return sum(count_examples(item) for item in tree)
    return 0


def check_dates(page, catalog):
    def records(tree):
        if isinstance(tree, list):
            for item in tree:
                yield from records(item)
        elif isinstance(tree, dict):
            if 'editorial' in tree:
                yield tree['id'], tree['editorial']
            else:
                for item in tree.values():
                    yield from records(item)

    from xml.etree import ElementTree
    lastmods = {node.findtext('{*}loc'): node.findtext('{*}lastmod')
                for node in ElementTree.parse(ROOT / 'metadata/sitemap-atlas.xml').getroot()}
    expected = {}
    for key, item in records([catalog["root_pages"], catalog["chapters"]]):
        day = item.get('sitemap_lastmod_on', item['last_major_update_on'])
        if day:
            expected[key] = [day, 'Last updated: ' + '.'.join(reversed(day.split('-')))]
    require(len(expected) == sum(bool(x) for x in lastmods.values()), 'Sitemap date count')
    dates = page.locator('#content .atlas-date time').evaluate_all(
        'nodes => nodes.map(n => [n.closest("[data-subject]").dataset.subject, [n.dateTime,n.parentElement.textContent]])')
    require(len(dates) == len(expected) and dict(dates) == expected, 'Reader date mismatch')
    print(f"Checked {len(dates)} reader dates and {len(lastmods)-len(dates)} omissions")
    require(page.locator('.flowToggle,.flowWindow').count()==0, 'Legacy workflow menu')
    require(not page.locator('.contextWorkflow,.projectLinks,.methodList,.connections,.nextStep').count(), 'Detached navigation')
    require(not page.locator("button").evaluate_all("bs=>bs.filter(b=>(b.getAttribute('aria-label')||b.textContent).trim()==='Explanation').length"), 'Explanation shortcut')
    def topics(tree):
        if isinstance(tree,list):
            for item in tree:
                yield from topics(item)
        elif isinstance(tree,dict):
            if 'editorial' in tree:
                yield tree['id'],tree
            else:
                for item in tree.values():
                    yield from topics(item)
    expected = []
    for key, row in topics([catalog["root_pages"], catalog["chapters"]]):
        for a in row.get('diagram_choices',[]):
            expected.append([key,a.get('anchor',a['target']),a['question']])
    actual = page.locator('.diagramChoices a').evaluate_all(
        'links=>links.map(a=>[a.closest("[data-subject]").dataset.subject,a.hash.slice(1),a.lastChild.textContent])')
    require(not actual and not expected, 'Unexpected diagram cards')
    demo_paths = {d["id"]: d["source_path"] for d in catalog["demo_pages"]}
    links, demos = [], []
    for key, row in topics([catalog["root_pages"], catalog["chapters"]]):
        for body in (row, row.get("worked_example",{})):
            for a in body.get("inline_links",[]):
                links.append([key,a["text"],"#"+a.get("anchor",a["target"])])
        for prompt in row.get("demo_context",[]):
            for a in prompt["links"]:
                demos.append([key,a["text"],demo_paths[a["page_id"]]+a["settings"]])
    def rendered(selector):
        return page.locator(selector).evaluate_all(
            'links=>links.map(a=>[a.closest("[data-subject]").dataset.subject,a.textContent,a.getAttribute("href")])')
    require(links and sorted(rendered(".topic-explanation p>a:not([data-demo]),.lessonLead p>a,.introCopy>a"))==sorted(links), "Contextual topic links")
    require(demos and sorted(rendered(".demoContext a"))==sorted(demos), "Contextual demo links")
    require(len(demos)==page.locator('.topic-explanation .demoContext a,.caseFold .demoContext a,.intro>.demoContext a,section[data-subject]>.demoContext a').count(),'Detached demos')
    subjects=sum(len(v.get("gap",{}).get("topics",[]))+len(v.get("study_topics",[])) for _,v in topics([catalog["root_pages"], catalog["chapters"]]))
    subjects += sum(s['body'].count('class="devopsReference"') for _,t in topics([catalog['root_pages'],catalog['chapters']]) for s in t.get('implementation_sections',[]))
    cards=page.locator('.nextstudy article')
    require(cards.count()==subjects and cards.evaluate_all('''rows=>rows.every(r=>r.querySelectorAll('details').length===1 && r.querySelector('summary')?.innerText.trim()==='External resources' && !r.querySelector('details').open && r.querySelector('details a[href^="http"]'))'''), 'Further Reading resources')
    require(page.locator('.recap tbody tr a').count()==sum(len(c.get("formula_summary",{}).get("rows",[])) for c in catalog['chapters']) and not page.locator('.recap[open]').count(), 'Formula recap links and defaults')
    print(f"Checked {len(links)} inline links, {len(expected)} diagram choices and {len(demos)} demo links")


def check_examples(page, expected):
    page.goto((ROOT / "index.html").as_uri() + "#apache_arrow_pyarrow_parquet")
    page.locator(".editSnippet").first.wait_for(state="attached")
    require(not page.locator("body > p[role=alert]").count(), "Reader initialisation failed")
    require(not page.evaluate(r"()=>/\blessons?\b/i.test(document.body.innerText)"), "Course terminology in reader")
    for lab in page.locator(".tsLab").all():
        lab.locator("xpath=ancestor::details[1]/summary").click()
        plot = lab.locator(".tsPlot")
        initial = plot.inner_html()
        lab.locator("input").first.fill("-0.5")
        require(initial and initial != plot.inner_html(), "Plot failed to update")
        lab.locator("button").evaluate("b=>b.click()")
        require(initial == plot.inner_html(), "Plot reset failed")
    require(page.locator(".tsLab svg").count() >= 2, "Missing time series plots")
    checked = page.evaluate((HERE / "check-editors.js").read_text(encoding="utf-8"))
    require(checked == expected, f"Rendered {checked} of {expected} examples")
    topic = page.locator('#content [data-subject="apache_arrow_pyarrow_parquet"]')
    groups = topic.locator(".exampleCode")
    boxes = topic.locator(".snippet")
    for pos, draft in enumerate(("Python edit", "Query edit")):
        groups.nth(pos).evaluate("group => {group.open = true}")
        box = boxes.nth(pos)
        topic.locator(".editSnippet").nth(pos).click()
        box.locator(":scope > textarea").fill(draft)
    topic.locator(".resetSnippet").nth(1).click()
    first = boxes.first.locator(":scope > textarea")
    require(first.input_value() == "Python edit", "Reset affected the other example")
    topic.locator(".resetSnippet").first.click()
    print(f"Checked {checked} examples and independent reset at {page.viewport_size['width']} px")


def check_notebook(page, folder):
    book = json.loads((folder / "analyse.ipynb").read_text(encoding="utf-8"))
    count = sum(cell["cell_type"] == "code" for cell in book["cells"])
    page.goto((folder / "analyse.html").as_uri())
    page.locator("#density-comparison").wait_for(state="attached")
    inputs = page.locator("main > section.input")
    require(inputs.count() == count, "Missing saved code cells")
    require(inputs.first.locator(":scope > pre > code").first.is_visible(), "First code hidden")
    panel = inputs.last.locator(":scope > pre ~ #notebook-dashboard > #density-comparison")
    require(panel.count() == 1, "Dashboard outside last output or before last input")
    require(page.locator("#density-comparison").count() == 1, "Duplicate dashboard")
    require(page.evaluate("window.scrollY") == 0, "Opening skipped the introduction")
    require(panel.locator("select").count() > 0, "Missing interactive controls")
    print(f"{folder.name} dashboard follows cell {count} at {page.viewport_size['width']} px")


def check_blog(page, catalog):
    ordered = list(catalog["root_pages"])
    for chapter in catalog["chapters"]:
        ordered.append(chapter["landing_page"])
        for group in chapter.get("groups", []):
            ordered.extend([group["landing_page"], *group["infographics"], group.get("further")])
        if not chapter.get("groups"):
            ordered.extend(chapter["infographics"])
        ordered.append(chapter.get("other_tools") or chapter.get("further"))
    ordered.extend({**t, "share":{"url":t["seo"]["canonical_url"]}} for t in catalog.get("study_pages",[]) if t.get("editorial"))
    expected = []
    for record in ordered:
        if not record or "editorial" not in record:
            continue
        e = record["editorial"]
        if e["blog_status"] in catalog["blog_policy"]["include_statuses"]:
            visible=e.get("sitemap_lastmod_on",e["last_major_update_on"])
            display="Last updated: "+".".join(reversed(visible.split("-"))) if visible else None
            expected.append([record["share"]["url"], e["last_major_update_on"] or e["created_on"],
                             visible, display, record["seo"]["title"].removesuffix(" | The Data Atlas").removesuffix(" | Data-Science.lu"), e["blog_excerpt"]])
    expected.sort(key=lambda card: card[1], reverse=True)
    expected = [item[:1]+item[2:] for item in expected]
    page.goto((ROOT / "blog.html").as_uri())
    page.locator("article").first.wait_for()
    rendered = page.locator("article").evaluate_all("""cards => cards.map(card => {
        const link = card.querySelector('a');
        const time = card.querySelector('time');
        return [link.href, time?.dateTime ?? null, time?.textContent ?? null,
                link.textContent, card.querySelector('p').textContent];
    })""")
    require(rendered == expected, "Blog eligibility, order, dates or content changed")
    require(page.evaluate("document.body.scrollWidth <= innerWidth"), "Blog overflow")
    print(f"Checked {len(rendered)} blog cards at {page.viewport_size['width']} px")


def check_overviews(page, catalog):
    links = page.locator('#content .atlasToolLink').evaluate_all(
        """ls => ls.map(a=>[a.hash.slice(1),a.textContent,!!(document.getElementById(a.hash.slice(1)) || document.querySelector('[data-subject="'+a.hash.slice(1)+'"]'))])"""
    )
    expected = {(tool.get("lesson_anchor",tool[field]) if field=="lesson_id" else tool[field],label) for tool in catalog['tool_catalogue'].values()
                for field,label in [('overview_id','Overview and resources'),('lesson_id','Full topic')] if field in tool}
    require(all(found for _,_,found in links), 'Missing internal tool destination')
    require({(target,label) for target,label,_ in links} == expected, 'Tool link labels or destinations')
    require(page.locator('.furtherCitations').count() == 0, 'Duplicate citation panel')
    cards = page.locator('.nextstudy article:has(.productAccess)')
    print('Overview count', cards.count())
    require(cards.count() == sum(t.get("kind")=="tool_overview" for c in catalog['chapters']
            for g in [c] + c.get('groups',[]) for t in (g.get('further') or {}).get('gap',{}).get('topics',[])), 'Product summaries')
    require(cards.locator('.nextTool').count()==0, 'Self recommendation')
    print(f'Checked {len(links)} internal links and {cards.count()} product summaries')


def main():
    catalog = json.loads((ROOT / "infographics.json").read_text(encoding="utf-8"))
    expected = count_examples(catalog)
    with sync_playwright() as runtime:
        browser = runtime.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
        for width in (1280, 360):
            errors = []
            page = browser.new_page(viewport={"width": width, "height": 850})
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.route("https://**", lambda route: route.abort())
            page.route("http://**", lambda route: route.abort())
            check_blog(page, catalog)
            check_examples(page, expected)
            check_dates(page, catalog)
            check_overviews(page, catalog)
            for folder in (DEMO, DEMO / "ds"):
                check_notebook(page, folder)
            require(not errors, str(errors))
            page.close()
        browser.close()


if __name__ == "__main__":
    main()
