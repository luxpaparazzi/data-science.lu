"""Run one of the supplier's read-only quality checks with correct module MIME types.

Usage: python -B atlas/run-supplier-check.py <script.py> [arguments...]

Windows can map .mjs to text/plain in the registry, which Python's http.server
then serves and Chromium rejects as a module script. The supplier script is
executed unchanged from the Atlas root after the mapping is corrected for this
process only. The standalone runtime is staged outside the read-only package in
the ignored .atlas-dev directory.
"""
import mimetypes
import os
import runpy
import shutil
import sys
from pathlib import Path

mimetypes.init()
mimetypes.add_type("text/javascript", ".mjs")
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("application/wasm", ".wasm")

repository = Path(__file__).resolve().parents[1]
atlas_root = repository / "assets" / "data_atlas"
staged_runtime = repository / ".atlas-dev" / "atlas-runtime"

if len(sys.argv) < 2:
    raise SystemExit("Name a script in assets/data_atlas/quality-checks")
script = atlas_root / "quality-checks" / sys.argv[1]
# A few supplier checks (for example verify-examples.py) live at the Atlas root.
if not script.is_file() and "/" not in sys.argv[1] and "\\" not in sys.argv[1]:
    script = atlas_root / sys.argv[1]
if not script.is_file():
    raise SystemExit(f"Supplier check not found: {script}")
arguments = [str(staged_runtime) if value == "{staged}" else value for value in sys.argv[2:]]
if script.name == "stage-standalone.py" and staged_runtime.exists():
    # The supplier stager accepts only a new directory; this ignored path is ours to refresh.
    shutil.rmtree(staged_runtime)
if script.name == "verify-standalone.py":
    os.environ.setdefault("ATLAS_STANDALONE_ROOT", str(staged_runtime))

os.chdir(atlas_root)
sys.path.insert(0, str(script.parent))
sys.argv = [str(script), *arguments]
runpy.run_path(str(script), run_name="__main__")
