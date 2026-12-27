"""Copy the demo notebooks and the Python example with their runtime inputs to a fresh contents tree."""

import argparse
import json
from pathlib import Path
from shutil import copyfile

ROOT = Path(__file__).resolve().parent
FILES = """
analyse.ipynb
density.py
notebook_dashboard.py
density-view.js
density-view.css
density-view.html
check-annual.sql
notebook_views.py
notebook-views/frame.html
notebook-views/document.html
notebook-views/dashboard.html
notebook-views/table.html
notebook-views/map.svg
notebook-views/municipality.svg
ds/analyse.ipynb
ds/density_analysis.py
ds/backtest.json
ds/summary.json
data/map.json
data/rows.json
data/density/areas.json
data/density/DF_X010.csv
data/density/DF_X020.csv
sample_data/area_names.csv
sample_data/luxembourg_population.csv
sample_data/lustat_population.xml
""".split()


def stage(target):
    target = target.resolve()
    if target.is_relative_to(ROOT) or (
        target.exists() and (not target.is_dir() or any(target.iterdir()))
    ):
        raise SystemExit("Choose an empty staging directory outside the demo.")
    for name in FILES:
        if not (ROOT / name).is_file():
            raise SystemExit(f"Missing input {name}")
    for name in ("analyse.ipynb", "ds/analyse.ipynb"):
        cells = json.loads((ROOT / name).read_text(encoding="utf-8"))["cells"]
        code = [c for c in cells if c["cell_type"] == "code"]
        if not code or "dashboard" not in "".join(code[-1]["source"]).lower():
            raise SystemExit(f"Check the final dashboard cell in {name}")
        print(name, len(code), "code cells")
    for name in FILES:
        dest = target / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        copyfile(ROOT / name, dest)
    tools = target / "tools/population"
    tools.mkdir(parents=True, exist_ok=True)
    for name in ("Population.ipynb", "population.csv"):
        copyfile(ROOT.parent / "browser-labs/population" / name, tools / name)
    print("Staged", len(FILES)+2, "files in", target)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", type=Path)
    stage(parser.parse_args().target)
