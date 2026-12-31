"""Check the Atlas catalogue and packaged examples without changing any files.

Run with Python 3.11 or later. This checks structure and executes SQLite reads.
Use the notebook and report verifiers in Demo-Luxembourg-Population as well.
"""
import ast
import html
import json
import re
import sqlite3
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
LANGUAGES = { "configuration":"Configuration",
    "python": "Python", "plot": "Python", "sql": "SQL", "git": "Git",
    "shell": "Shell", "html": "HTML", "css": "CSS", "javascript": "JavaScript",
    "http": "HTTP",
}
MARKUP = re.compile(r"<\s*(html|script|style|div|table|h1|p)\b", re.I)
QUERY = re.compile(r"\bSELECT\b.{0,400}?\bFROM\b", re.I | re.S)


def require(ok, label, message):
    if not ok:
        raise SystemExit(f"{label} · {message}")


def records(obj):
    if isinstance(obj, dict):
        yield obj
        for child in obj.values():
            yield from records(child)
    elif isinstance(obj, list):
        for child in obj:
            yield from records(child)


def local_file(name, label):
    path = (ROOT / urlsplit(name).path).resolve()
    require(path.is_relative_to(ROOT) and path.is_file(), label, f"Missing file {name}")
    return path


def verify_python(example, label, queries):
    setup = example.get("setup", "")
    main = example["code"]
    tree = ast.parse(setup + "\n\n" + main, filename=label)
    compile(tree, label, "exec", flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT if example.get("top_level_await") else 0)
    if not example.get("teaches_import"):
        for node in ast.walk(ast.parse(main)):
            require(not isinstance(node, (ast.Import, ast.ImportFrom)), label,
                    "Place incidental imports in Setup")
    # Require a separate matching SQL example for calls demonstrating a Python SQL API.
    paired = {id(call.args[0]) for call in ast.walk(tree)
              if isinstance(call, ast.Call) and ast.unparse(call.func) == 'duckdb.sql'
              and call.args and isinstance(call.args[0], ast.Constant)
              and isinstance(call.args[0].value, str)
              and normal_sql(call.args[0].value) in queries}
    for node in ast.walk(tree):
        if isinstance(node, ast.Constant) and isinstance(node.value, str):
            require(not MARKUP.search(node.value) and (not QUERY.search(node.value) or id(node) in paired), label,
                    "Give markup and queries their own files or sections")
        if isinstance(node, ast.Call) and getattr(node.func, "attr", "") == "mannwhitneyu":
            require(len(node.args) >= 2 and ast.dump(node.args[0]) != ast.dump(node.args[1]),
                    label, "The rank test needs two distinct samples")
    require(isinstance(example.get("browser_runnable"), bool), label, "Missing runtime flag")
    packages = example["required_packages"]
    require(packages == sorted(set(packages)), label, "Check package names and ordering")
    for data in example["required_files"]:
        local_file(data["path"], label)


def verify_sql(example, label):
    if example["dialect"] == "DuckDB":
        runner = (ROOT / 'duckdb/atlas-files.mjs').read_text(encoding='utf-8')
        aliases = {name: path for path, name in re.findall(
            r"\['([^']+)',\s*'([^']+)'\]", runner.split('};', 1)[0])}
        for path in re.findall(r"read_(?:parquet|csv)\('([^']+)'", example["code"]):
            local_file(aliases.get(path, path), label)
        return
    require(example["dialect"] == "SQLite", label, "Check SQL runner and dialect")
    database = local_file(example["database"], label)
    connection = sqlite3.connect(database.as_uri() + "?mode=ro&immutable=1", uri=True)
    try:
        connection.execute("PRAGMA query_only=ON")
        if example.get("setup"):
            connection.executescript(example["setup"])
        connection.execute(example["code"]).fetchall()
    except sqlite3.Error as error:
        raise SystemExit(f"{label} · {error}") from error
    finally:
        connection.close()


def normal_sql(sql):
    return ' '.join(sql.strip().rstrip(';').split())


def verify(example, label, sections, queries):
    lang = example["language"]
    key = example["section"]
    require(key in sections and LANGUAGES.get(key) == lang, label, "Wrong language section")
    for field in ("guide", "title", "code", "interpretation", "docs"):
        require(example.get(field), label, f"Missing {field}")
    for source, preview in (("code", "highlighted"), ("setup", "setuphtml")):
        rendered = html.unescape(re.sub(r"<[^>]*>", "", example.get(preview) or ""))
        require(rendered.rstrip() == (example.get(source) or "").rstrip(), label,
                f"Displayed {source} differs from source")
    for link in example["docs"]:
        if not urlsplit(link["url"]).scheme:
            local_file(link["url"], label)
    require("plot_path" not in example, label, "Legacy plot fields create duplicate figures")
    inputs = [data["path"] for data in example.get("required_files", [])]
    require(len(inputs) == len(set(inputs)), label, "Repeated input file")
    for link in example["docs"]:
        require(link["url"] not in inputs, label, "Input file repeated as documentation")
        require("population_plots/" not in link["url"], label, "Plot file in documentation")
    if example.get("saved_plot"):
        require(key == "plot" and not example.get("saved_text"), label, "Ambiguous output")
        require(re.fullmatch(r"sample_data/population_plots/[a-zA-Z0-9_-]+\.svg",
                             example["saved_plot"]), label, "Check saved figure path")
        local_file(example["saved_plot"], label)
    if key == "plot" and "matplotlib" in example.get("required_packages", []):
        require(example.get("saved_plot"), label, "Missing standalone figure")
    if lang == "Python":
        verify_python(example, label, queries)
    elif lang == "SQL":
        verify_sql(example, label)
    elif lang == "HTML":
        require(not re.search(r"<(?:script|style)\b|\s(?:style|on\w+)\s*=",
                              example["code"], re.I), label, "Inline script or style")
    elif lang == "JavaScript":
        require(not MARKUP.search(example["code"]), label, "Embedded markup")
    elif lang in ("Git", "Shell"):
        if lang == "Git":
            require(example["runner"]=="isomorphic-git" and example["browser_runnable"] is True and
                    example["code"]==example["git_lab"]["commands"] and example["local_source"] and
                    example["saved_text"]=="\n".join(example["git_lab"]["output"]),label,"Git execution contract")
        for line in example.get("local_source", example["code"]).splitlines():
            require(not re.match(r"^\s*(git (?:restore (?!-)|revert |reset --)|.*?twine upload )",
                                 line) or line.lstrip().startswith("#"),
                    label, "Comment out commands that discard, rewrite or publish work")


def main():
    catalog = json.loads((ROOT / "atlas-content.json").read_text(encoding="utf-8"))
    wrapper = (ROOT / "atlas-offline.js").read_text(encoding="utf-8")
    offline = json.loads(wrapper.split("window.atlasOffline = ", 1)[1].strip().removesuffix(";"))
    require(offline == catalog, "Offline reader", "Regenerate atlas-offline.js")
    sections = {s["id"] for s in catalog["sections"] if s.get("technology")}
    for role in (True, False):
        group = [g["section"] for g in catalog["example_groups"] if g["project"] is role]
        require(group == ["plot", "python", "sql"], "Reader", "Check calculation and plot order")
    counts = Counter()
    guides = set()
    lessons = set()
    for page in records(catalog):
        for path in page.get("source_files", []):
            local_file(path, page.get("path", "Source"))
        for index, example in enumerate(page.get("examples") or [], start=1):
            if not isinstance(example, dict) or "language" not in example:
                continue
            label = f"{page['id']} / {index}"
            queries = {normal_sql(other['code']) for other in page['examples']
                       if isinstance(other, dict) and other.get('section') == 'sql'
                       and other.get('dialect') == 'DuckDB'}
            verify(example, label, sections, queries)
            guide = " ".join(example["guide"].lower().split())
            require(guide not in guides, label, "Give the exercise a specific question or goal")
            guides.add(guide)
            counts[example.get("dialect") or example["language"]] += 1
            lessons.add(page["id"])
    saved = [node["saved_plot"] for node in records(catalog) if node.get("saved_plot")]
    files = {path.relative_to(ROOT).as_posix()
             for path in (ROOT / "sample_data/population_plots").glob("*.svg")}
    require(len(saved) == len(set(saved)) and set(saved) == files, "Plots",
            "Remove repeated, unreferenced or missing figures")
    require(counts.total(), "Atlas", "No examples found")
    print(f"Verified {counts.total()} examples across {len(lessons)} lessons")
    print(", ".join(f"{n} {name}" for name, n in counts.items()))


if __name__ == "__main__":
    main()
