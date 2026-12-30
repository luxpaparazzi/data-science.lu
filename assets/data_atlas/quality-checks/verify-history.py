"""Check the existing History topic as an independent chapter.

Use --baseline PATH to compare with the extracted v260 catalogue. Add
--browser for local HTTP and file navigation with Playwright and Chromium.
"""
import argparse
import csv
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
from temporary_metadata import metadata
import threading
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
KEY = "history_of_data"
PROJECT = json.loads((ROOT / "atlas-content.json").read_text(encoding="utf-8"))["project_order"][0]
NAME = "A brief history of data"
URL = "https://www.data-science.lu/data-atlas/history_of_data/"


def require(condition, message):
    if not condition:
        raise AssertionError(message)


def topics(node):
    if isinstance(node, dict):
        if "editorial" in node and "id" in node:
            yield node
        for value in node.values():
            yield from topics(value)
    elif isinstance(node, list):
        for value in node:
            yield from topics(value)


def catalogue(folder):
    return json.loads((folder / "atlas-content.json").read_text(encoding="utf-8"))


def check_data(baseline):
    data = catalogue(ROOT)
    mirror = (ROOT / "atlas-offline.js").read_text(encoding="utf-8")
    payload = mirror.split("window.atlasOffline = ", 1)[1].strip().removesuffix(";")
    require(json.loads(payload) == data, "Offline and HTTP catalogues differ")
    chapters = data["chapters"]
    first, history, projects, disciplines = chapters[:4]
    require([c["order"] for c in chapters] == list(range(len(chapters))), "Chapter order")
    require([c["landing"] for c in chapters[:5]] ==
            ["data_fundamentals", KEY, data["project_order"][0], "computing_disciplines", "data_science_introduction"], "Opening chapters")
    require(first["navigation_group"] == history["navigation_group"] == projects["navigation_group"] ==
            "Introduction to the world of Data" and disciplines["navigation_group"] == "Data Disciplines", "Incorrect introduction or disciplines group")
    require(data["reading_order"][2:2+len(data["project_order"])] == data["project_order"], "Projects after History")
    topic = history["landing_page"]
    require(history["id"] == "history-of-data" and history["name"] == NAME, "Chapter label")
    require(topic["id"] == KEY and topic["name"] == NAME and
            not history["infographics"], "History must open the existing topic directly")
    require([t for t in topics(data) if t["id"] == KEY] == [topic], "Duplicate topic")
    require(topic["share"]["url"] == topic["seo"]["canonical_url"] == URL, "Public address")
    require(KEY not in data["page_aliases"], "Existing History address became an alias")
    locations = ElementTree.parse(metadata() / 'sitemap-atlas.xml').findall(".//{*}loc")
    require(sum(elem.text == URL for elem in locations) == 1, "History sitemap entry")
    require(KEY in first["landing_page"]["related"] and
            first["landing"] in topic["related"], "Lost reciprocal references")
    for edition in (topic, topic["portrait"]):
        require([spot["target"] for spot in edition["hotspots"]] == topic["map_links"],
                "Timeline links do not match the topic")
    for path in (topic["path"], topic["portrait"]["path"], topic["share_path"],
                 topic["png_path"], topic["pinterest"]["image_path"],
                 topic["open_graph"]["image_path"]):
        require((ROOT / path).is_file(), f"Missing History artwork {path}")
    graph = topic["seo"]["json_ld"]["@graph"]
    trail = graph[1]["itemListElement"]
    require(len(trail) == 2 and trail[1]["item"] == URL and trail[1]["position"] == 2,
            "History must have its own top-level breadcrumb")
    require(graph[2]["articleSection"] == NAME, "History article section")
    pages = {row["id"]: row for row in topics(data)}
    recommendations = {k: row["next_step"] for k, row in pages.items() if row.get("next_step")}
    with (ROOT / "release-history/v271-links.csv").open(encoding="utf-8-sig") as file:
        audit = list(csv.DictReader(file))
    for addendum in sorted((ROOT / "release-history").glob("v[0-9]*-links-addendum.csv")):
        with addendum.open(encoding="utf-8-sig") as file:
            audit.extend(dict(source=r["source"], v271_target=r["target"], purpose=r["purpose"]) for r in csv.DictReader(file))
    # Resolve approved slug migrations without rewriting the audit fixtures.
    for row in audit:
        for field in ("source", "v271_target"):
            row[field] = data.get("page_aliases", {}).get(row[field],row[field])
    require(len(recommendations) == len(audit), "Review each stored recommendation")
    require({r["source"] for r in audit} == recommendations.keys(), "Missing link review")
    # Several reviewed Further Reading destinations were folded into the
    # source itself. Check both migration records and treat these references
    # as terminal only when the old, independently audited target matches.
    edges = {}
    merged = set()
    for row in audit:
        key = row["source"]
        old = row["v271_target"]
        target = data["further_aliases"].get(old, old)
        if key == target:
            route = data["supplementary_routes"][old]
            require(old != key and route["destination"] == key and not route["fragment"],
                    f"Unapproved self reference {key}")
            merged.add(key)
        else:
            edges[key] = target
        choice = recommendations[key]
        require(choice["target"] == target and choice["purpose"] == row["purpose"],
                f"Recommendation differs from the review for {key}")
    for key in edges:
        visited = set()
        while key in edges:
            require(key not in visited, f"Circular recommendation from {key}")
            visited.add(key)
            key = edges[key]
    for first_id, second_id in [("data_disciplines", "data_fundamentals"),
                                ("data_fundamentals", KEY), (KEY, "data_science_introduction")]:
        require(recommendations[first_id]["target"] == second_id, "Opening reading order")
    require("sql_basics" not in str(pages["data_fundamentals"]), "Unexpected SQL shortcut")
    print(f"{len(audit)} reviewed records, {len(merged)} merged targets, no cycles between distinct topics.")
    if baseline:
        old = catalogue(baseline)
        original = [t for t in topics(old) if t["id"] == KEY]
        require(len(original) == 1, "Missing baseline topic")
        before = original[0]
        old_graph = before["seo"]["json_ld"]["@graph"]
        old_graph[0]["relatedLink"] = graph[0]["relatedLink"]
        old_graph[1]["itemListElement"] = trail
        old_graph[2]["articleSection"] = NAME
        before["next_step"] = topic["next_step"]
        require(before == topic, "Changed History content outside navigation and metadata")
        print("History retains all original content, artwork, URLs and editorial dates.")
    print("One History chapter and one topic in both catalogues.")
    return topic


def check_reader(browser, base, width, height, topic):
    page = browser.new_page(viewport={"width": width, "height": height})
    page.set_default_timeout(12000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    history = page.locator(f'#content section[data-subject="{KEY}"]')
    menu_link = page.locator(f'#tree a[href="#{KEY}"]')
    search = page.locator("#search")

    def current(key):
        page.wait_for_function(
            """id => location.hash === '#' + id &&
               document.querySelector('#crumb a')?.hash === '#' + id""", arg=key)
        page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
        require(page.url == base + "#" + key, "The selected URL changed after layout")
        require(page.locator("#crumb a").count() == 1, "A landing page has a parent breadcrumb")
        require(page.locator("#content").evaluate(
            """(pane, id) => {
              const section = pane.querySelector('[data-subject="' + id + '"]');
              return Math.abs(section.offsetTop - pane.scrollTop) <= 2 &&
                     section.scrollWidth <= section.clientWidth + 1;
            }""", key), f"{width}px, incorrect initial position or overflow on {key}")

    def show_menu():
        if page.locator("#menu").is_visible() and not search.is_visible():
            page.locator("#menu").click()

    def check_chapter():
        current(KEY)
        require(page.locator("#crumb").inner_text() == NAME, "History breadcrumb")
        require(history.count() == 1 and history.locator("h1").inner_text() == NAME,
                "History heading or duplicate page")
        require(menu_link.count() == 1 and menu_link.get_attribute("aria-current") == "page"
                and menu_link.evaluate("e => e.matches('#tree > .singleChapter > a')"),
                "Expected one active top-level History link")
        # Downloads live in the host Share panel. The standalone reader must
        # retain its export sources without separate toolbar shortcuts.
        require(page.locator("#save, #png").count() == 0, "Duplicate download controls")
        for field in ("share_path", "png_path"):
            asset = ROOT / topic[field]
            require(asset.stat().st_size > 0, "Missing export " + topic[field])
            if base.startswith("http"):
                response = page.request.get(base.rsplit("/", 1)[0] + "/" + topic[field])
                require(response.ok and response.body() == asset.read_bytes(), "Wrong " + field)
        layout = "portrait" if width < height else "original"
        source = topic["portrait"] if layout == "portrait" else topic
        require(history.locator(".conceptFigure object").get_attribute("data-file") ==
                source["path"], "Wrong timeline orientation")
        targets = history.locator(".conceptFigure .spots a").evaluate_all(
            "links => links.map(a => a.hash.slice(1))")
        require(targets == topic["map_links"], "Rendered timeline targets")

    page.goto(base + "#" + KEY)
    check_chapter()
    require(page.locator("#content .nextStep").count() == 0, "Obsolete recommendations rendered")
    page.reload()
    check_chapter()
    page.locator("#prev").click()
    current("data_fundamentals")
    guide = page.locator('#content section[data-subject="data_fundamentals"]')
    require(guide.locator('.topic-explanation a[href="#history_of_data"]').count()==1,
            "History must appear in the explanation of recorded data")
    require(not guide.locator(".connections,.nextStep,.topic-explanation a[href='#sql_basics']").count(),
            "SQL shortcut or obsolete navigation on Fundamentals")
    show_menu()
    search.fill(NAME)
    require(page.locator("#tree a").count() == 1, "Search duplicates History or adds a parent")
    menu_link.press("Enter")
    check_chapter()
    show_menu()
    search.fill("")
    if page.locator("#menu").is_visible():
        search.press("Escape")
    page.locator("#next").click()
    current(PROJECT)
    page.go_back()
    check_chapter()
    page.go_forward()
    current(PROJECT)
    page.locator("#prev").click()
    check_chapter()
    pane = page.locator("#content")
    pane.focus()
    page.keyboard.press("ArrowDown")
    page.wait_for_function("""() => {
      const pane = document.querySelector('#content');
      return pane.scrollTop > pane.querySelector('[data-subject=history_of_data]').offsetTop + 40;
    }""")
    require(page.url.endswith("#" + KEY), "Manual scrolling changed topic too early")
    require(not errors, errors)
    print(f"{base.split(':')[0]} {width}px direct link, reload, search, navigation and scroll passed.")
    page.close()


class LocalFiles(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_browsers(topic):
    from playwright.sync_api import sync_playwright

    files = partial(LocalFiles, directory=ROOT)
    with ThreadingHTTPServer(("127.0.0.1", 0), files) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or None)
        try:
            http = f"http://127.0.0.1:{server.server_port}/index.html"
            for width, height in ((1380, 920), (768, 1024), (390, 844)):
                check_reader(browser, http, width, height, topic)
            check_reader(browser, (ROOT / "index.html").as_uri(), 375, 812, topic)
        finally:
            browser.close()
            server.shutdown()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--baseline", type=Path, help="Extracted prior Atlas directory")
    cli.add_argument("--browser", action="store_true", help="Run local reader checks")
    args = cli.parse_args()
    record = check_data(args.baseline)
    if args.browser:
        check_browsers(record)
