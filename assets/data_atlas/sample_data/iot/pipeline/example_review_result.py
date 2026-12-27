from pathlib import Path
import json

path = next(Path(".").glob("ml-*/replay/20260220-18.json"))
row = json.loads(path.read_text())
print("Issued:", row["issued_at"])
print("Absolute error: %.3f kWh" % row["error"])
print("Review:", row["review"])
