from pathlib import Path
from datetime import datetime, timezone
from os import environ as env
import math
import sqlite3
import requests
from requests.auth import HTTPDigestAuth

key, host = env["SHELLY_ID"], env["SHELLY_HOST"]
if not key.strip():
    raise ValueError("Set SHELLY_ID")
auth = HTTPDigestAuth("admin", env["SHELLY_PASSWORD"])

r = requests.get(f"http://{host}/rpc/Switch.GetStatus",
                 params={"id": 0}, auth=auth, timeout=8)
r.raise_for_status()
watts = r.json().get("apower")
if type(watts) not in (int, float) or not math.isfinite(watts):
    raise ValueError("Invalid power reading")
utc = datetime.now(timezone.utc).isoformat(timespec="microseconds")
with sqlite3.connect("power.sqlite") as db:
    db.execute("""CREATE TABLE IF NOT EXISTS readings (
        device TEXT NOT NULL, received_utc TEXT NOT NULL, watts REAL NOT NULL,
        PRIMARY KEY (device, received_utc))""")
    cur = db.execute("""INSERT INTO readings VALUES (?, ?, ?)
        ON CONFLICT(device, received_utc) DO NOTHING""", (key, utc, watts))
    if not cur.rowcount:
        prior = db.execute(Path(__file__).with_name("device_cloud_apis-sample-27-1.sql").read_text(encoding="utf-8"), (key, utc)).fetchone()
        if prior != (watts,):
            raise ValueError("Conflicting value at same receipt time")
print("Saved" if cur.rowcount else "Repeat", key, utc, watts, "W")
