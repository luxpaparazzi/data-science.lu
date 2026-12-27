"""Publish a complete two-page snapshot. A failed refresh leaves the previous file intact."""
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
from pages import collect, load

def refresh(fetch, output):
    rows = collect(fetch)
    if not rows:
        raise ValueError("This example expects a nonempty snapshot")
    with NamedTemporaryFile(mode="w",dir=output.parent,delete=False) as tmp:
        json.dump(rows,tmp)
    Path(tmp.name).replace(output)
    return len(rows)

if __name__ == "__main__":
    from tempfile import TemporaryDirectory
    with TemporaryDirectory() as folder:
        output = Path(folder)/"snapshot.json"
        print("Committed rows:", refresh(load,output))
        try:
            refresh(lambda c: {"results":[],"next_cursor":1},output)
        except ValueError as exc:
            print("Refresh stopped:", exc)
        print("Rows still available:",len(json.loads(output.read_text())))
