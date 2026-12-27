"""Offline Home Assistant integration walk-through. Times are UTC."""
import sqlite3, argparse
from pathlib import Path
from tempfile import mkdtemp
import pandas as pd
from building import at, state, building, READINGS, ENTITY, TOKEN
from frames import Socket
from collectors import ha_current, ha_history, ha_events
from refresh import refresh
from pipeline import SCHEMA, hourly_features

def run(gap=False, conflict=False):
    folder = Path(mkdtemp(prefix="run-", dir="."))
    rows = [r for r in READINGS if not gap or r["last_updated"] != at(7)]
    with building(rows) as url:
        current = ha_current(url, TOKEN, ENTITY)
        def fetch(entity, start, end):
            return ha_history(url, TOKEN, entity, start, end)
        print("Current state:", current["state"], "kWh")
        socket = Socket([READINGS[0], READINGS[2]])
        live = list(ha_events(socket, ENTITY, limit=2))
        seen = {r["last_updated"] for r in live}
        print("Live:", sorted(t[11:16] for t in seen))
        def update(clock):
            with sqlite3.connect(folder/"history.db") as db:
                db.executescript(SCHEMA)
                return refresh(db, folder/"raw", ENTITY, at(6), clock, fetch)
        print("First insert:", update("2026-01-15T08:06:00Z"))
        if conflict:
            rows[:] = [state(9,105), state(8,999)]
            try:
                update("2026-01-15T10:06:00Z")
            except ValueError as exc:
                if "Conflicting observation" not in str(exc):
                    raise
                with sqlite3.connect(folder/"history.db") as db:
                    n = db.execute("SELECT COUNT(*) FROM observation").fetchone()[0]
                    stop = db.execute("SELECT covered_until FROM checkpoint").fetchone()[0]
                    print("Rollback:", n, "rows at", stop[11:16])
                    assert n == (2 if gap else 3) and stop[11:16]=="08:05"
            else:
                raise AssertionError("Expected a conflict")
            rows[:] = READINGS[2:]
        print("Next insert:", update("2026-01-15T10:06:00Z"))
    with sqlite3.connect(folder/"history.db") as db:
        times = db.execute("SELECT observed_at FROM observation ORDER BY 1")
        recovered = [t[11:16] for t, in times if t[11:16] < '08:05'
                     and pd.Timestamp(t) not in {pd.Timestamp(x) for x in seen}]
        print("Recovered in first window:", recovered)
        data = hourly_features(db, start=at(6), hours=4)
        data.to_parquet(folder/"hours.parquet", index=False)
    report = pd.read_parquet(folder/"hours.parquet")
    print("Hourly kWh:", report.import_kwh.tolist())
    prediction = report.loc[report.hour == pd.Timestamp(at(8)), "lag_1"].item()
    print("08:00 baseline:", "skip" if pd.isna(prediction) else prediction)
    assert recovered == ([] if gap else ["07:00"])
    assert report.import_kwh.fillna(-1).tolist()==([-1,-1,1,2] if gap else [1,3,1,2])
    assert pd.isna(prediction) if gap else prediction==3
    print("Files:", folder)

if __name__ == "__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--gap",action="store_true")
    p.add_argument("--conflict",action="store_true")
    run(**vars(p.parse_args()))
