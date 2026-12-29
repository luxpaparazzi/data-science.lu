from pathlib import Path
from collect import dbfile, live, env, sqlite3
from datetime import datetime, timezone
import matplotlib.pyplot as plt
import matplotlib.dates as dates

source = env["DESK_TEMP"] if live else "meter"
with sqlite3.connect(dbfile) as db:
    rows = db.execute(Path(__file__).with_name("chart-1.sql").read_text(encoding="utf-8"), (source,)).fetchall()
if not rows:
    raise SystemExit("Run collect.py first")
x = [datetime.fromisoformat(t) for t, _ in rows]
fig, ax = plt.subplots(figsize=(6, 2.8))
ax.plot(x, [v for _, v in rows], "o-", color="#087668")
ax.xaxis.set_major_formatter(dates.DateFormatter("%H:%M", tz=timezone.utc))
ax.set(xlabel="Poll time (UTC)", ylabel="Desk (°C)")
fig.tight_layout()
fig.savefig(dbfile.with_suffix(".png"))
