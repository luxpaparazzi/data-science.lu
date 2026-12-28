"""Check the current Atlas reader and the cached and fallback Python controller paths."""
import json
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import urlopen
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def records(data):
    if isinstance(data, dict):
        if data.get("examples") and "example_boxes" in data:
            yield data
        for child in data.values():
            yield from records(child)
    elif isinstance(data, list):
        for child in data:
            yield from records(child)


def check_reader(browser, base, chapters):
    """Compare rendered groups and their own outputs, never a global pool of results."""
    # Detect module-serving failures before interpreting browser results.
    for module in ("duckdb/atlas-files.mjs", "duckdb/standalone.mjs",
                   "Demo-Luxembourg-Population/load-engine.js"):
        with urlopen(f"{base}/{module}", timeout=15) as result:
            mime = result.headers.get_content_type()
            assert result.status == 200 and mime in ("text/javascript", "application/javascript"), (module, mime)
            assert b"export " in result.read(), module
            print(module, mime)
    page = browser.new_page()
    page.route("https://**", lambda route: route.abort())
    page.goto(base + "/index.html#data_disciplines", wait_until="domcontentloaded")
    page.locator(".snippetPair").first.wait_for(state="attached")
    items = {e["id"]: e for c in chapters for e in c["examples"]}
    assert len(items) == sum(len(c["examples"]) for c in chapters)
    expected = []
    for c in chapters:
        # Dedicated implementation sections may interleave boxes with diagrams.
        parts = c.get("duckdb_sections") or c.get("implementation_sections") or []
        placements = [set(section["example_ids"]) for section in parts if section.get("example_ids")]
        if placements and not c.get("duckdb_sections"):
            placements.append({e["id"] for e in c["examples"]}.difference(*placements))
        for allowed in placements or [None]:
            for box in c["example_boxes"]:
                for q in box["problems"]:
                    for g in q["groups"]:
                        ids = [k for k in g["example_ids"] if allowed is None or k in allowed]
                        if ids:
                            expected.append([c["id"], box["project_id"], q["lead"], g["label"]+" · "+g["description"], g["section"],
                                             [items[k]["example_anchor"] for k in ids]])
    groups = page.evaluate("""() => [...document.querySelectorAll('.projectSamples .exampleCode')].map(g => [
      g.closest('[data-subject]').dataset.subject,
      g.closest('fieldset').querySelector('legend a')?.hash.slice(1) ?? null,
      g.closest('.problem').querySelector('.problemLead').textContent, g.querySelector('summary').textContent.trim(), g.dataset.section,
      [...g.querySelectorAll('.snippet')].map(s=>s.id)])""")
    # Chapter order in the JSON tree differs from reading_order.
    assert sorted(groups, key=lambda g:g[0]) == sorted(expected, key=lambda g:g[0]), "Group order or membership"
    checks = []
    for c in chapters:
        for k, e in enumerate(c["examples"]):
            item = {key:e.get(key) for key in ("example_anchor","id","saved_plot","saved_text","saved_rows","git_lab")}
            action = e.get("browser_action")
            if action:
                action = dict(action)
                if action["mode"] == "example":
                    action["destination"] = "#" + items[action["destination"]]["example_anchor"]
            item.update(k=k, action=action, chapter=c["id"])
            checks.append(item)
    counts = page.evaluate("""async entries => {
      const counts={text:0,plots:0,tables:0,actions:0,git:0};
      if(document.querySelectorAll('.snippetPair').length!==entries.length) throw Error('Inventory mismatch');
      for(const e of entries){
        const require=(ok,msg)=>{if(!ok)throw Error(e.id+' '+msg)};
        const box=document.getElementById(e.example_anchor);
        require(box?.closest('[data-subject]')?.dataset.subject===e.chapter,'owner');
        require((box.closest('.atlasSplit')||box.closest('.snippetPair')).querySelector('.codehead').dataset.code===String(e.k),'original index');
        const pair=(box.closest('.atlasSplit')||box.closest('.snippetPair')), panel=pair.querySelector('.originalResult');
        require(pair.querySelectorAll('.resultPane').length===1 && !panel.hidden,'result pane');
        require(!pair.querySelector('a[download],a[href*="population_plots/"]'),'source or plot download');
        const text=panel.querySelectorAll('.savedText');
        require(text.length===Number(Boolean(e.saved_text)),'text count');
        if(text.length){require(text[0].textContent===e.saved_text,'saved text');counts.text++}
        const images=pair.querySelectorAll('.savedOutput img');
        require(images.length===Number(!!e.saved_plot),'plot count');
        if(images.length){
          const path=e.saved_plot.endsWith('clustering-grid.svg')?'sample_data/population_plots/clustering-preview.png':e.saved_plot;
          require(images[0].getAttribute('src')===path,'plot source');
          images[0].loading='eager'; await images[0].decode();counts.plots++;
        }
        const tables=panel.querySelectorAll('.duckResult table');
        require(tables.length===Number(!!e.saved_rows),'table count');
        if(e.saved_rows){
          const keys=Object.keys(e.saved_rows[0]);
          const wanted=[keys,...e.saved_rows.slice(0,100).map(row=>keys.map(key=>
            key==='average_age' && typeof row[key]==='number'?row[key].toFixed(2):String(row[key]??'NULL')))];
          const actual=[...tables[0].rows].map(row=>[...row.cells].map(cell=>cell.textContent));
          require(JSON.stringify(actual)===JSON.stringify(wanted),'saved cells'); counts.tables++;
        }
        if(!e.action)continue;
        counts.actions++;
        const a=e.action, links=[];
        let preview;
        for(let n=pair.nextElementSibling;n && !n.matches('.snippetPair,.atlasSplit');n=n.nextElementSibling){
          if(n.matches('.fixedPreview'))preview=n;
          links.push(...n.querySelectorAll('a'));
        }
        const link=links.find(l=>l.getAttribute('href')===a.destination);
        require(link,'action destination');
        if(a.mode==='example') require(document.getElementById(a.destination.slice(1)),'target');
        if(a.mode!=='embed'){require(link.textContent===a.label,'action label');continue}
        const frame=preview?.querySelector('iframe');
        require(frame?.title && frame.dataset.preview===a.destination && !frame.hasAttribute('src'),'lazy preview');
        require(preview.querySelector('summary').textContent===a.label && link.target==='_blank','disclosure');
        if(e.git_lab){
          require(text.length && preview.matches('.gitPreview') && a.destination.endsWith('#'+e.id),'Git pairing');
          require(!pair.querySelector('.runLocal,.runDuck') && pair.querySelector('.runGit') && box.querySelector('pre code').textContent===e.git_lab.commands,'restricted Git command editor');
          const toggle=open=>new Promise((resolve,reject)=>{
            const timer=setTimeout(()=>reject(Error(e.id+' toggle timeout')),5000);
            preview.addEventListener('toggle',()=>{clearTimeout(timer);resolve()},{once:true});
            preview.open=open;
          });
          await toggle(true);
          require(frame.getAttribute('src')===a.destination,'frame activation');
          await toggle(false);
          require(!frame.hasAttribute('src'),'frame cleanup'); counts.git++;
        }
      }
      return counts;
    }""",checks)
    print(len(groups), "groups,", len(items), "examples", counts)
    page.close()


class Quiet(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript", ".js": "text/javascript", ".wasm": "application/wasm"}
    def copyfile(self, source, outputfile):
        # Closing a lazy iframe cancels pending HTTP transfers.
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            return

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
        const topic="Fixture"+k; section.setAttribute("aria-label", topic);
        section.innerHTML = '<div class="snippet"><div class="codehead"><b></b><button class="copycode">Copy</button></div><pre><code></code></pre></div>';
        section.firstChild.dataset.browserRunnable = String(entry.browser_runnable);
        section.querySelector("b").textContent = entry.title + " · " + (entry.dialect || entry.language);
        section.querySelector("button").dataset.code = k;
        section.querySelector("code").textContent = entry.code;
        root.append(section);
        if (entry.dialect==="SQLite") {
          sqlResults[topic+"\\0"+entry.title]={source:entry.code, code:entry.code,
            setup:entry.setup?.trim()?entry.setup:undefined, database:entry.database,tables:entry.testTables};
        }
        if (cached) results[topic+"\\0" + entry.title] = {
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
          // The packaged host fixture has a narrow allowlist. It must not
          // bypass that check for nested weather paths. Their actual cells
          // are verified in the reader and independently against SQLite.
          if(entry.database==='sample_data/weather/weather.sqlite'){
            if(!panel.textContent.includes('does not match the pre-rendered example') ||
                panel.querySelector('table') || box.querySelector('.atlas-code-editor'))
              throw Error(entry.id+' unexpected database activation');
            continue;
          }
          const values=[...panel.querySelectorAll('tbody tr')].map(tr=>[...tr.cells].map(td=>td.textContent));
          if(JSON.stringify(values)!==JSON.stringify(entry.testTables[0].values.map(row=>row.map(String)))) throw Error(entry.title+' '+panel.textContent.slice(0,120));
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
    print(result, "controller cases verified (including database guards)", "cache" if cached else "fallback")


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
    chapters = list(records(json.loads((ROOT / "infographics.json").read_text(encoding="utf-8"))))
    # This fixture implements Python and SQLite. Shell listings and other
    # languages are verified against the actual reader above.
    entries = [dict(e) for c in chapters for e in c["examples"] if
               (e["language"] == "Python" and (e.get("saved_plot") or e.get("saved_text")))
               or (e.get("dialect") == "SQLite" and e.get("saved_rows"))]
    # Exercise the controller with a supported packaged SQLite input. Nested
    # weather inputs use the real reader and direct database comparison.
    sample, = [e for c in chapters for e in c["examples"] if e["id"] == "lu-browser-analytics-1"]
    entries.append(dict(sample, saved_rows=[dict(municipality="Contern", residents=5006, gain=290, pct=6.15)]))
    import sqlite3
    for entry in entries:
        if entry.get("dialect")=="SQLite":
            db=sqlite3.connect((ROOT/entry["database"]).as_uri()+"?mode=ro",uri=True)
            result=db.execute(entry["code"])
            rows=result.fetchall()
            assert [col[0] for col in result.description] == list(entry["saved_rows"][0])
            assert rows == [tuple(row.values()) for row in entry["saved_rows"]], entry["id"]
            entry["testTables"]=[dict(columns=[col[0] for col in result.description],values=rows)]
            db.close()
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=ROOT))
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as runtime:
            browser = runtime.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
            check_reader(browser, f"http://127.0.0.1:{server.server_port}", chapters)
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
