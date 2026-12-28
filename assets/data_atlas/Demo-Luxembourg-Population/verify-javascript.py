"""Check both JavaScript methods after publication.

Run python -B verify-javascript.py with Node.js and Python Playwright installed.
Use CHROMIUM to point to a local Chromium executable if needed. No site changes.
"""

import functools
import http.server
import os
import re
from pathlib import Path
import subprocess
import threading
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
BI = {
    "measure": ["Esch-sur-Alzette", "37922", "38275", "+353", "0.93%"],
    "filter": ["0204", "Esch-sur-Alzette", "38275"],
    "rank": ["10 rows", "Differdange", "632"],
}
DS = {
    "score": ["2026", "100 forecasts", "1.228 percentage points"],
    "alerts": ["2024–26", "300 forecasts", "6 correct alerts", "16 false alarms",
               "39 missed declines", "239 correct non-alerts"],
    "residuals": ["0204", "2026", "Esch-sur-Alzette", "-0.653"],
    "profiles": ["3 rows", "Faster recent growth"],
}

# Observe each read before the report starts. Only the test browser records
# clipboard writes, leaving the operator's clipboard untouched.
PROBE = """
if (parent === window) {
  Object.defineProperty(navigator, 'clipboard', {
    value: {writeText: async text => { window.copied = text; }}
  });
  window.transfers = [];
  addEventListener('message', e => {
    if (e.data?.type === 'editor-data') window.transfers.push(e.data.format);
  });
} else {
  let read;
  window.decodes = [];
  Object.defineProperty(window, 'readRows', {
    get() { return read; },
    set(fn) {
      read = async opts => {
        const rows = await fn(opts);
        window.decodes.push(rows.length);
        return rows;
      };
    }
  });
}
"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def run(page, name):
    page.locator(f'#steps button[value="{name}.js"]').click()
    page.locator("#run").click()
    expect(page.locator("#run")).to_be_enabled()
    return page.locator("#out").inner_text()


def exported(page, name):
    """Run the copied example in a fresh process with no report globals."""
    assert not page.locator("#raw, #bar [download]").count()
    page.evaluate("window.copied = null")
    page.locator("#copyExample").click()
    page.wait_for_function("typeof window.copied === 'string' && window.copied.length > 0")
    source = page.evaluate("window.copied")
    assert page.locator("#edit").input_value().strip() in source
    result = subprocess.run(
        ["node", "--input-type=commonjs"], input=source, text=True,
        check=True, capture_output=True, timeout=10,
    )
    assert result.stdout.strip()
    return source


def isolation(page, ds, mode):
    """An edit affects its invocation and stays with that delivery method."""
    key = "residuals" if ds else "measure"
    other = "profiles" if ds else "rank"
    original = run(page, key)
    pristine = page.locator("#edit").input_value()
    target = "return rows.sort(largestFirst);" if ds else "return { pop, prior, change, growth };"
    replacement = "return [];" if ds else "return { pop: 42, prior, change, growth };"
    assert target in pristine
    page.locator("#edit").fill(pristine.replace(target, replacement))
    edited = run(page, key)
    assert ("No matching rows." if ds else "→ 42") in edited
    assert replacement in exported(page, key)
    if ds:
        assert "3 rows" in run(page, other)
    alternate = "js" if mode == "parquet" else "parquet"
    for method, expected in [(alternate, original), (mode, edited)]:
        page.evaluate("m => { location.hash = '#compare-' + m; }", method)
        if ds and method == alternate:
            page.locator(".reportGate").click()
        expect(page.locator("#result")).to_have_attribute(
            "src", re.compile(r"compare-" + method + r"\.html")
        )
        assert run(page, key) == expected
    run(page, other)
    page.locator("#edit").fill("throw Error('draft');")
    assert run(page, other) == "draft"
    page.locator("#resetEdit").click()
    assert run(page, key) == edited
    page.locator("#resetAll").click()
    assert run(page, key) == original
    expect(page.locator("#resetAll")).to_be_hidden()


def filters(page, frame, ds):
    """Change real report controls, including when the report pane is hidden."""
    key = "score" if ds else "measure"
    run(page, key)

    def change(field, value):
        frame.eval_on_selector("#" + field, """(el, value) => {
            el.value = value;
            el.dispatchEvent(new Event(el.oninput ? 'input' : 'change'));
        }""", value)
        expect(page.locator("#out")).to_be_hidden()

    if ds:
        change("period", "test")
        assert "300 forecasts" in run(page, "score")
        assert "2026" in run(page, "residuals")
        change("period", "2025")
        assert "2025" in run(page, "residuals")
        assert "300 forecasts" in run(page, "alerts")
        change("cutoff", "30")
        assert "30% threshold" in run(page, "alerts")
        change("cutoff", "15")
        assert "6 correct alerts" in run(page, "alerts")
        change("period", "2026")
        assert "100 forecasts" in run(page, "score")
    else:
        change("year", "2025")
        assert "→ 37922" in run(page, "measure")
        change("year", "2026")
        assert "→ 38275" in run(page, "measure")


def check(page, base, ds, mode):
    errors, requests = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda request: requests.append(urlsplit(request.url).path))
    page.add_init_script(PROBE)
    page.set_default_timeout(10000)
    demo = "luxembourg-population" + ("-ds-ml" if ds else "")
    params = "view=code&place=0204&year=2026&period=2026&cutoff=15&model=average"
    page.goto(f"{base}/demos/{demo}/index.html?{params}#compare-{mode}")
    if ds:
        assert not page.locator("#result").get_attribute("src")
        page.locator(".reportGate").click()
    files = {}
    for key, values in (DS if ds else BI).items():
        output = run(page, key)
        assert all(value in output for value in values), (key, output)
        inputs = page.locator("#exampleInputs").text_content()
        assert ("JSON" if mode == "js" else "Parquet") in inputs
        files[key] = exported(page, key)
    frame = page.locator("#result").element_handle().content_frame()
    filters(page, frame, ds)
    assert page.evaluate("window.transfers") == [mode]
    sizes = frame.evaluate("window.decodes")
    if mode == "parquet":
        # The shared density panel has its own 1,600-row input.
        assert sorted(n for n in sizes if n != 1600) == ([100, 500] if ds else [100])
    else:
        assert not sizes
    isolation(page, ds, mode)
    unexpected = [path for path in requests if path.endswith(
        ("/inputs.js", "/rows.js", "/rows.json", "/backtest.json", "/places.json")
    )]
    assert not unexpected, unexpected
    assert not errors, errors
    return files


def guards():
    source = (ROOT / "Demo-Luxembourg-Population/source/measure.js").read_text()
    subprocess.run(["node"], check=True, text=True, input=source + """
const assert = require('node:assert/strict');
assert.equal(measure([{y2025:0, y2026:5}], 2026).growth, null);
assert.equal(measure([{y2025:0, y2026:5}], 2026).change, 5);
for (const rows of [[], [{}], [{y2026:1}], [{y2025:-1,y2026:1}], [{y2025:1,y2026:NaN}]])
  assert.throws(() => measure(rows, 2026), /Unavailable/);
""")


def main():
    guards()
    handler = functools.partial(Quiet, directory=str(ROOT))
    with http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
            for base in (ROOT.as_uri(), f"http://127.0.0.1:{server.server_port}"):
                for ds in [False, True]:
                    files = []
                    for method in ["js", "parquet"]:
                        page = browser.new_page(viewport={"width": 1440, "height": 900})
                        files.append(check(page, base, ds, method))
                        page.close()
                    assert files[0] == files[1], "Different examples from JSON and Parquet"
                    print(urlsplit(base).scheme, "DS/ML" if ds else "BI", "passed")
            browser.close()
        server.shutdown()
    print("Verified 28 JavaScript runs and clipboard exports, data sources, input guards and resets.")


if __name__ == "__main__":
    main()
