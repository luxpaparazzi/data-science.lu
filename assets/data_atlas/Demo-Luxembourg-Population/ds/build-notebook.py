"""Run our own annotated Python source and publish the Jupyter and offline views.

Run from this directory after refreshing the BI handoff. No kernel server is
needed. The saved output is produced by executing each Python block in order.
"""
from pathlib import Path
from html import escape
from contextlib import redirect_stdout
import io, json, os, re, base64, sys

os.chdir(Path(__file__).resolve().parent)
os.environ["MPLBACKEND"] = "Agg"
os.environ["OMP_NUM_THREADS"] = "1"
os.environ["OPENBLAS_NUM_THREADS"] = "1"
import matplotlib.pyplot as plt
from pygments import highlight
from pygments.lexers import PythonLexer
from pygments.formatters import HtmlFormatter

source = Path("analyse.py").read_text(encoding="utf-8")
blocks = re.split(r"^# %%([^\n]*)\n", source, flags=re.M)
cells, parts, namespace = [], [], {"__name__": "__main__"}
lexer = PythonLexer()
formatter = HtmlFormatter(nowrap=True, style="friendly")

def prose(text):
    """Render the links, headings and inline emphasis used in our own notes."""
    for line in text.splitlines():
        if not line:
            continue
        tag = "h1" if line.startswith("# ") else "h3" if line.startswith("### ") else "p"
        clean = escape(line.lstrip("# "))
        clean = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", clean)
        clean = re.sub(r"\[(.+?)\]\((https://[^)]+)\)",
                       r'<a target="_blank" rel="noopener" href="\2">\1</a>', clean)
        anchor = ' id="step-' + clean[:2] + '"' if tag == "h3" else ""
        parts.append(f"<{tag}{anchor}>{clean}</{tag}>")

def flush():
    text = stream.getvalue()
    if not text:
        return
    outputs.append({"output_type": "stream", "name": "stdout", "text": text})
    pre = '<pre class="output" tabindex="0">' + escape(text.rstrip()) + '</pre>'
    if len(text.splitlines()) > 75:
        pre = ('<details><summary>View all 100 municipal forecasts and errors</summary>' +
               pre + '</details>')
    parts.append(pre)
    stream.seek(0)
    stream.truncate()

captions = iter([
    "Starting size correlates with the number of additional residents, with almost no linear relationship to percentage growth.",
    "Municipalities in the three growth profiles overlap in the first two principal components.",
    "The three-year average has the smallest test error among the seven forecasts.",
])
def show():
    flush()
    figure = io.BytesIO()
    plt.gcf().savefig(figure, format="png", dpi=145)
    plt.close()
    alt = next(captions)
    data = base64.b64encode(figure.getvalue()).decode()
    outputs.append({"output_type": "display_data", "metadata": {},
                    "data": {"text/plain": alt, "image/png": data}})
    parts.append(f'<img src="data:image/png;base64,{data}" alt="{escape(alt)}">')

# Capture the same small, accessible HTML tables Jupyter would display.
import IPython.display
def capture_table(view):
    flush()
    outputs.append({"output_type": "display_data", "metadata": {},
                    "data": {"text/html": view.data, "text/plain": "Open the table in a trusted notebook."}})
    parts.append(view.data)

IPython.display.display = capture_table
plt.show = show
execution = 0
for i in range(1, len(blocks), 2):
    kind, body = blocks[i:i+2]
    markdown = "markdown" in kind
    if markdown:
        body = "\n".join(line.removeprefix("#").removeprefix(" ") for line in body.splitlines())
    cell = {"cell_type": "markdown" if markdown else "code",
            "source": body.rstrip().splitlines(keepends=True),
            "metadata": {}, "id": f"ds-{len(cells)+1:02d}"}
    cells.append(cell)
    if markdown:
        prose(body)
        continue
    execution += 1
    stream, outputs = io.StringIO(), []
    code = highlight(body, lexer, formatter)
    parts.append(f'<div class="input"><span>In [{execution}]</span><pre tabindex="0"><code>{code}</code></pre></div>')
    with redirect_stdout(stream):
        exec(compile(body, f"analyse.py · cell {execution}", "exec"), namespace)
    flush()
    cell.update(execution_count=execution, outputs=outputs)

notebook = {
    "cells": cells, "nbformat": 4, "nbformat_minor": 5,
    "metadata": {
        "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
        "language_info": {"name": "python", "version": sys.version.split()[0]},
    },
}
Path("analyse.ipynb").write_text(json.dumps(notebook, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

head = """<!doctype html><html lang="en-GB"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Luxembourg Population (DS/ML) · Saved notebook</title>
<meta name="robots" content="noindex,follow">
<style>
*{box-sizing:border-box}
body{margin:0;color:#16364c;font:16px/1.53 system-ui,sans-serif}
main{max-width:1000px;padding:20px clamp(14px,4vw,36px) 48px;margin:auto}
h1,h3{line-height:1.25;letter-spacing:-.03em;color:#103249}
h1{font-size:clamp(24px,4vw,32px);margin:0 0 12px}
h3{font-size:clamp(19px,3vw,23px);border-top:1px solid #c8d6dd;padding-top:22px;margin:32px 0 12px}
p{margin:10px 0;max-width:87ch}
a{color:#006e79;text-underline-offset:3px}
pre{margin:0;max-width:100%;overflow:auto;font:14px/1.55 ui-monospace,Consolas,monospace;tab-size:4}
.input{background:#f5f8fa;border:1px solid #deeaee;border-radius:6px;margin:14px 0}
.input span:first-child:not(code *){display:block;color:#315b79;font:600 13px ui-monospace,monospace;padding:10px 14px 0}
.input pre{padding:10px 14px}
.input code{font:inherit}
.output{padding:8px 14px;border-left:3px solid #20ab9c;margin:12px 0}
img{display:block;max-width:100%;height:auto;margin:20px auto}
table{font:14px/1.5 system-ui,sans-serif;white-space:nowrap;border-collapse:collapse}
th,td{text-align:right;padding:5px 9px;border-bottom:1px solid #dfeaed}
th:first-child,td:first-child{position:sticky;left:0;background:#f2f7fa;text-align:left}
th{position:sticky;top:0;background:#e6eff3;color:#12374b}
th:first-child{z-index:2}
summary{font-weight:600;cursor:pointer;color:#006e79;padding:6px 0}
:focus-visible{outline:2px solid #005e7d;outline-offset:2px}
@media(max-width:600px){pre{font-size:13px}.input pre{padding:8px 10px}.output{padding:6px 8px}}
"""
Path("analyse.html").write_text(head + formatter.get_style_defs(".input") +
    "</style></head><body><main>" + "\n".join(parts) + "</main>" + '<script id="offline-step">\nif (location.protocol===\'file:\') {\n  const jump=()=>{ const n=Number(new URLSearchParams(location.hash.slice(1)).get(\'exercise\'));\n    const headings=[...document.querySelectorAll(\'h3\')].filter(el=>/^\\d{2}\\s*·/.test(el.textContent.trim()));\n    if (Number.isInteger(n) && n>0 && n<=headings.length)headings[n-1].scrollIntoView();\n  };\n  addEventListener(\'load\',jump); addEventListener(\'hashchange\',jump);\n}\n</script>' + "</body></html>\n", encoding="utf-8")
for filename in ["places", "backtest"]:
    original = json.loads(Path(filename + ".json").read_text(encoding="utf-8"))
    via_parquet = namespace["pd"].read_parquet(filename + ".parquet").to_dict("records")
    assert original == via_parquet
print(f"Published {execution} executed cells and verified both JSON/Parquet pairs.")
