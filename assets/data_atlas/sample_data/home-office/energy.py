from pathlib import Path
from collect import dbfile, live, env, sqlite3
from datetime import datetime

source = env["SHELLY_ID"] if live else "pc"
with sqlite3.connect(dbfile) as db:
    rows = db.execute(Path(__file__).with_name("energy-1.sql").read_text(encoding="utf-8"), (source,)).fetchall()

if len(rows) < 2:
    raise SystemExit("Collect two counter readings first")
if any(b[1] < a[1] for a, b in zip(rows, rows[1:])):
    raise SystemExit("Counter decreased. Select a continuous period.")
start, end = rows[0], rows[-1]
hours = (datetime.fromisoformat(end[0]) -
         datetime.fromisoformat(start[0])).total_seconds() / 3600
wh = end[1] - start[1]
print(f"{hours:.2f} h · {wh/1000:.3f} kWh · {wh/hours:.0f} W mean")
