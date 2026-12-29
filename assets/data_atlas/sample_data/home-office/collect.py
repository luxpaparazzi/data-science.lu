import os, sqlite3, math
from datetime import datetime, timezone
from pathlib import Path
import requests
from requests.auth import HTTPDigestAuth

env = os.environ
live = env.get("ROOM_LIVE") == "1"
dbfile = Path(__file__).with_name(
    "office.sqlite" if live else "demo.sqlite")
def now():
    return datetime.now(timezone.utc).isoformat()

def read_entity(entity, unit):
    url = env["HA_URL"].rstrip("/") + "/api/states/" + entity
    auth = {"Authorization": "Bearer " + env["HA_TOKEN"]}
    r = requests.get(url, headers=auth, timeout=10)
    r.raise_for_status()
    obj = r.json()
    if obj["attributes"].get("unit_of_measurement") != unit:
        raise ValueError("Check unit")
    return float(obj["state"]), obj["last_updated"]

def store(db, source, metric, value, unit, received, updated=None):
    if not math.isfinite(value):
        raise ValueError("Non-finite reading")
    db.execute("""INSERT INTO readings VALUES (?,?,?,?,?,?)
                  ON CONFLICT(source,metric,received) DO NOTHING""",
               (source, metric, received, updated, value, unit))

def poll(db):
    required = ["HA_URL", "HA_TOKEN", "DESK_TEMP"]
    if env.get("SHELLY_HOST"):
        required += ["SHELLY_PASSWORD", "SHELLY_ID"]
    missing = [key for key in required if not env.get(key)]
    if missing:
        raise ValueError("Missing settings: " + ", ".join(missing))
    before = db.total_changes
    for name, metric, unit in [
        ("DESK_TEMP", "desk", "°C"), ("DESK_RH", "humidity", "%"),
        ("OUT_TEMP", "outside", "°C"), ("ROOM_CO2", "co2", "ppm")
    ]:
        if not env.get(name):
            continue
        try:
            value, updated = read_entity(env[name], unit)
            store(db, env[name], metric, value, unit, now(), updated)
            print(metric, value, unit)
        except (requests.RequestException, KeyError, TypeError, ValueError):
            print(metric, "unavailable")
    if env.get("SHELLY_HOST"):
        auth = HTTPDigestAuth("admin", env["SHELLY_PASSWORD"])
        url = "http://" + env["SHELLY_HOST"] + "/rpc/Switch.GetStatus"
        r = requests.get(url, params={"id": 0}, auth=auth, timeout=10)
        r.raise_for_status()
        data, stamp = r.json(), now()
        for key, value, unit in [
            ("power", data["apower"], "W"),
            ("energy", data["aenergy"]["total"], "Wh")
        ]:
            store(db, env["SHELLY_ID"], key, float(value), unit, stamp)
            print(key, value, unit)
    if db.total_changes == before:
        raise RuntimeError("No observations saved. Check the collector log.")

def simulate(db):
    for hour, temp, rh, outdoor, co2, watts, wh in [
        (9, 21.4, 48, 8, 730, 52, 12400),
        (10, 22.0, 49, 9, 980, 178, 12510),
        (11, 20.6, 44, 10, 690, 58, 12640)
    ]:
        stamp = f"2026-01-15T{hour:02}:00:00+00:00"
        for source, key, value, unit in [
            ("meter", "desk", temp, "°C"), ("meter", "humidity", rh, "%"),
            ("outdoor", "outside", outdoor, "°C"), ("indoor", "co2", co2, "ppm"),
            ("pc", "power", watts, "W"), ("pc", "energy", wh, "Wh")
        ]:
            store(db, source, key, value, unit, stamp)
    print("Demo · 3 snapshots")

if __name__ == "__main__":
    with sqlite3.connect(dbfile) as db:
        db.execute("""CREATE TABLE IF NOT EXISTS readings(
            source TEXT, metric TEXT, received TEXT, updated TEXT,
            value REAL NOT NULL, unit TEXT,
            PRIMARY KEY(source,metric,received))""")
        if live:
            poll(db)
        else:
            simulate(db)
