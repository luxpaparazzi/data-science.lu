"""Rebuild both demos twice in a temporary Atlas copy and compare published bytes."""

import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

from report_checks import MODES, ROOT


def copy_publication(atlas):
    """Include the inputs and public routes needed by the two release checks."""
    for name in (ROOT.name, "demos", "studies"):
        shutil.copytree(
            ROOT.parent / name,
            atlas / name,
            ignore=shutil.ignore_patterns("__pycache__", "*.pyc"),
        )
    for name in ("infographics.json", "data-science-lu-horizontal.svg"):
        shutil.copy2(ROOT.parent / name, atlas / name)
    return atlas / ROOT.name


def run(folder, script, expected_failure=None):
    """Use one thread per numerical library for stable floating-point reductions."""
    settings = dict(
        os.environ,
        OPENBLAS_NUM_THREADS="1",
        OMP_NUM_THREADS="1",
        MKL_NUM_THREADS="1",
        NUMEXPR_NUM_THREADS="1",
        PYTHONHASHSEED="0",
    )
    result = subprocess.run(
        [sys.executable, "-B", script],
        cwd=folder,
        env=settings,
        capture_output=True,
        text=True,
    )
    if expected_failure:
        if result.returncode == 0 or expected_failure not in result.stderr:
            raise RuntimeError(
                f"{script} failed to detect {expected_failure}\n{result.stderr}"
            )
    elif result.returncode:
        raise RuntimeError(
            f"{script} failed\n{result.stdout[-1000:]}\n{result.stderr[-2500:]}"
        )
    return result.stdout


def snapshot(folder):
    reports = {}
    for demo in folder, folder / "ds":
        for mode in MODES:
            path = demo / f"{mode}.html"
            reports[path.relative_to(folder)] = path.read_bytes()
    return reports


def compare(folder, baseline, step):
    changed = [
        str(file) for file, data in baseline.items() if (folder / file).read_bytes() != data
    ]
    if changed:
        raise RuntimeError(f"Reports changed during {step}: {', '.join(changed)}")
    print(f"{step} reproduced all {len(baseline)} reports byte for byte.")


def complete_build(folder):
    output = run(folder, "publish-density.py")
    if output.count("Verified all JavaScript and Quarto file previews.") != 1:
        raise RuntimeError(
            "The complete build must generate the source previews exactly once."
        )
    run(folder, "verify-population.py")
    run(folder, "verify-notebooks.py")


def challenge_checks(folder):
    """Inject four regressions into the temporary copy. Each must be rejected."""
    for name, line, expected in [
        ("explore.js", "await window.checkDensitySQL(run);", "density validation call"),
        (
            "ds/present.js",
            "await window.checkDensitySQL(db.query);",
            "density validation call",
        ),
        ("explore.html", '<script src="explore.js"></script>', "repeated script source"),
        (
            "ds/explore.html",
            "await window.checkDensitySQL(db.query);",
            "guarded SQL validation",
        ),
    ]:
        path = folder / name
        original = path.read_text(encoding="utf-8")
        if original.count(line) != 1:
            raise RuntimeError(f"Update the regression fixture for {name}")
        path.write_text(original.replace(line, line + "\n" + line), encoding="utf-8")
        try:
            before = snapshot(folder)
            run(folder, "publish-reports.py", expected)
            if snapshot(folder) != before:
                raise RuntimeError(f"Rejected input modified the reports for {name}")
        finally:
            path.write_text(original, encoding="utf-8")
    print("Both demos rejected duplicate activation code in source and published pages.")


def main():
    options = argparse.ArgumentParser(description=__doc__)
    options.add_argument(
        "--check-shipped",
        action="store_true",
        help="Also compare the first build with the reports in this release.",
    )
    args = options.parse_args()
    with TemporaryDirectory(prefix="population-rebuild-") as directory:
        folder = copy_publication(Path(directory))
        complete_build(folder)
        baseline = snapshot(folder)
        if args.check_shipped:
            compare(ROOT, baseline, "Shipped release")
        for number in (1, 2):
            run(folder, "publish-reports.py")
            compare(folder, baseline, f"Panel refresh {number}")
        complete_build(folder)
        compare(folder, baseline, "Full rebuild")
        challenge_checks(folder)


if __name__ == "__main__":
    main()
