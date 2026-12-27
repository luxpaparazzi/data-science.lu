"""Bundle both offline dashboards with the exact lessons shown by the demo."""

from pathlib import Path
import base64

src = Path(__file__).parent
root = src.parent
template = (src / "compare.html").read_text()
styles = (src / "compare.css").read_text()
template = template.replace("<!-- STYLES -->", "<style>" + styles + "</style>")
shared = "\n".join(
    (src / f).read_text() for f in ("measure.js", "filter.js", "rank.js", "compare.js")
)
for name in ["js", "parquet"]:
    reader = ""
    if name == "js":
        snapshot = (root / "data/rows.json").read_text().replace("<", r"\u003c")
    else:
        snapshot = base64.b64encode(
            (root / "data/population.parquet").read_bytes()
        ).decode()
        reader = (
            "/*"
            + (root / "vendor/hyparquet-LICENSE.txt").read_text()
            + "*/\n"
            + (root / "vendor/reader.js").read_text()
            + ";\n"
        )
    code = (src / ("load-" + name + ".js")).read_text() + "\n" + shared.replace("INPUT_FORMAT", name)
    bundle = (
        '<script type="application/octet-stream" id="snapshot">'
        + snapshot
        + "</script><script>"
        + reader
        + code
        + "</script>"
    )
    assert "<!-- BUNDLE -->" in template
    (root / ("compare-" + name + ".html")).write_text(
        template.replace("<!-- BUNDLE -->", bundle).replace(
            "Reading Parquet…", "Reading JSON…" if name == "js" else "Reading Parquet…"
        ).replace(
            "REPORT_FORMAT",
            {"js": "JavaScript · JSON", "parquet": "Parquet · Hyparquet"}[name],
        )
    )
