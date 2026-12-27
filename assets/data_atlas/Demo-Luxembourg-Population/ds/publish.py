"""Assemble the four reports from the same saved notebook outputs."""

from pathlib import Path
from string import Template
import base64, json

root = Path(__file__).resolve().parent


def text(name):
    return (root / name).read_text(encoding="utf-8")


def panel(mode, inputs, summary, tables=None):
    layout = Template(text("../source/report.html"))
    engine = text("source/engine-control.html") if mode == "sql" else ""
    markup = Template(text("panel.html")).substitute(mode=mode, engine=engine)
    parts = []
    payload_tag = Template(text("../source/payload.html"))
    data = [("summary", summary), ("geometry", json.loads(text("../data/map.json")))]
    if mode == "present":
        if tables is None:
            raise ValueError("The Quarto report requires Python results")
        data.append(("published", tables))
    if mode == "sql":
        # Populate the shared place selector without a second prediction file.
        directory = [
            {"code": row["code"], "municipality": row["municipality"]}
            for row in inputs[0]
        ]
        data.append(("directory", directory))
        parts.append('<script src="../fixed-queries.js"></script>')
    else:
        data.extend(zip(["places", "backtest"], inputs))
    for key, value in data:
        if mode == "parquet" and key in ("places", "backtest"):
            payload = base64.b64encode((root / (key + ".parquet")).read_bytes()).decode()
            mime = "application/octet-stream"
        else:
            payload = json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace(
                "<", r"\u003c"
            )
            mime = "application/json"
        parts.append(payload_tag.substitute(mime=mime, key=key, payload=payload))
    reader = "read-parquet.js" if mode == "parquet" else "read-json.js"
    if mode == "sql":
        scripts = ["queries.js", "engine.js"]
    elif mode == "present":
        scripts = [reader]
    else:
        scripts = [reader, "score.js", "alerts.js", "profiles.js", "residuals.js"]
    scripts.append("present.js")
    code = "\n".join(text(name) for name in scripts)
    if mode == "parquet":
        licence = text("../vendor/hyparquet-LICENSE.txt")
        code = "/*" + licence + "*/\n" + text("../vendor/reader.js") + ";\n" + code
    return layout.substitute(
        css=text("present.css"), markup=markup, data="\n".join(parts), js=code
    )


def page(content):
    document = Template(text("../source/page.html"))
    return document.substitute(title="Machine Learning & Forecasting", content=content)


if __name__ == "__main__":
    import os, re, io, contextlib

    os.chdir(root)
    inputs = [json.loads(text(name + ".json")) for name in ["places", "backtest"]]
    summary = json.loads(text("summary.json"))
    for mode, name in [
        ("js", "compare-js"),
        ("parquet", "compare-parquet"),
        ("sql", "explore"),
    ]:
        (root / (name + ".html")).write_text(
            page(panel(mode, inputs, summary)), encoding="utf-8"
        )
    # Portable publisher for environments without a Quarto CLI. The exact
    # output: asis cell emits the entire report, including charts and style.
    cells = re.findall(r"```\{python\}\n(.*?)```", text("present.qmd"), re.S)
    assert len(cells) == 1, "The publication needs exactly one Python cell"
    result = io.StringIO()
    with contextlib.redirect_stdout(result):
        exec(compile(cells[0], "present.qmd", "exec"), {})
    # The portable HTML writer receives the same raw fragment as Pandoc.
    lines = result.getvalue().splitlines(keepends=True)
    assert lines[0].strip() == "~~~{=html}" and lines[-1].strip() == "~~~"
    fragment = "".join(lines[1:-1])
    (root / "present.html").write_text(page(fragment), encoding="utf-8")
    # Use one preview builder for both teaching workflows.
    import subprocess, sys

    subprocess.run([sys.executable, "-B", str(root.parent / "build-source.py")], check=True)
