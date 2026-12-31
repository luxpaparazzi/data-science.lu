"""Read-only checks on an extracted Atlas release.

Run python -B quality-checks/verify-project.py from the package root.
Requires Pillow and PyMuPDF. Add --browser for Playwright and Chromium
(set CHROMIUM to a local executable if needed). No remote URLs are tested.
The project checks supplement editorial review and the existing Python,
notebook, rebuild, and reader checks. They do not grade prose or graphics.
"""
import argparse
from collections import Counter
from contextlib import closing
import csv
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import math
import os
from pathlib import Path
import sqlite3
import threading
from urllib.parse import unquote, urlsplit
import xml.etree.ElementTree as ET
import zipfile

from PIL import Image
import fitz

ROOT = Path(__file__).resolve().parents[1]
DEMO_REPORTS = ("compare-js", "present", "compare-parquet", "explore", "analyse")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def check_handoff(names, origin):
    guides = sorted(name for name in names
                    if name.replace(chr(92), "/").rsplit("/", 1)[-1].casefold() == "sitebuilder.md")
    require(guides == ["SITEBUILDER.md"],
            f"{origin} requires exactly one root SITEBUILDER.md. Found {guides!r}")


def records(obj):
    if isinstance(obj, dict):
        yield obj
        for item in obj.values():
            yield from records(item)
    elif isinstance(obj, list):
        for item in obj:
            yield from records(item)


def local(value, folder=ROOT):
    parts = urlsplit(value)
    require(not parts.scheme and not parts.netloc, f"Expected a relative path, got {value}")
    path = unquote(parts.path)
    dest = ((ROOT if path.startswith("/") else folder) / path.lstrip("/")).resolve()
    if dest.is_dir():
        dest /= "index.html"
    require(ROOT in dest.parents and dest.is_file() and dest.stat().st_size,
            f"Missing, empty or out-of-package file from {folder}: {value}")
    return dest


def catalogue(data, nodes):
    pages = [r for r in nodes if "editorial" in r and "seo" in r]
    by_id = {p["id"]: p for p in pages}
    require(len(by_id) == len(pages) > 0, "Empty or duplicate page IDs")
    for p in pages:
        require(p["name"] and p["seo"] and p["editorial"], f"Incomplete page {p['id']}")
        if p.get("path"):
            require(all(p.get(k) for k in ("png_path", "share_path", "portrait")),
                    f"Incomplete share assets for {p['id']}")
        for key in ("open_graph", "pinterest"):
            require(p[key].get("image_alt"), f"Missing {key} image description on {p['id']}")
    for chapter in data["chapters"]:
        landing = chapter["landing_page"]
        require(landing["id"] == chapter["landing"] and landing["id"] in by_id and landing.get("path"),
                f"Missing chapter illustration for {chapter['id']}")
    for alias, dest in data["page_aliases"].items():
        require(dest in by_id, f"Unresolved alias {alias} to {dest}")
    for dest in data["redirects"].values():
        local(dest)

    topics = [t for p in pages for t in p.get("gap", {}).get("topics", [])]
    require(len({t["id"] for t in topics}) == len(topics) > 0, "Missing or duplicate topic IDs")
    for t in topics:
        require(t.get("title") and t.get("body") and any(t.get(key) for key in
                ("readings", "courses", "videos", "books", "youtube", "linkedin_learning", "datacamp")),
                f"Further Reading topic without explanation or source {t['id']}")
    tools = data["tool_catalogue"]
    used = {r["tool_id"] for r in nodes if r.get("tool_id")}
    used.update(k for r in nodes for k in r.get("directory_tool_ids", []))
    require(used == set(tools), f"Unresolved or unused tool keys {used ^ set(tools)}")
    for key, tool in tools.items():
        require(all(tool.get(k) for k in ("name", "url", "introduction", "group", "licence", "roles")),
                f"Incomplete catalogue entry {key}")

    known = set(by_id) | {t["id"] for t in topics} | {r["anchor"] for r in nodes if r.get("anchor")}
    known.update(p["id"] for p in nodes if p.get("public_path"))
    known.update(t["id"] for p in pages for t in p.get("study_topics", []))
    files = set()
    links = 0
    for r in nodes:
        for field in ("path", "share_path", "png_path", "image_path", "asset_path", "source_path",
                      "public_path", "saved_plot"):
            if r.get(field):
                files.add(local(r[field]))
        for path in r.get("file_links", []):
            files.add(local(path))
        if str(r.get("source", "")).endswith(".svg"):
            files.add(local(r["source"]))
        for field in ("target", "page_id", "lesson_id", "overview_id"):
            if r.get(field):
                require(r[field] in known, f"Unresolved {field} {r[field]}")
                links += 1
        for field in ("study_links", "related", "further_links", "map_links", "related_demos"):
            if field == "related" and (r is data["interaction_units"]["iot"]["config"]["ui"] or
                                       r is data["connected_chapters"]["interaction"]["config"]["ui"]):
                continue  # Localised heading, not a list of topic IDs.
            for ref in r.get(field, []):
                require(ref in known, f"Unresolved {field} {ref}")
                links += 1
    print(f"{len(data['chapters'])} chapters, {len(pages)} pages, "
          f"{sum(bool(p.get('path')) for p in pages)} illustrated pages, "
          f"{len(topics)} Further Reading entries, {len(tools)} tools")
    print(f"{links} catalogue references and {len(files)} distinct file destinations resolved")

    examples = [r for r in nodes if "code" in r and "section" in r]
    for ex in examples:
        require(all(ex.get(k) for k in ("title", "language", "code", "section")),
                f"Incomplete example {ex.get('title')}")
    stages = data["applied_project"]["stages"]
    count = 0
    for stage in stages:
        for ref in stage["examples"]:
            require(ref["subject"] in by_id and any(
                ex.get("id") == ref["example"] and ex.get("code")
                for ex in records(by_id[ref["subject"]])), f"Invalid project example {ref}")
            count += 1
    print(f"{len(examples)} examples by section {dict(sorted(Counter(x['section'] for x in examples).items()))}")
    print(f"{count} project examples resolved on the correct pages across {len(stages)} stages")
    return {p["id"] for p in pages if not p.get("public_path")}


def artwork(nodes):
    boxes = {}
    for path in ROOT.rglob("*.svg"):
        svg = ET.parse(path).getroot()
        # The notebook inserts this single path into its own SVG document.
        fragment = path == ROOT / "Demo-Luxembourg-Population/notebook-views/municipality.svg"
        expected = "path" if fragment else "svg"
        require(svg.tag.split("}")[-1] == expected, f"Missing {expected} element in {path}")
        boxes[path] = svg.get("viewBox")
        for el in svg.iter():
            ref = el.get("href") or el.get("{http://www.w3.org/1999/xlink}href")
            if ref and not ref.startswith(("#", "data:", "https:", "http:")):
                local(ref, path.parent)

    figures = [r for r in nodes if isinstance(r.get("portrait"), dict) and r.get("path")]
    # The connected preview reuses artwork records without duplicating dimensions.
    originals = {f["path"]: f for f in figures if "width" in f and "height" in f}
    total = 0
    for fig in figures:
        if "width" not in fig:
            source = originals[fig["path"]]
            require(fig["portrait"] == source["portrait"], f"Different portrait for {fig['path']}")
            require(fig.get("hotspots", source.get("hotspots")) == source.get("hotspots"), f"Different map for {fig['path']}")
            fig = source
        expected = set(fig.get("map_links", []))
        for art in (fig, fig["portrait"]):
            path = local(art["path"])
            _, _, width, height = map(float, boxes[path].replace(",", " ").split())
            require(width > 0 and height > 0 and
                    math.isclose(width / height, art["width"] / art["height"], rel_tol=0.0001),
                    f"Image and map aspect ratios differ on {path}")
            spots = art.get("hotspots", [])
            require({h["target"] for h in spots} == expected, f"Map target mismatch for {path}")
            for spot in spots:
                x, y, w, h = (spot[k] for k in ("left", "top", "width", "height"))
                require(x >= 0 and y >= 0 and w > 0 and h > 0 and x+w <= 100.01 and y+h <= 100.01,
                        f"Invalid percentage bounds in {path} for {spot}")
            total += len(spots)
    sizes = {}
    for path in ROOT.rglob("*.png"):
        with Image.open(path) as image:
            require(image.format == "PNG", f"Invalid PNG {path}")
            sizes[path] = image.size
            image.verify()
    for r in nodes:
        if r.get("image_path") and r.get("image_width"):
            require(sizes[local(r["image_path"])] == (r["image_width"], r["image_height"]),
                    f"Image size differs from catalogue for {r['image_path']}")
    print(f"{len(boxes)} SVGs parsed, {len(sizes)} PNGs verified, "
          f"{len(figures)} paired diagrams and {total} hotspots checked")


def print_edition():
    if not (ROOT / "Data_Atlas_Print.pdf").exists():
        print("Print edition delivered independently; no print check in web package")
        return
    with fitz.open(local("Data_Atlas_Print.pdf")) as pdf:
        require(len(pdf) > 0, "Empty print edition")
        links = 0
        for page in pdf:
            for ref in page.get_links():
                if ref["kind"] == fitz.LINK_GOTO:
                    require(0 <= ref["page"] < len(pdf), f"Bad PDF target on page {page.number + 1}")
                    links += 1
        require(links > 0, "Print PDF has no internal links")
        print(f"Print edition present, {len(pdf)} pages, {links} internal destinations in range")


def samples():
    folder = ROOT / "sample_data"
    counts = Counter()
    for path in folder.rglob("*"):
        if not path.is_file():
            continue
        suffix = path.suffix
        if suffix == ".sqlite":
            with closing(sqlite3.connect(path.as_uri() + "?mode=ro&immutable=1", uri=True)) as db:
                require(db.execute("PRAGMA integrity_check").fetchall() == [("ok",)],
                        f"SQLite integrity failure in {path}")
                require(not db.execute("PRAGMA foreign_key_check").fetchall(),
                        f"SQLite foreign key failure in {path}")
        elif suffix == ".csv":
            with path.open(encoding="utf-8-sig", newline="") as stream:
                rows = csv.reader(stream, strict=True)
                columns = len(next(rows))
                require(columns > 0, f"Empty header in {path}")
                for row in rows:
                    require(len(row) == columns, f"Field count mismatch in {path} line {rows.line_num}")
        elif suffix in {".json", ".geojson", ".ipynb"}:
            json.loads(path.read_bytes())
        elif suffix == ".xml":
            ET.parse(path)
        elif suffix == ".npz":
            with zipfile.ZipFile(path) as arrays:
                require(arrays.namelist() and arrays.testzip() is None, f"Invalid archive {path}")
        else:
            continue
        counts[suffix] += 1
    print(f"Sample file integrity and structure checked {dict(sorted(counts.items()))}")


def reader_links(browser, pages):
    pg = browser.new_page(viewport={"width": 1380, "height": 920})
    errors = []
    pg.route("https://**", lambda r: r.abort())
    pg.route("http://**", lambda r: r.abort())
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(local("index.html").as_uri() + "#data_disciplines", wait_until="domcontentloaded")
    pg.wait_for_selector("#content .subject", state="attached")
    ids, subjects, hrefs = pg.evaluate("""() => [
        Array.from(document.querySelectorAll('[id]'), a => a.id),
        Array.from(document.querySelectorAll('[data-subject]'), a => a.dataset.subject),
        Array.from(document.querySelectorAll('a[href]'), a => a.getAttribute('href'))
    ]""")
    require(len(ids) == len(set(ids)), "Reader has duplicate DOM IDs")
    missing = pg.evaluate("""() => {
        const pages = Array.from(document.querySelectorAll('[data-subject]'));
        const invalid = [];
        for (const section of pages) {
            if (section.querySelector('.connections') || [...section.querySelectorAll('.studyLinks b')].some(b=>b.textContent.trim()==='Next:'))
                invalid.push(section.dataset.subject);
            if (section.querySelector('.contextWorkflow,.projectLinks,.methodList,.nextStep') ||
                [...section.querySelectorAll('button')].some(b=>b.textContent.trim()==='Explanation'))
                invalid.push(section.dataset.subject);
        }
        return invalid;
    }""")
    require(not missing, f'Unexpected detached navigation {missing}')
    require(not pg.get_by_text("Workflow in text", exact=True).count(), "Redundant workflow table")
    require(pg.locator(".workflow-description li").count()==18, "Missing accessible stage descriptions")
    known = set(ids) | set(subjects)
    require(not pages - known, f"Missing reader destinations {pages - known}")
    fragments = remote = paths = 0
    for href in hrefs:
        require(href, "Empty reader link")
        if href.startswith("#"):
            require(unquote(href[1:]) in known, f"Missing fragment {href}")
            fragments += 1
        elif href.startswith(("https:", "http:")):
            remote += 1
        else:
            path = local(href)
            anchor = unquote(urlsplit(href).fragment)
            if anchor and path.parent.name in ("business_intelligence", "machine_learning"):
                require(path.parent.parent.name != "demos" or anchor in DEMO_REPORTS,
                        f"Unknown report destination {href}")
            paths += 1
    require(not errors, f"Reader page errors {errors}")
    pg.close()
    print(f"Reader DOM, {fragments} fragments and {paths} local file links resolved, "
          f"{remote} web links counted only")


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            pass  # Browsers cancel pending resources between report tabs.


def demo_routes(browser, base):
    """Check public paths, metadata and redirects independently of the card renderer."""
    data = json.loads((ROOT / "atlas-content.json").read_text(encoding="utf-8"))
    demos = {demo["id"]: demo for demo in data["demo_pages"]}
    checks = [
        ("luxembourg_population", "business_intelligence", "luxembourg-population"),
        ("luxembourg_population_ds_ml", "machine_learning", "luxembourg-population-ds-ml"),
    ]
    state = "?view=result&focusPlace=0204&focusYear=2026#compare-parquet"
    pg = browser.new_page()
    pg.set_default_timeout(12000)
    for key, slug, old in checks:
        demo = demos[key]
        route = f"/demos/{slug}/"
        canonical = "https://www.data-science.lu" + route
        require(demo["public_path"] == route and demo["source_path"] == route[1:] + "index.html"
                and demo["seo"]["canonical_url"] == canonical, "Inconsistent demo route " + key)
        sources = [old + "/", old + "/index.html"]
        if slug == "business_intelligence":
            sources.append(old + ".html")
        for source in sources:
            pg.goto(base + "demos/" + source + state, wait_until="commit")
            pg.wait_for_url(base.rstrip("/") + route + state, wait_until="domcontentloaded")
            require(pg.locator('link[rel="canonical"]').get_attribute("href") == canonical, "Demo canonical URL")
        pg.goto((ROOT / "demos" / old / "index.html").as_uri() + state, wait_until="commit")
        pg.wait_for_url((ROOT / demo["source_path"]).as_uri() + state, wait_until="domcontentloaded")
    pg.close()
    print("Both demo routes, five HTTP bookmarks and two offline bookmarks preserved query and fragment.")


def population(browser, base):
    from playwright.sync_api import expect

    failures = []
    restored = databases = 0
    for width in (1380, 390):
        pg = browser.new_page(viewport={"width": width, "height": 920})
        pg.set_default_timeout(15000)
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
        pg.on("pageerror", lambda e: failures.append(str(e)))
        pg.on("response", lambda r: failures.append(f"{r.status} {r.url}") if r.status >= 400 else None)
        for demo in ("business_intelligence", "machine_learning"):
            directory = "Demo-Luxembourg-Population/" + ("ds/" if demo == "machine_learning" else "")
            for report in DEMO_REPORTS:
                url = (base + f"demos/{demo}/"
                       + "?lens=density&focusPlace=0204&focusYear=2026#" + report)
                pg.goto(url, wait_until="domcontentloaded")
                require(not pg.locator(".reportGate").count(), "Saved publication blocked")
                frame = pg.frame_locator("#result")
                if report == "explore":
                    expect(frame.locator("#density-comparison")).to_be_hidden()
                    expect(frame.locator("#activate")).to_be_visible()
                    frame.locator("#activate").click()
                    expect(frame.locator("#engineNote")).to_contain_text("DuckDB · 1,600 checked", timeout=20000)
                    databases += 1
                expect(frame.locator("#city")).to_have_value("0204", timeout=15000)
                expect(frame.locator("#yr")).to_have_value("2026")
                expect(frame.locator("#measure")).to_have_value("density")
                expect(frame.locator("#focusName")).to_contain_text("Esch-sur-Alzette")
                rendered = frame.locator("#city").evaluate("el => el.ownerDocument.location.pathname")
                require(rendered == f"/{directory}{report}.html", f"Wrong report {rendered} at {url}")
                require(pg.evaluate("document.body.scrollWidth <= innerWidth + 1"),
                        f"Overflow at width {width} in {url}")
                restored += 1
        pg.goto(base + "studies/luxembourg-population/")
        pg.locator("button[data-mode=density]").click()
        expect(pg.locator("#place option")).to_have_count(100)
        expect(pg.locator("#rankTitle")).to_contain_text("Most dense")
        pg.close()
    require(not failures, f"Local browser errors {failures}")
    print(f"{restored} saved population report states restored, {databases} DuckDB activations, "
          "study density rankings and 100 places checked at 390 and 1380 px")


def browsers(pages):
    from playwright.sync_api import sync_playwright

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None)
        try:
            reader_links(browser, pages)
            with ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory=str(ROOT))) as server:
                thread = threading.Thread(target=server.serve_forever, daemon=True)
                thread.start()
                try:
                    demo_routes(browser, f"http://127.0.0.1:{server.server_port}/")
                    population(browser, f"http://127.0.0.1:{server.server_port}/")
                finally:
                    server.shutdown()
                    thread.join()
        finally:
            browser.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--browser", action="store_true", help="Run offline reader and local demo checks")
    cli.add_argument("--archive", type=Path, help="Also check the integration guide in the release ZIP")
    args = cli.parse_args()
    check_handoff((p.relative_to(ROOT).as_posix() for p in ROOT.rglob("*")
                   if p.is_file()), "Atlas tree")
    if args.archive:
        with zipfile.ZipFile(args.archive) as package:
            check_handoff(package.namelist(), "Release ZIP")
    print("Verified single root SITEBUILDER.md" + (" in tree and archive" if args.archive else ""))
    data = json.loads(local("atlas-content.json").read_text(encoding="utf-8"))
    from directories import render, DEST
    for path, contents in render(data):
        if path.parent == DEST:
            from html.parser import HTMLParser
            import base64
            cards = []
            images = []
            class DirectoryCheck(HTMLParser):
                def handle_starttag(self, tag, attrs):
                    fields = dict(attrs)
                    if tag == 'a' and 'data-id' in fields:
                        cards.append((fields['data-id'], fields['href']))
                    if tag == 'img' and fields.get('src','').startswith('data:image/png;base64,'):
                        images.append(base64.b64decode(fields['src'].split(',',1)[1], validate=True))
            parser=DirectoryCheck()
            parser.feed(contents)
            parser.close()
            entries=data[data['directory_pages'][path.stem.lower()]['collection']]
            require(cards==[(r['id'],'https://www.data-science.lu'+r['public_path']) for r in entries], 'Directory links '+path.name)
            require(images==[local(r['open_graph']['image_path']).read_bytes() for r in entries], 'Directory images '+path.name)
            continue
        require(path.read_text(encoding="utf-8")==contents, "Stale directory output "+path.name)
    nodes = list(records(data))
    page_ids = catalogue(data, nodes)
    for section, items in [('demos',data['demo_pages']),('studies',data['study_pages'])]:
        landing = local(section+'/index.html').read_text(encoding='utf-8')
        for item in items:
            require(landing.count('href="../'+item['source_path']+'"')==1, 'Missing or duplicate entry '+item['id'])
    for page in nodes:
        for ref in page.get('inline_links', []):
            require(ref['target'] in page_ids and (ref['target']!=page.get('id') or ref.get('anchor') in {s['anchor'] for s in page.get('implementation_sections',[]) if s.get('anchor')}), 'Broken prose link '+ref['target'])
    artwork(nodes)
    samples()
    print_edition()
    if args.browser:
        browsers(page_ids)
    print("PASS")
