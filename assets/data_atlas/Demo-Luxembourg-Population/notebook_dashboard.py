"""Build the last notebook output from the computed rows, maps and forecasts."""

import html
import json
from pathlib import Path

from notebook_views import render


def build_dashboard(
    panel,
    areas,
    actual,
    reference,
    paths,
    *,
    forecasts=None,
    methods=None,
    analysis=None,
    standalone=True
):
    base = Path(__file__).resolve().parent
    years = range(2011, 2027)
    rows = []
    for row in panel:
        code = row["code"]
        rows.append(
            dict(
                row,
                area=areas[code],
                d=[actual[code, y] for y in years],
                check=[reference[code, y] for y in years],
            )
        )
    assert len(rows) == 100 and {r["code"] for r in rows} == set(paths)
    data = dict(
        mode="analyse",
        ds=forecasts is not None,
        rows=rows,
        paths=paths,
        standalone=standalone,
        python=(base / "density.py")
        .read_text(encoding="utf-8")
        .split("if __name__")[0],
    )
    if forecasts is not None:
        models = {m["key"]: m["label"] for m in methods}
        predictions, risk = {}, {}
        for year in (2024, 2025, 2026):
            cases = [r for r in forecasts if r["year"] == year]
            assert len(cases) == 100 and {r["code"] for r in cases} == set(paths)
            predictions[year] = {r["code"]: {k: r[k] for k in models} for r in cases}
            risk[year] = {r["code"]: r["declineProbability"] for r in cases}
        data.update(
            models=models,
            predictions=predictions,
            analysis=analysis,
            risk=risk,
            scores={m["key"]: m["test"] for m in methods},
        )
        data["python"] += "\n" + (base / "ds/density_analysis.py").read_text(
            encoding="utf-8"
        )
    # Embed the independent sources only when exporting the portable result.
    data["viewHTML"] = (base / "density-view.html").read_text(encoding="utf-8")
    data["viewCSS"] = (base / "density-view.css").read_text(encoding="utf-8")
    payload = json.dumps(data, allow_nan=False, separators=(",", ":")).replace(
        "<", r"\u003c"
    )
    script = (base / "density-view.js").read_text(encoding="utf-8")
    return render("dashboard.html", payload=payload, javascript=script)


def show_dashboard(graphic):
    """Save a portable copy for front ends that disable interactive HTML."""
    from IPython.display import HTML, display

    document = render("document.html", graphic=graphic)
    Path("population-dashboard.html").write_text(document, encoding="utf-8")
    display(HTML(render("frame.html", document=html.escape(document, quote=True))))
