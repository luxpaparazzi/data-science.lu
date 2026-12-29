from pathlib import Path
import sqlite3
from os import environ as env
from datetime import datetime
import matplotlib.pyplot as plt
import matplotlib.dates as dates

with sqlite3.connect("room.sqlite") as db:
    rows = db.execute(Path(__file__).with_name("device_cloud_apis-sample-6-1.sql").read_text(encoding="utf-8"), (env["NETATMO_STATION"],)).fetchall()
if not rows:
    raise ValueError("No readings for this device")
times, values = zip(*reversed(rows))
fig, ax = plt.subplots(figsize=(5, 2.8), layout="constrained")
ax.scatter([datetime.fromisoformat(t) for t in times],
           values, s=22, color="#00776a")
ticks = dates.AutoDateLocator(minticks=3, maxticks=6, tz="UTC")
ax.xaxis.set_major_locator(ticks)
ax.xaxis.set_major_formatter(dates.ConciseDateFormatter(ticks, tz="UTC"))
ax.set(xlabel="Time (UTC)", ylabel="Temperature (°C)")
fig.savefig("room.png")
