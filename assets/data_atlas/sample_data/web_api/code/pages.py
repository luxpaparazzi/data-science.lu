import json
from pathlib import Path
data = Path(__file__).resolve().parents[1] / "data"

def collect(load):
    cursor, seen, rows = 1, set(), {}
    while cursor is not None:
        if cursor in seen:
            raise ValueError("Repeated cursor")
        seen.add(cursor)
        page = load(cursor)
        for row in page["results"]:
            key = row["id"]
            if key in rows and rows[key] != row:
                raise ValueError("Conflicting record")
            rows[key] = row
        cursor = page["next_cursor"]
    return list(rows.values())

def load(cursor):
    return json.loads((data / f"patients_{cursor}.json").read_text())

if __name__ == "__main__":
    rows = collect(load)
    print("Records:", len(rows))
    print("Stay days:", sum(r["stay"]["days"] for r in rows))
