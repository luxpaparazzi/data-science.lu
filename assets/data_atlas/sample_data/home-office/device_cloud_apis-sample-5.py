import json, tempfile, time
from pathlib import Path
from os import environ as env
import requests, math

def access_token():
    path = Path(env["NETATMO_TOKEN_FILE"])
    token = json.loads(path.read_text())
    now = time.time()
    if token.get("access_token") and token.get("expires_at", 0) > now + 90:
        return token["access_token"]

    client, secret = env["NETATMO_CLIENT_ID"], env["NETATMO_CLIENT_SECRET"]
    form = {"client_id": client, "grant_type": "refresh_token",
            "refresh_token": token["refresh_token"]}
    form["client_secret"] = secret
    r = requests.post("https://api.netatmo.com/oauth2/token",
                      data=form, timeout=15)
    r.raise_for_status()
    new = r.json()
    if not new.get("refresh_token") or not new.get("access_token"):
        raise ValueError("Check OAuth grant")
    new["expires_at"] = now + int(new.get("expires_in", 0))
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent,
                                     delete=False) as f:
        json.dump(new, f)
    Path(f.name).replace(path)
    return new["access_token"]

import sqlite3
from datetime import datetime, timezone

token = env.get("NETATMO_TOKEN") or access_token()
r = requests.get("https://api.netatmo.com/api/getstationsdata",
                 headers={"Authorization": f"Bearer {token}"}, timeout=15)
r.raise_for_status()
stations = r.json()["body"]["devices"]
selected = env.get("NETATMO_STATION")
matches = [s for s in stations if not selected or s["_id"] == selected]
if len(matches) != 1:
    raise ValueError("Choose one authorised NETATMO_STATION")
station = matches[0]
if not station.get("reachable", True):
    raise ValueError("Station offline")
reading = station["dashboard_data"]
value = reading["Temperature"]
if type(value) not in (float, int) or not math.isfinite(value):
    raise ValueError("Invalid temperature")
stamp = reading["time_utc"]
if not 0 <= time.time() - stamp <= 1800:
    raise ValueError("Check station clock and last upload")
utc = datetime.fromtimestamp(stamp, timezone.utc).isoformat()
key = (station["_id"], utc)
with sqlite3.connect("room.sqlite") as db:
    db.execute("""CREATE TABLE IF NOT EXISTS room (
        sensor TEXT NOT NULL, measured_utc TEXT NOT NULL, celsius REAL NOT NULL,
        PRIMARY KEY (sensor, measured_utc))""")
    cur = db.execute("""INSERT INTO room VALUES (?, ?, ?)
        ON CONFLICT(sensor, measured_utc) DO NOTHING""", (*key, value))
    if not cur.rowcount:
        prior = db.execute(Path(__file__).with_name("device_cloud_apis-sample-5-1.sql").read_text(encoding="utf-8"), key).fetchone()
        if prior != (value,):
            raise ValueError("Conflicting reading at same timestamp")
print("Saved" if cur.rowcount else "Repeat", *key, value, "°C")
