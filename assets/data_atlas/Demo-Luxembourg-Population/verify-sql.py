"""Check both published SQL children in Chromium. No public host is involved.

Install Playwright and its Chromium build or set CHROMIUM_PATH to an installed
Chromium executable. Run python -B verify-sql.py after rebuilding the reports.
"""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from math import isclose
import os
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def count_queries(route):
    # Instrument the browser response only, after the promise cache.
    javascript = (ROOT / "query.js").read_text(encoding="utf-8")
    line = "const table = await con.query(sql);"
    assert javascript.count(line) == 1
    code = javascript.replace(line, "window.executed.push(sql); " + line)
    route.fulfill(content_type="text/javascript", body=code)


def take_queries(page, expected):
    queries = page.evaluate("window.executed.splice(0)")
    assert len(queries) == expected, queries
    return queries


def check_examples(page, ds):
    expected = {"errors": 1, "alerts": 1} if ds else {"history": 3, "ranking": 3}
    for key, count in expected.items():
        rows = page.evaluate(
            """async key => {
              const results = await Promise.all([runDemoPair(key), runDemoPair(key)]);
              if (results[0] !== results[1]) throw Error('Repeated example query');
              return JSON.parse(JSON.stringify(results[0],
                (_, v) => typeof v === 'bigint' ? Number(v) : v));
            }""",
            key,
        )
        assert len(rows) == count
        sql, = take_queries(page, 1)
        source = ROOT / ("ds" if ds else "") / "source" / (key + ".sql")
        assert sql.strip() == source.read_text(encoding="utf-8").strip()
        if key == "errors":
            assert rows[0]["cases"] == 100 and round(rows[0]["mae"], 3) == 1.228
        if key == "alerts":
            matrix = page.evaluate("runLesson('classSQL').then(r => r[0])")
            assert rows[0]["cases"] == 300
            assert all(matrix[k] == rows[0][k] for k in ("tp", "fp", "tn", "fn"))
        if key == "history":
            assert [r["yr"] for r in rows] == [2024, 2025, 2026]
            assert rows[-1]["residents"] == 38275
        if key == "ranking":
            assert rows[0]["municipality"] == "Differdange"
    for key in ("SELECT 1", "__proto__", "constructor"):
        for call in ("runDemoPair", "runLesson"):
            assert page.evaluate(f"k => {call}(k).then(() => false, () => true)", key)
    take_queries(page, 0)


def check_bi(page, js):
    assert page.locator("#winnerRows tr").count() == 12
    assert page.locator("#map path").count() == 100
    cards = page.locator("#kpi").inner_text()
    assert all(value in cards for value in ("690,959", "+8,986", "+1.32%"))
    page.locator("#town").select_option("0204")
    page.wait_for_function("document.querySelector('#scope').textContent.includes('Esch-sur-Alzette')")
    take_queries(page, 3)  # Ranking, local history and canton totals.
    page.locator("#drill").click()
    page.wait_for_function("document.querySelector('#rows').children.length === 15")
    take_queries(page, 0)
    page.locator("#year").select_option("2012")
    page.wait_for_function("document.querySelector('#scope').textContent.includes('2012')")
    take_queries(page, 2)  # Ranking and canton winners.
    page.locator("#density-comparison #city").select_option("0101")
    page.wait_for_function("document.querySelector('#scope').textContent.includes('Dippach')")
    take_queries(page, 3)  # No intermediate national redraw.
    page.locator("#density-comparison #measure").select_option("density")
    take_queries(page, 0)
    js.wait_for_selector("#kpis article")
    for year in range(2012, 2027):
        ranked = page.evaluate(
            """async y => (await activateSQL())(buildQueries('', y, 'gain', '', false).rankSQL)""",
            year,
        )
        local = js.evaluate("y => comparePlaces(data, y)", year)
        expected = {p["code"]: p for p in local}
        assert len(expected) == len(ranked) == 100
        assert [r["code"] for r in ranked] == sorted(
            expected, key=lambda code: (-expected[code]["change"], code)
        )
        for row in ranked:
            ref = expected[row["code"]]
            assert row["pop"] == ref["pop"] and row["prior_pop"] == ref["prior"]
            assert row["gain"] == ref["change"]
            assert isclose(row["rate"], ref["growth"], abs_tol=1e-10)
    print("BI passed. All 1,500 annual changes, rates and ranking positions agree.")


def check_ds(page, js):
    assert page.locator("#profileMap path").count() == 100
    assert page.locator("#scores button").count() == 7
    assert "1.213" in page.locator("#scores button").first.inner_text()
    assert "1.243" in page.locator("#scores button").nth(1).inner_text()
    page.locator("#analysisChoice").select_option("risk")
    page.locator("#cutoff").fill("40")
    page.wait_for_function("document.querySelector('#cut').textContent === '40%'")
    assert "declineProbability" in take_queries(page, 1)[0]
    assert "—" in page.locator("#metrics").inner_text()
    page.locator("#cutoff").fill("15")
    page.wait_for_function("document.querySelector('#cut').textContent === '15%'")
    take_queries(page, 0)
    page.locator("#analysisChoice").select_option("forecast")
    page.locator("#period").select_option("2025")
    page.wait_for_function("document.querySelector('#focus').textContent.includes('2025')")
    take_queries(page, 2)
    page.locator("#scores [data-key=tree]").click()
    page.wait_for_selector('#scores [data-key=tree][aria-pressed=true]')
    take_queries(page, 1)
    js.wait_for_selector("#scores button")
    for period in ("test", "2024", "2025", "2026"):
        rows = page.evaluate(
            "async p => (await activateSQL())(queries('average', p, 0.15).scoreSQL)", period
        )
        assert len(rows) == 7
        for row in rows:
            key = row["method"]
            expected = js.evaluate("([k,p]) => score(cases,k,p)", [key, period])
            assert row["n"] == (300 if period == "test" else 100)
            assert isclose(row["mae"], expected, abs_tol=1e-10)
            if period == "test":
                continue
            errors = page.evaluate(
                "async ([k,p]) => (await activateSQL())(queries(k,p,0.15).errorSQL)",
                [key, period],
            )
            local = js.evaluate("([k,y]) => residuals(cases,k,y)", [key, int(period)])
            assert len(local) == len(errors) == 100
            for sql, ref in zip(errors, local):
                assert sql["code"] == ref["code"]
                assert isclose(sql["residual"], ref["residual"], abs_tol=1e-10)
    for cutoff in range(5, 91, 5):
        sql = page.evaluate(
            "async n => (await activateSQL())(queries('average','test',n/100).classSQL)",
            cutoff,
        )[0]
        counts = js.evaluate("n => classify(cases,n/100)", cutoff)
        assert all(sql[k] == value for k, value in counts.items())
    groups = js.evaluate("profiles(places)")
    for row in page.evaluate("runLesson('profileSQL')"):
        ref = next(g for g in groups if g["label"] == row["label"])
        for key in ("count", "mean", "volatility", "momentum"):
            assert isclose(row[key], ref[key], abs_tol=1e-10)
    print("DS/ML passed. All 28 scores, 2,100 residuals, 18 cutoffs and 3 profiles agree.")


def test(browser, url, ds):
    errors, requests = [], []
    path = "ds/" if ds else ""
    page = browser.new_page()
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: requests.append(r.url))
    page.route("**/query.js", count_queries)
    page.add_init_script("window.executed = []")
    for base in (ROOT.as_uri() + "/", url):
        page.goto(base + path + "explore.html")
        page.wait_for_function("typeof window.activateSQL === 'function'")
        assert page.locator("#firstView").is_visible() and page.locator("#saved-output").is_visible()
        assert not page.locator("#density-comparison").is_visible()
        assert page.locator("#activate").is_visible() == (base == url)
        assert not any("/vendor/" in r or r.endswith(("query.js", ".parquet", "rows.json"))
                       for r in requests)
        assert not page.evaluate("typeof score === 'function' || typeof localResult === 'function'")
    page.route("**/engine.json", lambda route: route.fulfill(status=503), times=1)
    page.locator("#activate").click()
    page.wait_for_function("document.querySelector('#activate').textContent === 'Retry SQL'")
    assert page.locator("#firstView").is_visible() and page.locator("#saved-output").is_visible()
    assert page.evaluate(
        "async () => { const a=activateSQL(), b=activateSQL(); await a; return a === b; }"
    )
    assert page.locator("#density-comparison").is_visible()
    assert not page.locator("#firstView").is_visible() and not page.locator("#saved-output").count()
    assert sum(r.endswith(".worker.js") for r in requests) == 1
    activation = take_queries(page, 6 if ds else 5)
    assert sum("municipal_facts" in sql for sql in activation) == 1
    check_examples(page, ds)
    js = browser.new_page()
    js.on("pageerror", lambda e: errors.append(str(e)))
    js.goto(url + path + "compare-js.html")
    (check_ds if ds else check_bi)(page, js)
    js.close()
    page.close()
    assert not errors, errors


def check_benchmark(browser, url):
    # Replacing tables between runs must never reuse a prior report result.
    page = browser.new_page()
    page.route("**/query.js", count_queries)
    page.add_init_script("window.executed = []")
    page.goto(url + "benchmark.html")
    report = page.evaluate(
        """async () => {
          const { measure } = await import('./measure.js');
          return measure([1000, 10000], () => {}, [1000, 10000]);
        }"""
    )
    assert len(report["cases"]) == 9
    # Two warmups per case and one CREATE per preparation.
    trials = sum(2 + len(case["times"]) for case in report["cases"])
    take_queries(page, trials + len(report["prep"]))
    page.close()
    print("Benchmark passed. All nine cases ran without the report cache.")


if __name__ == "__main__":
    handler = partial(Handler, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
        try:
            url = f"http://127.0.0.1:{server.server_port}/"
            for ds in (False, True):
                test(browser, url, ds)
            check_benchmark(browser, url)
        finally:
            browser.close()
            server.shutdown()
    print("Both SQL pages passed saved, opt-in, failed load, retry and query reuse checks.")
