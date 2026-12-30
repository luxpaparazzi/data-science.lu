"""Verify every visible introduction, disclosure and sample in catalogue order."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def topics(node):
    if isinstance(node, dict):
        if node.get("example_boxes"):
            yield node
        for child in node.values():
            yield from topics(child)
    elif isinstance(node, list):
        for child in node:
            yield from topics(child)


expected = []
for topic in topics(json.loads((ROOT / "atlas-content.json").read_text(encoding="utf-8"))):
    anchors = {e["id"]: e["example_anchor"] for e in topic.get("examples", [])}
    for box in topic["example_boxes"]:
        children = [["P", p, []] for p in box["introduction"]]
        for group in box["groups"]:
            children.append(["DETAILS", group["label"] + " · " + group["description"],
                             [anchors[k] for k in group.get("example_ids", [])]])
        expected.append([topic["id"], box["project_id"], children])

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
    for width in (390, 1280):
        page = browser.new_page(viewport={"width": width, "height": 900})
        page.route("https://**", lambda route: route.abort())
        page.goto((ROOT / "index.html").as_uri()+"#data_disciplines", wait_until="domcontentloaded")
        page.locator(".snippetPair").first.wait_for(state="attached")
        actual = page.evaluate("""() => [...document.querySelectorAll('.projectSamples')].map(b=>[
          b.closest('[data-subject]').dataset.subject, b.querySelector('legend a')?.hash.slice(1)??null,
          [...b.querySelector(':scope>.problem').children].map(t=>[t.tagName,
            t.tagName==='P'?t.textContent:t.querySelector('summary')?.textContent.trim(),
            [...t.querySelectorAll('.snippet')].map(n=>n.id)])])""")
        assert len(actual) == len(expected), (len(actual), len(expected))
        for a, e in zip(sorted(actual,key=lambda r:r[0]), sorted(expected,key=lambda r:r[0])):
            assert a == e, (a,e)
        print(width, len(actual), "boxes verified")
        page.close()
    browser.close()
