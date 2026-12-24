"""Synchronise the shared exercises, execute trusted project cells and export saved views.

Run from the demo folder with the same dependencies as the notebooks. The DS/ML
Python source contains all numbered steps, including the final dashboard.
"""

import ast
import base64
import contextlib
import io
import json
import os
from pathlib import Path
import re
import sys
from unittest.mock import patch

os.environ["MPLBACKEND"] = "Agg"
os.environ.setdefault("OMP_NUM_THREADS", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")

import IPython.display
import matplotlib.pyplot as plt
import mistune
import nbformat
from bs4 import BeautifulSoup
from jinja2 import Environment, FileSystemLoader, select_autoescape
from pygments import highlight
from pygments.formatters import HtmlFormatter
from pygments.lexers import PythonLexer, SqlLexer

ROOT = Path(__file__).resolve().parent
VIEWS = ROOT / "notebook-views"
FORMAT = HtmlFormatter(nowrap=True, style="friendly")
RENDER = Environment(
    loader=FileSystemLoader(VIEWS),
    autoescape=select_autoescape(),
    trim_blocks=True,
    lstrip_blocks=True,
)
SECTION = "# Calculation"


def objects(tree):
    if isinstance(tree, dict):
        yield tree
        for value in tree.values():
            yield from objects(value)
    elif isinstance(tree, list):
        for value in tree:
            yield from objects(value)


def project_examples(catalogue):
    examples = {
        entry["id"]: entry
        for entry in objects(catalogue)
        if "code" in entry and "id" in entry
    }
    for stage in catalogue["applied_project"]["stages"]:
        for target in stage["examples"]:
            yield target["subject"], examples[target["example"]]


def synchronise(book, entries):
    """Keep the original file order and all post-project exercises."""
    cells = book.cells
    inputs = [i for i, cell in enumerate(cells) if cell.cell_type == "code"]
    for number, (subject, example) in enumerate(entries, start=1):
        index = inputs[number]
        intro, cell, result = cells[index - 1 : index + 2]
        prefix = f"### {number:02} · "
        assert intro.source.startswith(prefix) and result.source.startswith(
            "**Interpretation"
        )
        url = f'https://www.data-science.lu/data-atlas/{subject}/#{example["id"]}'
        explanation = example["guide"].strip()
        # Keep the optional arithmetic guide stable across repeated publications.
        if len(entries) == 18:
            supplement = intro.metadata.get("calculation_note", "")
            if supplement and supplement not in explanation:
                explanation += "\n\n" + supplement
        intro.source = (
            f'{prefix}{example["title"]}\n\n{explanation}\n\n[Atlas exercise]({url})'
        )
        result.source = "**Interpretation** — " + example["interpretation"]
        setup = example["setup"].strip()
        teaching = example["code"].strip()
        cell.source = f"# Setup\n{setup}\n\n{SECTION}\n{teaching}"
        cell.metadata["atlas_example"] = example["id"]
        assert ast.dump(ast.parse(cell.source)) == ast.dump(
            ast.parse(setup + "\n" + teaching)
        )


def model_notebook(path):
    blocks = re.split(r"^# %%([^\n]*)\n", path.read_text(encoding="utf-8"), flags=re.M)
    book = nbformat.v4.new_notebook(
        metadata={
            "language_info": {"name": "python", "version": sys.version.split()[0]},
            "kernelspec": {
                "name": "python3",
                "language": "python",
                "display_name": "Python 3",
            },
        }
    )
    for position in range(1, len(blocks), 2):
        kind, text = blocks[position : position + 2]
        if "markdown" in kind:
            text = "\n".join(
                line.removeprefix("#").removeprefix(" ") for line in text.splitlines()
            )
            cell = nbformat.v4.new_markdown_cell(text.strip())
        else:
            cell = nbformat.v4.new_code_cell(text.strip())
        cell.id = f"ds-{len(book.cells)+1:02}"
        book.cells.append(cell)
    book.cells[-1].id = "density-dashboard"
    return book


def execute(book):
    """Execute the published Python in order in a new namespace. Capture charts and rich tables."""
    namespace = {"__name__": "__main__"}
    count = 0
    for index, cell in enumerate(book.cells):
        if cell.cell_type != "code":
            continue
        count += 1
        cell.execution_count = count
        cell.outputs = []
        stream = io.StringIO()

        def flush():
            if stream.tell():
                cell.outputs.append(
                    nbformat.v4.new_output(
                        "stream", name="stdout", text=stream.getvalue()
                    )
                )
                stream.seek(0)
                stream.truncate()

        def show(*args, **kwargs):
            flush()
            buf = io.BytesIO()
            plt.gcf().savefig(buf, format="png", dpi=135, bbox_inches="tight")
            plt.close()
            cell.outputs.append(
                nbformat.v4.new_output(
                    "display_data",
                    data={
                        "image/png": base64.b64encode(buf.getvalue()).decode("ascii"),
                        "text/plain": book.cells[index - 1]
                        .source.splitlines()[0]
                        .lstrip("# "),
                    },
                )
            )

        def display(*items, **kwargs):
            flush()
            for item in items:
                if isinstance(item, IPython.display.SVG):
                    mime, data = "image/svg+xml", item.data
                elif isinstance(item, IPython.display.HTML):
                    mime, data = "text/html", item.data
                elif hasattr(item, "to_html"):
                    mime, data = "text/html", item.to_html(border=0)
                elif type(item).__module__.startswith("ipywidgets"):
                    # The selector is active in a running kernel. Save the original static figure.
                    continue
                else:
                    mime, data = "text/plain", str(item)
                cell.outputs.append(
                    nbformat.v4.new_output("display_data", data={mime: data})
                )

        with contextlib.redirect_stdout(stream), patch.object(
            IPython.display, "display", display
        ), patch.object(plt, "show", show):
            exec(
                compile(cell.source, f"analyse.ipynb · In [{count}]", "exec"), namespace
            )
        flush()
        assert cell.outputs, f"No result in cell {count}"
    print(f"{Path.cwd().name}: {count} executed cells")


def check_dashboard_cells(cells, expected):
    """The two dashboard notebooks end in one generating cell. The lifecycle has none."""
    wanted = [len(cells) - 1] if expected else []
    marked, calls, displays = [], [], []
    for position, cell in enumerate(cells):
        if cell.get("id") == "density-dashboard":
            marked.append(position)
        if cell["cell_type"] != "code":
            continue
        tree = ast.parse("".join(cell["source"]))
        for call in ast.walk(tree):
            if (
                isinstance(call, ast.Call)
                and getattr(call.func, "id", "") == "show_dashboard"
            ):
                calls.append(position)
        for output in cell.get("outputs", []):
            markup = "".join(output.get("data", {}).get("text/html", ""))
            if "notebook-dashboard" in markup or "density-data" in markup:
                displays.append(position)
    if marked != wanted or calls != wanted or displays != wanted:
        raise ValueError("Missing, early or duplicate dashboard cell, call or output")


def dashboard_from_cell(cell, folder):
    """Use the executed cell as the source. The portable export is a cross-check."""
    outputs = cell.get("outputs", [])
    if len(outputs) != 1 or outputs[0]["output_type"] != "display_data":
        raise ValueError("Expected one display_data result in the final dashboard cell")
    markup = "".join(outputs[0]["data"].get("text/html", ""))
    # The HTML parser decodes srcdoc attributes once. The embedded document has
    # its own entities, which must survive without another unescape pass.
    frames = BeautifulSoup(markup, "html.parser").find_all("iframe")
    if len(frames) != 1 or not frames[0].get("srcdoc") or frames[0].has_attr("src"):
        raise ValueError("Expected exactly one self-contained notebook iframe")
    document = frames[0]["srcdoc"]
    portable = (folder / "population-dashboard.html").read_text(encoding="utf-8")
    if document != portable:
        raise ValueError("Portable dashboard differs from the executed notebook output")
    body = re.fullmatch(r".*?<body>(.*)</body>\s*</html>\s*", document, re.S)
    if not body or body[1].count('"standalone":true') != 1:
        raise ValueError("Missing or repeated standalone dashboard payload")
    return body[1].strip().replace('"standalone":true', '"standalone":false', 1)


def check_dashboard_page(page, markup, graphic):
    """Check that the chart follows the final visible code in its own output."""
    sections = page.select("main > section.input")
    if not sections:
        raise ValueError("No visible notebook inputs")
    for section in (sections[0], sections[-1]):
        code = section.select_one(":scope > pre > code")
        if not code or not code.get_text(strip=True):
            raise ValueError("Missing first or last visible code block")
        for node in [code, *code.parents]:
            hidden = re.search(
                r"display:\s*none|visibility:\s*hidden", node.get("style", ""), re.I
            )
            if (
                node.has_attr("hidden")
                or "hidden" in node.get("class", [])
                or hidden
                or node.get("aria-hidden") == "true"
                or (node.name == "details" and not node.has_attr("open"))
            ):
                raise ValueError("The first and last notebook inputs must be visible")

    anchors = page.select("#notebook-dashboard")
    payloads = page.select("#density-data")
    if graphic is None:
        if anchors or payloads:
            raise ValueError("Unexpected dashboard outside a generating notebook")
        return
    if len(anchors) != 1 or len(payloads) != 1 or markup.count(graphic) != 1:
        raise ValueError("Saved dashboard must match the single executed output")
    anchor = anchors[0]
    last = sections[-1]
    final_code = last.select_one(":scope > pre > code")
    if (
        anchor.parent is not last
        or anchor.find_previous_sibling() is not final_code.parent
        or "show_dashboard(graphic)" not in final_code.get_text()
        or anchor.find_next_sibling() is not payloads[0]
    ):
        raise ValueError(
            "Dashboard must directly follow the final input in its section"
        )
    scripts = page.find_all("script")
    if (
        len(scripts) != 2
        or scripts[0] is not payloads[0]
        or scripts[1].parent is not last
        or scripts[1].find_next_sibling() is not None
    ):
        raise ValueError("Unexpected script outside the final dashboard output")
    script = scripts[1].get_text()
    if "anchor.replaceChildren(host)" not in script or re.search(
        r"main (?:\.cell|h3)\b", script
    ):
        raise ValueError("Dashboard script must mount inside the final output")


def rendered_outputs(cell):
    if cell.id == "density-dashboard":
        yield {"type": "dashboard", "value": dashboard_from_cell(cell, Path.cwd())}
        return
    for output in cell.outputs:
        if output.output_type == "stream":
            yield {"type": "text", "value": output.text.rstrip()}
        elif "image/png" in output.data:
            yield {
                "type": "png",
                "value": output.data["image/png"],
                "caption": output.data["text/plain"],
            }
        elif "image/svg+xml" in output.data:
            yield {"type": "svg", "value": output.data["image/svg+xml"]}
        elif "text/html" in output.data:
            yield {"type": "html", "value": output.data["text/html"]}
        else:
            yield {"type": "text", "value": output.data["text/plain"]}


def split_setup(source):
    if source.startswith("# Setup\n"):
        setup, main = source.removeprefix("# Setup\n").split("\n" + SECTION + "\n", 1)
        return setup, main
    lines = source.splitlines()
    imports = []
    for statement in ast.parse(source).body:
        if not isinstance(statement, (ast.Import, ast.ImportFrom)):
            break
        imports.append(statement.end_lineno)
    if imports and imports[-1] < len(lines):
        return "\n".join(lines[: imports[-1]]), "\n".join(lines[imports[-1] :]).lstrip()
    return "", source


def render(book):
    expected = Path.cwd().name != "lifecycle"
    check_dashboard_cells(book.cells, expected)
    cells = []
    markdown = mistune.create_markdown(escape=True)
    for cell in book.cells:
        if cell.cell_type == "markdown":
            body = markdown(cell.source)
            body = re.sub(r"<h3>(\d+) ·", r'<h3 id="step-\1">\1 ·', body)
            body = body.replace("<a href=", '<a target="_blank" rel="noopener" href=')
            cells.append({"type": "markdown", "body": body})
            continue
        setup, main = split_setup(cell.source)
        sql = cell.metadata.get("sql_file")
        cells.append(
            {
                "type": "code",
                "number": cell.execution_count,
                "setup": highlight(setup, PythonLexer(), FORMAT) if setup else "",
                "body": highlight(main, PythonLexer(), FORMAT),
                "sql": sql,
                "query": (
                    highlight(Path(sql).read_text(encoding="utf-8"), SqlLexer(), FORMAT)
                    if sql
                    else ""
                ),
                "outputs": list(rendered_outputs(cell)),
            }
        )
    heading = book.cells[0].source.splitlines()[0].lstrip("# ")
    style = (VIEWS / "reader.css").read_text(encoding="utf-8")
    page = RENDER.get_template("reader.html").render(
        title=heading, css=style + "\n" + FORMAT.get_style_defs("pre code"), cells=cells
    )
    graphic = cells[-1]["outputs"][0]["value"] if expected else None
    check_dashboard_page(BeautifulSoup(page, "html.parser"), page, graphic)
    Path("analyse.html").write_text(page, encoding="utf-8")


def publish(folder, catalogue=None):
    """Run from each notebook's own directory, preserving relative paths."""
    with contextlib.chdir(folder):
        path = Path("analyse.ipynb")
        if folder == ROOT / "ds":
            book = model_notebook(Path("analyse.py"))
        else:
            book = nbformat.read(path, as_version=4)
            if catalogue is None:
                catalogue = json.loads(
                    (ROOT.parent / "infographics.json").read_text(encoding="utf-8")
                )
            entries = list(project_examples(catalogue))
            assert len(entries) == 36
            synchronise(book, entries[:18] if folder == ROOT else entries)
            for cell in book.cells:
                if cell.cell_type == "code":
                    for filename in ("check-annual.sql", "check-brief.sql"):
                        if filename in cell.source:
                            cell.metadata["sql_file"] = filename
        execute(book)
        nbformat.validate(book)
        render(book)
        nbformat.write(book, path)
