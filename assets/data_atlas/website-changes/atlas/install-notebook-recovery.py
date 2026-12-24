"""Install the copy-only storage option in a generated JupyterLite distribution."""
import argparse
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("distribution", type=Path)
root = parser.parse_args().distribution.resolve()
config = root / "config-utils.js"
entry = root / "notebooks" / "index.html"
if not all((root / "files" / folder / "analyse.ipynb").is_file() for folder in ("", "ds")):
    raise SystemExit("Build both staged notebooks first.")
if not any(b'contentsStorageName' in js.read_bytes() for js in (root / "build").glob("*.js")):
    raise SystemExit("Check storage support in this JupyterLite release.")

# Keep the ordinary entry point and every existing browser workspace unchanged.
# Use the same startup code as this build, with a copy-specific storage name.
src = config.read_text(encoding="utf-8")
hook = "  const config = await jupyterConfigData();"
if src.count(hook) != 1:
    raise SystemExit("JupyterLite startup changed. Review the notebook copy hook.")
storage = """
  const copy = new URLSearchParams(location.search).get("atlasCopy");
  if (copy && /^[0-9a-f]{32}$/.test(copy)) {
    const name = "Data Atlas copy " + copy;
    config.contentsStorageName = name;
    config.workspacesStorageName = name;
    document.title = "Data Atlas · original copy";
  }
"""
page = entry.read_text(encoding="utf-8")
old, new = "../config-utils.js", "../atlas-config-v232.js"
if old not in page and new not in page:
    raise SystemExit("The notebook entry page does not load config-utils.js.")
(root / "atlas-config-v232.js").write_text(src.replace(hook, hook + storage), encoding="utf-8")
entry.write_text(page.replace(old, new), encoding="utf-8")
print("Installed notebook recovery in", root)
