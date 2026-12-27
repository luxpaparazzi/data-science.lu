"""Publish the BI report directly from its single Quarto Python cell.

A native Quarto render also works. This portable path runs the same cell
without needing a Jupyter server or a Quarto installation.
"""

import argparse
import contextlib
import io
import os
from pathlib import Path
import re
from string import Template
import subprocess
import sys

options = argparse.ArgumentParser(description=__doc__)
options.add_argument(
    "--skip-previews",
    action="store_true",
    help="Let ds/publish.py refresh both sets of previews later in the same build.",
)
args = options.parse_args()
root = Path(__file__).resolve().parent
os.chdir(root)
document = Path("present.qmd").read_text(encoding="utf-8")
cells = re.findall(r"```\{python\}\n(.*?)```", document, re.S)
assert len(cells) == 1
result = io.StringIO()
with contextlib.redirect_stdout(result):
    exec(compile(cells[0], "present.qmd", "exec"), {})
template = Template(Path("source/page.html").read_text(encoding="utf-8"))
# The portable HTML writer receives the same raw fragment as Pandoc.
lines = result.getvalue().splitlines(keepends=True)
assert lines[0].strip() == "~~~{=html}" and lines[-1].strip() == "~~~"
fragment = "".join(lines[1:-1])
page = template.substitute(title="Interactive Dashboards & Reporting", content=fragment)
Path("present.html").write_text(page, encoding="utf-8")
if not args.skip_previews:
    subprocess.run([sys.executable, "-B", "build-source.py"], check=True)
