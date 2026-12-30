"""Rebuild the teaching notebooks, density facts, comparison reports and study."""

import json
import runpy
import subprocess
import sys
from pathlib import Path

import pandas as pd

from notebook_builder import publish

root = Path(__file__).resolve().parent
catalogue = json.loads((root.parent / "atlas-content.json").read_text(encoding="utf-8"))
for folder in [root, root / "ds", root / "lifecycle"]:
    publish(folder, catalogue)

# Keep the area lookup and audit CSV beside the recomputed population series.
audit = runpy.run_path(str(root / "density.py"), run_name="__main__")
rows, areas = audit["rows"], audit["areas"]
facts = pd.DataFrame(
    {
        "code": row["code"],
        "yr": year,
        "residents": row[f"y{year}"],
        "area": areas[row["code"]],
    }
    for row in rows
    for year in range(2011, 2027)
)
facts = facts.astype({"yr": "int32", "residents": "int32"})
facts.to_parquet(root / "data/density/facts.parquet", index=False)

runpy.run_path(str(root / "ds/density_analysis.py"), run_name="__main__")
# Regenerate all rendered comparisons from the fresh notebook exports.
# Each process has its own import path for the BI and DS publishers.
for command in [
    ["render-brief.py", "--skip-previews"],
    ["source/build-comparisons.py"],
    ["ds/publish.py"],  # This publisher refreshes both sets of previews.
]:
    subprocess.run([sys.executable, "-B", *command], cwd=root, check=True)

# Reuse the same 1,600 validated observations for all eight report panels.
reports = runpy.run_path(str(root / "publish-reports.py"))
reports["publish_all"](rows, areas, audit["density"], audit["official"])
runpy.run_path(
    str(root.parent / "studies/luxembourg-population/refresh.py"), run_name="__main__"
)
