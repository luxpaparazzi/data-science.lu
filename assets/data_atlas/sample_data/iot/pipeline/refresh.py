"""One private scheduled batch: recover overlap, keep raw response, commit."""

import argparse
import json
import os
import sqlite3
import time
from pathlib import Path
import pandas as pd
from collectors import ha_history
from pipeline import SCHEMA, ingest, utc, CATALOGUE

def refresh(db, raw_dir, entity, initial, now, fetch, *,
            source="ha_local", catalogue=CATALOGUE):
    """Call only one bounded window per run. Hold a scheduler-level lock."""
    if not source or entity not in catalogue:
        raise ValueError("Configure a source instance and entity unit")
    initial, now = utc(initial), utc(now)
    row = db.execute(
        "SELECT covered_until FROM checkpoint WHERE source=? AND entity=?",
        (source, entity)).fetchone()
    previous = pd.Timestamp(row[0]) if row else pd.Timestamp(initial)
    # Re-read a small overlap after restart, bounded to one day of history.
    start = max(pd.Timestamp(initial), previous - pd.Timedelta(minutes=10))
    stop = min(pd.Timestamp(now).floor("min") - pd.Timedelta(minutes=1),
               previous + pd.Timedelta(days=1))
    if stop <= previous:
        return 0
    history = fetch(entity, utc(start), utc(stop))
    if not isinstance(history,list) or not all(isinstance(g,list) for g in history):
        raise ValueError("Malformed history response")
    # Keep a raw payload before the database transaction. If a batch fails,
    # this remains available for diagnosis/replay. Do not write to a public path.
    raw_dir.mkdir(parents=True, exist_ok=True)
    file = raw_dir / f"history-{time.time_ns()}.json"
    with file.open("x", encoding="utf-8") as handle:
        json.dump({"source": source, "entity": entity, "requested_start": utc(start),
                   "requested_end": utc(stop), "received_at": utc(pd.Timestamp.now(tz="UTC")),
                   "payload": history}, handle)
        handle.flush()
        os.fsync(handle.fileno())
    return ingest(db, history, entity, utc(start), utc(stop),
                  source=source, catalogue=catalogue)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--db", type=Path, required=True)
    p.add_argument("--raw-dir", type=Path, required=True)
    p.add_argument("--entity", required=True)
    p.add_argument("--initial", required=True)
    p.add_argument("--source", required=True, help="Stable source instance ID")
    p.add_argument("--unit", required=True, choices=["kW", "kWh"])
    a = p.parse_args()
    with sqlite3.connect(a.db) as db:
        db.executescript(SCHEMA)
        def fetch(entity, start, end):
            return ha_history(os.environ["HA_URL"], os.environ["HA_TOKEN"],
                              entity, start, end)
        inserted = refresh(db, a.raw_dir, a.entity, a.initial,
                           pd.Timestamp.now(tz="UTC"), fetch,
                           source=a.source, catalogue={a.entity: a.unit})
        print(f"Inserted {inserted} observations.")
