"""Read-only comparison of Atlas exercises, notebook sources and saved views.

Run python -B verify-notebooks.py. No notebook is executed or regenerated.
"""

import json
from pathlib import Path

from bs4 import BeautifulSoup
from notebook_builder import (
    check_dashboard_cells,
    check_dashboard_page,
    dashboard_from_cell,
    model_notebook,
    project_examples,
    split_setup,
)

ROOT = Path(__file__).resolve().parent


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def require(condition, where, detail):
    if not condition:
        raise SystemExit(f"{where} · {detail}")


def verify(folder, exercises):
    cells = read(folder / "analyse.ipynb")["cells"]
    markup = (folder / "analyse.html").read_text(encoding="utf-8")
    page = BeautifulSoup(markup, "html.parser")
    expected = folder.name != "lifecycle"
    try:
        check_dashboard_cells(cells, expected)
        graphic = dashboard_from_cell(cells[-1], folder) if expected else None
        check_dashboard_page(page, markup, graphic)
    except ValueError as error:
        raise SystemExit(f"{folder.name} · {error}") from error
    sections = page.select("main > section.input")
    inputs = [i for i, cell in enumerate(cells) if cell["cell_type"] == "code"]
    require(len(sections) == len(inputs), folder.name, "Saved cell count differs")
    if folder == ROOT / "ds":
        original = model_notebook(folder / "analyse.py")
        require(
            len(original.cells) == len(cells),
            folder.name,
            "DS/ML source length differs",
        )
        for i, (expected, actual) in enumerate(zip(original.cells, cells), 1):
            require(
                expected.cell_type == actual["cell_type"]
                and expected.source == "".join(actual["source"]),
                f"DS/ML cell {i}",
                "Source differs from analyse.py",
            )

    shared = 0
    for number, (i, section) in enumerate(zip(inputs, sections), 1):
        cell = cells[i]
        where = f"{folder.name}/analyse.ipynb · In [{number}]"
        source = "".join(cell["source"])
        require(
            cell.get("execution_count") == number and cell.get("outputs"),
            where,
            "Missing saved output",
        )
        require(
            not any(o["output_type"] == "error" for o in cell["outputs"]),
            where,
            "Saved error",
        )
        require(
            i > 0 and cells[i - 1]["cell_type"] == "markdown",
            where,
            "Missing introduction",
        )
        setup, main = split_setup(source)
        setup_box = section.select_one("details.setup")
        visible = section.find("pre", recursive=False)
        require(
            visible and visible.get_text().strip() == main.strip(),
            where,
            "Saved Python differs",
        )
        if setup:
            require(
                setup_box
                and not setup_box.has_attr("open")
                and setup_box.code.get_text().strip() == setup.strip(),
                where,
                "Saved Setup differs or starts open",
            )
        else:
            require(setup_box is None, where, "Unexpected Setup")
        if "sql_file" in cell["metadata"]:
            filename = cell["metadata"]["sql_file"]
            query = section.select_one("details.query code")
            require(
                query
                and query.get_text().strip()
                == (folder / filename).read_text(encoding="utf-8").strip(),
                where,
                "Saved SQL differs",
            )

        example_id = cell["metadata"].get("atlas_example")
        if example_id is None:
            continue
        require(shared < len(exercises), where, "Unexpected project exercise")
        subject, example = exercises[shared]
        shared += 1
        require(example_id == example["id"], where, "Exercise order or ID differs")
        where += f" · {example_id}"
        require(
            setup.strip() == example["setup"].strip(), where, "Setup differs from Atlas"
        )
        require(
            main.strip() == example["code"].strip(),
            where,
            "Calculation differs from Atlas",
        )
        intro = "".join(cells[i - 1]["source"])
        after = "".join(cells[i + 1]["source"])
        url = f"https://www.data-science.lu/data-atlas/{subject}/#{example_id}"
        require(
            url in intro
            and section.find_previous_sibling("section").find("a", href=url),
            where,
            "Missing exact Atlas link",
        )
        for field in ("title", "guide", "interpretation"):
            expected = example[field]
            require(
                expected in (after if field == "interpretation" else intro),
                where,
                f"Atlas {field} differs",
            )
        require(
            section.find_previous("h3").get_text()
            == f'{shared:02} · {example["title"]}',
            where,
            "Saved title differs",
        )
    require(shared == len(exercises), folder.name, "Missing Atlas exercise")
    comparison = f"{shared} shared exercises" if shared else "DS/ML source"
    print(f"{folder.name} · {len(inputs)} saved cells · {comparison} verified")


if __name__ == "__main__":
    catalogue = read(ROOT.parent / "atlas-content.json")
    project = list(project_examples(catalogue))
    # BI uses the first five stages through local analysis. The lifecycle covers all stages.
    count = sum(
        len(stage["examples"]) for stage in catalogue["applied_project"]["stages"][:5]
    )
    verify(ROOT, project[:count])
    verify(ROOT / "lifecycle", project)
    verify(ROOT / "ds", [])
