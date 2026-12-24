"""Assemble the four reports from the same saved notebook outputs."""

from pathlib import Path
from string import Template
import base64, json

root = Path(__file__).resolve().parent


def text(name):
    return (root / name).read_text(encoding="utf-8")


def panel(mode, inputs, summary, tables=None):
    layout = Template(text("../source/report.html"))
    markup = text("panel.html").replace('id="lab"', f'id="lab" data-mode="{mode}"')
    parts = []
    payload_tag = Template(text("../source/payload.html"))
    data = [("summary", summary), ("geometry", json.loads(text("../data/map.json")))]
    if mode == "present":
        if tables is None:
            raise ValueError("The Quarto report requires Python results")
        data.append(("published", tables))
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
    scripts = [reader] if mode == "present" else [reader, "score.js", "profiles.js"]
    if mode == "sql":
        scripts.append("queries.js")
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
    return document.substitute(title="Luxembourg Population (DS/ML)", content=content)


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
    cell = re.search(r"```\{python\}\n(.*?)```", text("present.qmd"), re.S)[1]
    result = io.StringIO()
    with contextlib.redirect_stdout(result):
        exec(compile(cell, "present.qmd", "exec"), {})
    (root / "present.html").write_text(page(result.getvalue()), encoding="utf-8")
    src = root / "source"
    src.mkdir(exist_ok=True)
    (src / "inputs.js").write_text(
        "window.dsInputs = "
        + json.dumps(dict(places=inputs[0], cases=inputs[1]), ensure_ascii=False)
        + ";",
        encoding="utf-8",
    )
    # Use one preview builder for both teaching workflows.
    import subprocess, sys

    subprocess.run([sys.executable, "-B", str(root.parent / "build-source.py")], check=True)
