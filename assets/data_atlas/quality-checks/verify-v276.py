"""Cloud-only chapter update. Use --browser for local Chromium tests.
Run verify-v274.py --browser separately for full selector and chart coverage.
"""
import csv
import json
import math
import os
from pathlib import Path
import statistics
import sys
import tempfile
from collections import defaultdict

root=Path(__file__).resolve().parents[1]
os.chdir(root)
def records(x):
    if isinstance(x,dict):
        if x.get("id")=="wearables_fitness_data" and "editorial" in x:
            yield x
        for value in x.values():
            yield from records(value)
    elif isinstance(x,list):
        for value in x:
            yield from records(value)

w,=records(json.loads(Path("infographics.json").read_text()))
sections=w["implementation_sections"]
assert sections[0]["title"]=="Overview of which data you can access"
assert sections[0]["body"].count('<th scope="row">') == 8
assert sections[-1]["title"]=="Cloud API code by platform"
assert all(e.get("task_label") for e in w["examples"])
text=json.dumps(w)
for term in ("Apple HealthKit","Health Connect","on-device queries","Try it offline"," / ms","/ ms","Mobile queries and personal exports","Verify a Wahoo workout update"):
    assert term not in text,term
assert all(e["language"]=="Python" for e in w["examples"])
widgets={s["explorer"]["kind"]:s["explorer"] for s in sections if s.get("explorer")}
assert len(widgets)==6
folder=Path("sample_data/wearables")
assert [json.loads((folder/f).read_text()) for f in ("before.json","after.json")]==widgets["wearable_garmin"]["snapshots"]
runs=defaultdict(list)
for name in ("native","idb"):
    for line in (folder/f"benchmarks/{name}.jsonl").read_text().splitlines():
        item=json.loads(line)
        assert item["seconds"]==1114844
        runs[item["mode"]].append(item)
for row in widgets["wearable_storage"]["rows"]:
    rep=runs[row["mode"]]
    assert len(rep)==3
    for field in row.keys()-{"mode"}:
        assert math.isclose(row[field],statistics.median(r[field] for r in rep),abs_tol=.000051),field
with (folder/"recording.csv").open() as f:
    readings=list(csv.DictReader(f))
assert len(readings)==3300
assert math.isclose(sum(float(r['speed_m_s']) for r in readings),10000)
assert [float(r['elapsed_s']) for r in readings]==list(range(3300))
assert [int(r['heart_rate_bpm']) for r in readings]==widgets['wearable_threshold']['hr']
print("Verified matrix, cloud scope, interactive fixtures, chapter labels and 21 raw storage trials.")
if "--browser" in sys.argv:
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or None)
        for width,height in [(1390,920),(780,1024),(390,844)]:
            p=browser.new_page(viewport={"width":width,"height":height},has_touch=True)
            errors=[]
            p.on("pageerror",lambda e: errors.append(str(e)))
            p.route('https://**',lambda route:route.abort())
            p.goto((root/"index.html").as_uri()+"#wearables_fitness_data",wait_until="domcontentloaded")
            w=p.locator('section[data-subject="wearables_fitness_data"]')
            x=w.locator('atlas-explorer[data-kind="wearable_garmin"]')
            x.locator('button').first.wait_for()
            for item in w.locator('.wearMatrix').all():
                assert item.evaluate("e=>e.getBoundingClientRect().right<=innerWidth+2")
            assert w.evaluate("e=>e.scrollWidth<=e.clientWidth+2")
            assert 'DuckDB and Pandas' not in w.inner_text()
            sync=x.get_by_role('button',name='Sync this page')
            msg=x.get_by_role('status')
            sync.tap()
            assert '2 added' in msg.inner_text()
            x.locator('select').nth(0).select_option(index=1)
            sync.tap()
            assert '1 added · 1 changed · 1 unchanged · 3 stored' in msg.inner_text()
            sync.press('Enter')
            assert '3 unchanged' in msg.inner_text()
            x.locator('select').nth(1).select_option('1')
            x.locator('select').nth(2).select_option('1')
            assert [r["activityId"] for r in json.loads(x.locator("pre").inner_text())]==[7102]
            x.locator('select').nth(1).select_option('3')
            assert '0 returned · 3 stored' in msg.inner_text()
            x.get_by_role('button',name="Reset").tap()
            assert '2 returned · 0 stored' in msg.inner_text()
            assert x.locator('article').evaluate('e=>e.scrollWidth<=e.clientWidth+2')
            w.locator('a[href="#wearable-cloud-code"]').first.click()
            assert p.evaluate("document.activeElement.id")=="wearable-cloud-code"
            assert not errors,errors
            print(width,"Garmin paging, update, replay, reset, keyboard, touch and link checked.")
            p.close()
        browser.close()
