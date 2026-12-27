"""Generate both code browsers from their real report inputs."""

import ast
import html
import json
import re
import subprocess
import sys
from pathlib import Path
from string import Template

from pygments import highlight
from pygments.formatters import HtmlFormatter
from pygments.lexers import (
    CssLexer,
    HtmlLexer,
    JavascriptLexer,
    JsonLexer,
    MarkdownLexer,
    PythonLexer,
)

root = Path(__file__).resolve().parent
src = root / "source"
preview = Template((src / "preview.html").read_text(encoding="utf-8"))
formatter = HtmlFormatter(nowrap=True, style="friendly")
lexers = {
    ".css": CssLexer,
    ".html": HtmlLexer,
    ".js": JavascriptLexer,
    ".json": JsonLexer,
    ".qmd": MarkdownLexer,
    ".py": PythonLexer,
}


def text(file):
    return file.read_text(encoding="utf-8")


def save(file, content):
    file.write_text(content, encoding="utf-8")


def lesson_bundle(folder, examples):
    """Keep downloads and editable previews identical to the real code."""
    # Inline for file:// operation. The frame keeps an opaque sandbox origin.
    frame = Template(text(src / "preview-frame.html"))
    examples["previewFrame"] = frame.substitute(worker=text(src / "preview-worker.js"))
    code = json.dumps(examples, ensure_ascii=False, indent=2)
    save(folder / "source/lessons.js", "const lessons = " + code + ";\n")


def render(folder, source):
    file = folder / source
    original = text(file)
    if file.name == "rows.json":
        original = json.dumps(json.loads(original), ensure_ascii=False, indent=2)
    lexer = lexers[file.suffix](stripnl=False, ensurenl=False)
    code = highlight(original, lexer, formatter)
    if file.name == "indicators.py":
        # Anchor the actual assignments, independent of comments and translation.
        assignments = {
            target.id: node.lineno - 1
            for node in ast.parse(original).body
            if isinstance(node, ast.Assign)
            for target in node.targets
            if isinstance(target, ast.Name)
        }
        lines = code.splitlines(keepends=True)
        for key, anchor in [("reports", "rank"), ("places", "place")]:
            line = assignments[key]
            lines[line] = f'<span id="{anchor}"></span>' + lines[line]
        code = "".join(lines)
    # Any text change introduced by highlighting must fail the build.
    assert html.unescape(re.sub(r"<[^>]+>", "", code)).strip() == original.strip(), source
    result = preview.substitute(
        title=source,
        source=code,
        stylesheet="source.css" if folder == root else "../../source/source.css",
    )
    save(folder / "source" / (file.name + ".html"), result)


files = ["load-js.js", "load-parquet.js", "filter.js", "measure.js", "rank.js"]
examples = {name: text(src / name) for name in files}
examples.update(
    {name: text(root / name) for name in ["calculate.js", "query.js"]}
)
# These defaults are replaced by the current queries after the report is ready.
for name in ["rankSQL", "trendSQL", "leadersSQL", "totalsSQL"]:
    sql = re.search(r"const\s+" + name + r"\s*=\s*`([^`]+)`", examples["calculate.js"])[1]
    for key, value in [
        ("group", ""),
        ("filter", ""),
        ("year", "2026"),
        ("k", "gain"),
        ("direction", "DESC"),
    ]:
        sql = sql.replace("${" + key + "}", value)
    assert "${" not in sql
    examples[name] = sql + ";"
lesson_bundle(root, examples)
# The share-card generator still reads these counts under file://.
save(src / "rows.js", "window.lessonRows=" + text(root / "data/rows.json") + ";")

ds = root / "ds"
ds_files = [
    "read-json.js", "read-parquet.js", "score.js", "alerts.js",
    "profiles.js", "residuals.js", "queries.js", "engine.js",
]
models = {name: text(ds / name) for name in ds_files}
models["query.js"] = text(root / "query.js")
lesson_bundle(ds, models)
for folder, specific in [
    (root, [
        "quarto_metrics.py", "indicators.py", "municipalities.json", "data/rows.json",
        "density-view.html", "density-view.css", "density-view.js",
    ]),
    (ds, ["evaluation.py", "summary.json"]),
]:
    for filename in [
        "present.qmd",
        "present.css",
        "present.js",
        "publish.py",
        "panel.html",
        *specific,
    ]:
        render(folder, filename)
subprocess.run([sys.executable, "-B", str(root / "build-sections.py")], check=True)
print("Verified all JavaScript and Quarto file previews.")
