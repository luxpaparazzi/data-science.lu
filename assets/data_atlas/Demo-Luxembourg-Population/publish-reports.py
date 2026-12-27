"""Attach one shared dashboard to each of the eight non-notebook reports.

Run after the four base publications and after refreshing the density facts.
A repeat build replaces the dashboard without modifying the report scripts.
"""

import base64
import json
import re
from pathlib import Path
from string import Template

from density import reconcile
from quarto_metrics import map_results
from report_checks import check_all

root = Path(__file__).resolve().parent


def text(name):
    return (root / name).read_text(encoding="utf-8")


def load(name):
    return json.loads(text(name))


def publish_all(rows, areas, measurements, reference):
    """Use one audited data set for both demonstrations."""
    years = range(2011, 2027)
    for row in rows:
        code = row["code"]
        row["area"] = areas[code]
        row["check"] = [reference[code, year] for year in years]

    models = load("ds/summary.json")["models"]
    results = load("ds/backtest.json")
    model_labels = {m["key"]: m["label"] for m in models}
    predictions = {}
    risk = {}
    for year in range(2024, 2027):
        cases = [row for row in results if row["year"] == year]
        assert len(cases) == 100
        predictions[year] = {
            r["code"]: {key: r[key] for key in model_labels} for r in cases
        }
        risk[year] = {r["code"]: r["declineProbability"] for r in cases}

    geometry = load("data/map.json")
    shared = dict(
        rows=rows,
        paths=geometry["paths"],
        mapWidth=geometry["width"],
        viewHTML=text("density-view.html"),
        viewCSS=text("density-view.css"),
        frameCSS=text("dashboard-frame.css"),
    )

    forecasts = dict(
        models=model_labels,
        predictions=predictions,
        risk=risk,
        analysis=load("ds/density_results.json"),
        scores={m["key"]: m["test"] for m in models},
    )
    proposed = {}
    for folder in [root, root / "ds"]:
        for mode in ("present", "compare-js", "compare-parquet", "explore"):
            page = folder / f"{mode}.html"
            proposed[page] = render(page, shared, measurements, forecasts)
    check_all(proposed)
    for page, content in proposed.items():
        page.write_text(content, encoding="utf-8")
    print("Refreshed eight demo reports.")


panel = Template(text("source/density-panel.html").strip())
script = text("density-view.js")


def render(page, shared, measurements, forecasts):
    folder, mode = page.parent, page.stem
    rows = shared["rows"]
    years = range(2011, 2027)
    ds = folder.name == "ds"
    source = page.read_text(encoding="utf-8")
    source = re.sub(
        r"<!-- density:start -->.*?<!-- density:end -->", "", source, flags=re.S
    )
    payload = dict(shared, mode=mode, ds=ds)
    if mode == "present":
        payload["python"] = text("density.py").split("if __name__")[0]
        if ds:
            payload["analysisSource"] = text("ds/density_analysis.py")
        payload["rows"] = [
            dict(r, d=[measurements[r["code"], year] for year in years]) for r in rows
        ]
    if mode == "compare-parquet":
        raw = (root / "data/density/facts.parquet").read_bytes()
        payload["parquet"] = base64.b64encode(raw).decode("ascii")
    if mode == "explore":
        payload["sql"] = (folder / "source/density.sql").read_text(encoding="utf-8")
    if ds:
        payload.update(forecasts)
    if mode == "explore":
        # DuckDB supplies observations and forecasts. Keep only the map lookup.
        payload["rows"] = [
            {k: row[k] for k in ("code", "municipality", "canton", "area", "check")}
            for row in rows
        ]
        if ds:
            for field in ("risk", "predictions"):
                payload[field] = {year: {} for year in range(2024, 2027)}
    if mode == "present":
        payload["published"] = map_results(payload)
        payload["mapSource"] = text("quarto_metrics.py")
    encoded = json.dumps(
        payload, ensure_ascii=False, allow_nan=False, separators=(",", ":")
    ).replace("<", r"\u003c")
    widget = panel.substitute(payload=encoded, js=script)
    tag = "</body>" if "</body>" in source else "</html>"
    pos = source.rfind(tag)
    if pos < 0:
        pos = len(source)
    return source[:pos] + widget + source[pos:]


if __name__ == "__main__":
    publish_all(*reconcile(root / "data"))
