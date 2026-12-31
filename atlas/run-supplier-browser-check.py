"""Run the supplier's read-only interaction browser check with correct module MIME types.

Windows can map .mjs to text/plain in the registry, which Python's http.server
then serves and Chromium rejects as a module script. The supplier script is
executed unchanged after the mapping is corrected for this process only.
"""
import mimetypes
import runpy
import sys
from pathlib import Path

mimetypes.init()
mimetypes.add_type("text/javascript", ".mjs")
mimetypes.add_type("text/javascript", ".js")

script = Path(__file__).resolve().parents[1] / "assets" / "data_atlas" / "quality-checks" / "verify-interactions-browser.py"
sys.argv = [str(script)]
runpy.run_path(str(script), run_name="__main__")
