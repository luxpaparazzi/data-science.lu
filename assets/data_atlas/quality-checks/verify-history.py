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
import threading
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
KEY = "history_of_data"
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
    return json.loads((folder / "infographics.json").read_text(encoding="utf-8"))


def check_data(baseline):
    data = catalogue(ROOT)
    mirror = (ROOT / "atlas-offline.js").read_text(encoding="utf-8")
    payload = mirror.split("window.atlasOffline = ", 1)[1].strip().removesuffix(";")
    require(json.loads(payload) == data, "Offline and HTTP catalogues differ")
    chapters = data["chapters"]
    first, history, third = chapters[:3]
    require([c["order"] for c in chapters] == list(range(len(chapters))), "Chapter order")
    require([c["landing"] for c in chapters[:4]] ==
            ["data_fundamentals", KEY, "computing_disciplines", "data_science_introduction"], "Opening chapters")
    require(first["navigation_group"] == history["navigation_group"] ==
            "Introduction to the world of Data" and third["navigation_group"] == "Data Disciplines", "Incorrect introduction or disciplines group")
    topic = history["landing_page"]
    require(history["id"] == "history-of-data" and history["name"] == NAME, "Chapter label")
    require(topic["id"] == KEY and topic["name"] == NAME and
            not history["infographics"], "History must open the existing topic directly")
    require([t for t in topics(data) if t["id"] == KEY] == [topic], "Duplicate topic")
    require(topic["share"]["url"] == topic["seo"]["canonical_url"] == URL, "Public address")
    require(KEY not in data["page_aliases"], "Existing History address became an alias")
    locations = ElementTree.parse(ROOT / "metadata/sitemap-atlas.xml").findall(".//{*}loc")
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
    # The Self-Service BI chapter was added after the original v271 audit.
    with (ROOT / "release-history/v284-links-addendum.csv").open(encoding="utf-8-sig") as file:
        audit.extend(dict(source=r["source"], v271_target=r["target"], purpose=r["purpose"]) for r in csv.DictReader(file))
    with (ROOT / "release-history/v291-links-addendum.csv").open(encoding="utf-8-sig") as file:
        audit.extend(dict(source=r["source"], v271_target=r["target"], purpose=r["purpose"]) for r in csv.DictReader(file))
    require(len(recommendations) == len(audit), "Review each stored recommendation")
    require({r["source"] for r in audit} == recommendations.keys(), "Missing link review")
    for row in audit:
        key = row["source"]
        choice = recommendations[key]
        require(choice["target"] == row["v271_target"] and choice["purpose"] == row["purpose"],
                f"Recommendation differs from the review for {key}")
        visited = set()
        while key in recommendations:
            require(key not in visited, f"Circular recommendation from {key}")
            visited.add(key)
            key = recommendations[key]["target"]
    for first_id, second_id in [("data_disciplines", "data_fundamentals"),
                                ("data_fundamentals", KEY), (KEY, "data_science_introduction")]:
        require(recommendations[first_id]["target"] == second_id, "Opening reading order")
    require("sql_basics" not in str(pages["data_fundamentals"]), "Unexpected SQL shortcut")
    print(f"All {len(audit)} recommendations checked against the review. No circular paths.")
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
        require(page.locator("#save").get_attribute("href") == topic["share_path"] and
                page.locator("#png").get_attribute("href") == topic["png_path"],
                "History download destinations")
        layout = "portrait" if width < height else "original"
        source = topic["portrait"] if layout == "portrait" else topic
        require(history.locator(".conceptFigure object").get_attribute("data-file") ==
                source["path"], "Wrong timeline orientation")
        targets = history.locator(".conceptFigure .spots a").evaluate_all(
            "links => links.map(a => a.hash.slice(1))")
        require(targets == topic["map_links"], "Rendered timeline targets")

    page.goto(base + "#" + KEY)
    check_chapter()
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
    current("computing_disciplines")
    page.go_back()
    check_chapter()
    page.go_forward()
    current("computing_disciplines")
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
