"""Release checks for duplicate report scripts, setup and validation calls."""

from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
MODES = ("analyse", "present", "compare-js", "compare-parquet", "explore")


def read(path):
    return path.read_text(encoding="utf-8")


class Scripts(HTMLParser):
    """Treat script data as opaque so source examples never count as live code."""

    def __init__(self, page):
        super().__init__()
        self.files = []
        self.scripts = []
        self.ids = []
        self.inside = False
        self.feed(page)
        self.close()

    def handle_starttag(self, name, attributes):
        attributes = dict(attributes)
        if name != "script":
            return
        if "id" in attributes:
            self.ids.append(attributes["id"])
        if "src" in attributes:
            self.files.append(attributes["src"])
        self.inside = attributes.get("type", "") in {
            "",
            "module",
            "text/javascript",
            "application/javascript",
        }

    def handle_endtag(self, name):
        if name == "script":
            self.inside = False

    def handle_data(self, data):
        if self.inside and data.strip():
            self.scripts.append(data.strip())


def require(condition, path, detail):
    if not condition:
        raise ValueError(f"{path}: {detail}")


def once(source, pattern, path, description):
    matches = len(re.findall(pattern, source))
    require(matches == 1, path, f"expected one {description}, found {matches}")


def inspect_scripts(path, source):
    scripts = Scripts(source)
    for label, values in [
        ("script source", scripts.files),
        ("inline script", scripts.scripts),
        ("script ID", scripts.ids),
    ]:
        duplicates = [value[:60] for value, n in Counter(values).items() if n > 1]
        require(not duplicates, path, f"repeated {label}: {duplicates}")
    return scripts


def check_sources():
    # A single SQL request handles all 1,600 facts at activation.
    for name in ("explore.js", "ds/engine.js"):
        file = ROOT / name
        once(read(file), r"\bcheckDensitySQL\s*\(", file, "density validation call")
        once(read(file), r"\bawait\s+connect\s*\(", file, "DuckDB connection")
        once(read(file), r"\('activate'\)\.onclick\s*=", file, "activation handler")
    view = ROOT / "density-view.js"
    once(read(view), r"window\.checkDensitySQL\s*=", view, "validation handler")
    once(read(view), r"await\s+query\s*\(sql\)", view, "density query")
    once(read(view), r"\bloadFacts\(facts, true\)", view, "SQL density check")
    once(read(view), r"\battachShadow\s*\(", view, "dashboard mount")
    for folder in (ROOT, ROOT / "ds"):
        once(
            read(folder / "source/density.sql"),
            r"(?i)\bFROM\s+municipal_facts\b",
            folder,
            "municipal facts input",
        )
    for name in ("explore.js", "ds/engine.js"):
        contents = read(ROOT / name)
        once(contents, r"window\.runDemoPair\s*=", name, "fixed query entry point")
        once(contents, r"window\.activateSQL\s*=", name, "activation entry point")
    require(not (ROOT / "local.js").exists(), ROOT, "retired BI preview")
    for source, pattern in [
        ("explore.js", r"(?m)^initialisePopulationMap\(\);"),
        ("present.js", r"(?m)^initialiseReport\(\);"),
        ("source/compare.js", r"(?m)^start\(\)\.catch"),
        ("ds/present.js", r"(?m)^start\(\)\.catch"),
        ("ds/read-parquet.js", r"(?m)^const modelTables = Promise\.all\("),
        ("ds/read-parquet.js", r"decodeTable\('backtest'\)"),
        ("ds/read-parquet.js", r"decodeTable\('places'\)"),
    ]:
        once(read(ROOT / source), pattern, source, "initialization")
    for folder in (
        ROOT,
        ROOT / "ds",
        ROOT.parent / "demos/luxembourg-population",
        ROOT.parent / "demos/luxembourg-population-ds-ml",
    ):
        entry = folder / "index.html"
        scripts = inspect_scripts(entry, read(entry))
        for filename in ("links.js", "lessons.js", "demo.js"):
            count = sum(Path(file).name == filename for file in scripts.files)
            require(count == 1, entry, f"expected one {filename}, found {count}")


def check_report(path, source):
    folder = path.parent
    mode = path.stem
    ds = folder.name == "ds"
    scripts = inspect_scripts(path, source)
    merged = "\n".join(scripts.scripts)
    require(scripts.ids.count("density-data") == 1, path, "expected one data payload")
    require(
        scripts.scripts.count(read(ROOT / "density-view.js").strip()) == 1,
        path,
        "dashboard script differs from source or is repeated",
    )
    once(merged, r"window\.checkDensitySQL\s*=", path, "density handler")
    once(merged, r"\bawait\s+query\s*\(sql\)", path, "density query")
    once(merged, r"\battachShadow\s*\(", path, "dashboard root")
    once(merged, r"""type:\s*['"]comparison-ready['"]""", path, "ready signal")
    # BI uses an external controller. Only the DS/ML SQL report embeds activation.
    activation = r"\bcheckDensitySQL\s*\("
    if ds and mode == "explore":
        once(merged, activation, path, "guarded SQL validation")
        for file in ("engine.js", "queries.js"):
            require(merged.count(read(folder / file).strip()) == 1, path, file)
        require(not re.search(r"function (score|profiles|residuals|classify)\(", merged),
                path, "unexpected DS JavaScript calculations")
    else:
        require(not re.search(activation, merged), path, "unexpected inline SQL activation")
    if ds and mode == "explore":
        require(scripts.files.count("../fixed-queries.js") == 1, path, "SQL registry")
        require('id="backtest"' not in source, path, "duplicate DS forecasts")
        require('id="places"' not in source, path, "duplicate DS place data")
    elif ds:
        require('id="activate"' not in source, path, "unexpected activation button")
    if mode == "analyse":
        require(source.count('id="notebook-dashboard"') == 1, path, "dashboard mount")
        return
    for marker in ("start", "end"):
        token = f"<!-- density:{marker} -->"
        require(source.count(token) == 1, path, f"expected one {token}")
    if ds:
        # The four reports share this controller. Only SQL mode activates DuckDB.
        require(
            merged.count(read(folder / "present.js").strip()) == 1, path, "DS controller"
        )
        once(merged, r"(?m)^start\(\)\.catch", path, "model report startup")
        if mode == "compare-parquet":
            require(
                merged.count(read(folder / "read-parquet.js").strip()) == 1,
                path,
                "shared Parquet decoder",
            )
    elif mode == "explore":
        require("local.js" not in scripts.files, path, "unexpected JS preview")
        for name in ("fixed-queries.js", "calculate.js", "explore.js"):
            require(scripts.files.count(name) == 1, path, f"expected exactly one {name}")
    elif mode == "present":
        once(merged, r"(?m)^initialiseReport\(\);", path, "BI report startup")
    else:
        once(merged, r"(?m)^start\(\)\.catch", path, "BI comparison startup")
        once(merged, r"\bawait\s+readSnapshot\(\)", path, "BI extract load")


def check_all(proposed=None):
    """Check proposed panel updates before writing, or verify existing reports."""
    proposed = proposed or {}
    check_sources()
    for folder in (ROOT, ROOT / "ds"):
        for mode in MODES:
            path = folder / f"{mode}.html"
            source = proposed[path] if path in proposed else read(path)
            check_report(path, source)
    print(
        "Verified single initialization and validation paths in both demos and all ten reports."
    )


if __name__ == "__main__":
    check_all()
