from pathlib import Path
import json
import os

folder = Path(os.environ["ATLAS_RUN"]).resolve(strict=True)
meta = json.loads((folder / "model_metadata.json").read_text())
print(folder.name, meta["model_version"])

path = folder / "replay/20260220-18.json"
row = json.loads(path.read_text())
print("Issued:", row["issued_at"])
print("Absolute error: %.3f kWh" % row["error"])
print("Review:", row["review"])
