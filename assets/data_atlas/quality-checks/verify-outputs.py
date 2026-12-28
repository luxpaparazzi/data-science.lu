"""Exercise the hosted controller with local cache fixtures and the real saved figures."""
import json
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def examples(tree):
    if isinstance(tree, list):
        for child in tree:
            yield from examples(child)
    elif isinstance(tree, dict):
        if tree.get("saved_plot") or tree.get("saved_text"):
            yield tree
        for child in tree.values():
            yield from examples(child)


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(page, base, entries, cached):
    page.route("**/test-output.html", lambda route: route.fulfill(
        content_type="text/html; charset=utf-8", body="<!doctype html>"))
    page.goto(base + "/test-output.html")
    page.set_content('<!doctype html><main id="content"></main>')
    page.add_script_tag(url=base + "/website-changes/assets/atlas-examples.js")
    page.evaluate("""({entries, cached}) => {
      const root = document.querySelector("main");
      const results = {}, sqlResults = {};
      entries.forEach((entry, k) => {
        const section = document.createElement("section");
        section.setAttribute("aria-label", "Fixture");
        section.innerHTML = '<div class="snippet"><div class="codehead"><b></b><button class="copycode">Copy</button></div><pre><code></code></pre></div>';
        section.firstChild.dataset.browserRunnable = String(entry.browser_runnable);
        section.querySelector("b").textContent = entry.title + " · " + (entry.dialect || entry.language);
        section.querySelector("button").dataset.code = k;
        section.querySelector("code").textContent = entry.code;
        root.append(section);
        if (entry.dialect==="SQLite") {
          sqlResults["Fixture\\0"+entry.title]={source:entry.code, code:entry.code,
            database:entry.database,tables:entry.testTables};
        }
        if (cached) results["Fixture\\0" + entry.title] = {
          source: entry.code, setup: entry.setup, displayed: entry.code,
          stdout: entry.saved_text ? [entry.saved_text] : [], stderr: [],
          figures: entry.saved_plot ? ["iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="] : []
        };
      });
      const controller = window.createAtlasExamplesController(document);
      const init = () => controller(root, copy => entries[copy.dataset.code], {results}, {results:{examples:sqlResults}});
      init();
      init();
    }""", {"entries": entries, "cached": cached})
    result = page.evaluate("""async entries => {
      const boxes = [...document.querySelectorAll(".snippet")];
      for (const [k, box] of boxes.entries()) {
        const entry = entries[k];
        const panel = box.querySelector(".atlas-example-output");
        const images = [...panel.querySelectorAll("img")];
        if (box.querySelectorAll(".atlas-example-output").length !== 1 ||
            images.length !== Number(Boolean(entry.saved_plot)) ||
            box.querySelector("a[download]") ||
            box.querySelectorAll("a.exampleInput").length !== (entry.explorer_views || []).length ||
            (entry.explorer_views || []).some((view, i) => {
              const link = box.querySelectorAll("a.exampleInput")[i];
              return link.textContent !== view.label || link.getAttribute("href") !== "/demos/self-service-bi/?tool=perspective&dataset=" + view.id;
            }) ||
            box.querySelector('a[href*="population_plots"]')) throw Error(entry.title);
        if (entry.dialect==="SQLite") {
          const values=[...panel.querySelectorAll('tbody tr')].map(tr=>[...tr.cells].map(td=>Number(td.textContent)));
          if(JSON.stringify(values)!==JSON.stringify(entry.testTables[0].values)) throw Error(entry.title);
        } else if (entry.saved_text && panel.textContent.trimEnd() !== entry.saved_text) throw Error(entry.title);
        for (const image of images) await image.decode();
        const editor = box.querySelector(".atlas-code-editor");
        if (!editor.readOnly) {
          editor.value += " # draft";
          editor.dispatchEvent(new Event("input"));
          if (panel.querySelector("img")) throw Error("Stale figure");
          box.querySelector(".atlas-reset-example").click();
          if (editor.value !== entry.code || panel.querySelectorAll("img").length !== images.length)
            throw Error("Reset " + entry.title);
        }
      }
      return boxes.length;
    }""", entries)
    assert result == len(entries)
    if cached:
        assert page.locator('.atlas-example-output img[src^="data:"]').count() == sum(
            bool(e.get("saved_plot")) for e in entries)
    print(result, "original outputs verified", "cache" if cached else "fallback")


def check_labels(page):
    for file in sorted((ROOT / 'sample_data/population_plots').glob('*.svg')):
        source = file.read_text(encoding="utf-8")
        page.set_content('<div style="width:315px">'+source[source.index('<svg '):]+'</div>')
        hits=page.evaluate("""() => {
         let svg=document.querySelector('svg');svg.style.width='100%';svg.style.height='auto';
         let text=[...svg.querySelectorAll('text')].map(e=>[e.textContent,e.getBoundingClientRect()]);
         let issues=[];
         text.forEach(([s,r],i)=>{for(let [n,b] of text.slice(i+1)){
          if(Math.min(r.right,b.right)-Math.max(r.left,b.left)>1 && Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>1)issues.push([s,n]);
         }});return issues;
        }""")
        assert not hits, (file.name, hits[:5])
    page.close()


if __name__ == "__main__":
    entries = list(examples(json.loads((ROOT / "infographics.json").read_text(encoding="utf-8"))))
    import sqlite3
    for entry in entries:
        if entry.get("dialect")=="SQLite":
            db=sqlite3.connect((ROOT/entry["database"]).as_uri()+"?mode=ro",uri=True)
            result=db.execute(entry["code"])
            rows=result.fetchall()
            assert rows==[(0,3.4,5,6),(30,3.4,6,6)]
            entry["testTables"]=[dict(columns=[col[0] for col in result.description],values=rows)]
            db.close()
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=ROOT))
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as runtime:
            browser = runtime.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
            check_labels(browser.new_page())
            for cached in (False, True):
                page = browser.new_page()
                # The host provides the syntax worker separately.
                page.route("**/atlas-highlight-worker.js", lambda route: route.fulfill(
                    content_type="application/javascript", body="self.onmessage = () => {};"))
                check(page, f"http://127.0.0.1:{server.server_port}", entries, cached)
                page.close()
            browser.close()
    finally:
        server.shutdown()
