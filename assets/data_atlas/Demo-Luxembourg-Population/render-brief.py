"""Recalculate the briefing from the notebook export and refresh source previews."""
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parent
subprocess.run(["quarto", "render", "present.qmd"], cwd=root, check=True)
subprocess.run([sys.executable, "build-source.py"], cwd=root, check=True)
