"""Reproducible local ingest -> normalise -> hourly feature materialisation."""
import json
import math
import sqlite3
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent
F = ROOT / "fixtures"
OUT = ROOT / "output"
SCHEMA = """
CREATE TABLE IF NOT EXISTS observation (
    source TEXT NOT NULL, entity TEXT NOT NULL, observed_at TEXT NOT NULL,
    value REAL, unit TEXT NOT NULL, quality TEXT NOT NULL,
    original_state TEXT NOT NULL, original_unit TEXT,
    raw_json TEXT NOT NULL, PRIMARY KEY (source, entity, observed_at)
);
CREATE TABLE IF NOT EXISTS checkpoint (
    source TEXT NOT NULL, entity TEXT NOT NULL, covered_until TEXT NOT NULL,
    PRIMARY KEY (source, entity)
);
"""
INSERT = """
INSERT INTO observation VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
ON CONFLICT(source, entity, observed_at) DO NOTHING;
"""
CHECKPOINT = """
INSERT INTO checkpoint VALUES (?, ?, ?)
ON CONFLICT(source, entity) DO UPDATE SET
  covered_until = MAX(covered_until, excluded.covered_until);
"""


def utc(t):
    time = pd.Timestamp(t)
    if time.tzinfo is None:
        raise ValueError("Source timestamp lacks timezone")
    return time.tz_convert("UTC").isoformat(timespec="microseconds")


CATALOGUE = {"sensor.grid_power": "kW", "sensor.grid_import": "kWh"}

def normalise(state, source="ha_local", catalogue=CATALOGUE):
    entity = state["entity_id"]
    time = utc(state["last_updated"])
    raw = state["state"]
    unit = state["attributes"].get("unit_of_measurement")
    canonical = catalogue[entity]
    quality, value = "valid", None
    if raw in ("unknown", "unavailable"):
        quality = raw
    else:
        try:
            number = float(raw)
            if not math.isfinite(number):
                raise ValueError("Non-finite measurement")
            if unit == "W" and canonical == "kW":
                value = number / 1000
            elif unit == "Wh" and canonical == "kWh":
                value = number / 1000
            elif unit == canonical:
                value = number
            else:
                quality = "unsupported_unit"
        except (ValueError, TypeError):
            quality = "invalid_value"
    return (source, entity, time, value, canonical, quality,
            raw, unit, json.dumps(state, sort_keys=True))


def ingest(db, groups, entity, start, end, *, source="ha_local",
           catalogue=CATALOGUE):
    """Process a bounded successful response; restart/overlap is safe.

    The checkpoint is an attempted coverage boundary, not a guarantee of
    completeness. A real feed needs independent expected-cadence checks.
    """
    if entity not in catalogue or not source:
        raise ValueError("Configure a source instance and entity unit")
    if not isinstance(groups, list) or not all(isinstance(g, list) for g in groups):
        raise ValueError("Malformed history response")
    begin, stop = utc(start), utc(end)
    if begin >= stop:
        raise ValueError("Empty window")
    # Explicit transaction on one writer connection.
    inserted = 0
    with db:
        for group in groups:
            for state in group:
                row = normalise(state, source, catalogue)
                if row[1] != entity:
                    raise ValueError("Unexpected entity in selected feed")
                # HA may include the state preceding the request start.
                if not begin <= row[2] < stop:
                    continue
                cursor = db.execute(INSERT, row)
                if cursor.rowcount == 0:
                    old = db.execute(
                        "SELECT value,unit,quality,original_state,original_unit "
                        "FROM observation WHERE source=? AND entity=? AND observed_at=?",
                        row[:3]).fetchone()
                    if tuple(old) != tuple(row[3:8]):
                        raise ValueError("Conflicting observation key; review source")
                inserted += cursor.rowcount
        # This advances only when every write (including unknown values) succeeds.
        db.execute(CHECKPOINT, (source, entity, stop))
    return inserted


def hourly_features(db, *, start="2026-01-15T00:00:00Z", hours=42*24,
                    source="ha_local", entity="sensor.grid_import",
                    weather_path=F/"weather_hourly.csv"):
    """Exact boundary counter only; weather must be available as-of scoring."""
    if hours < 1 or pd.Timestamp(utc(start)) != pd.Timestamp(utc(start)).floor("h"):
        raise ValueError("Use a UTC hour boundary and positive number of hours")
    raw = pd.read_sql_query("""
        SELECT observed_at, value FROM observation
        WHERE source=? AND entity=? AND unit='kWh' ORDER BY observed_at
    """, db, params=(source, entity), parse_dates=["observed_at"])
    bounds = pd.date_range(pd.Timestamp(utc(start)), periods=hours+1, freq="h")
    meter = raw.set_index("observed_at")["value"].reindex(bounds)
    # Cumulative readings -> exact hourly intervals. No interpolation of gaps.
    kwh = meter.diff().iloc[1:].to_numpy()
    df = pd.DataFrame({"hour": bounds[:-1], "import_kwh": kwh})
    df.loc[df.import_kwh < 0, "import_kwh"] = float("nan")
    weather = pd.read_csv(weather_path)
    weather["hour"] = pd.to_datetime(weather.hour.map(utc), utc=True)
    weather["temp_c"] = pd.to_numeric(weather.temp_c, errors="raise")
    weather.loc[~weather.temp_c.map(lambda v: math.isfinite(v)), "temp_c"] = float("nan")
    df = df.merge(weather, on="hour", how="left", validate="one_to_one")
    # Assumption in this synthetic example: lagged temperature and completed
    # counter state are available at scoring time. Real archives need availability checks.
    df["lag_1"] = df.import_kwh.shift(1)
    df["lag_24"] = df.import_kwh.shift(24)
    df["temp_lag_1"] = df.temp_c.shift(1)
    import numpy as np
    df["hour_sin"] = np.sin(2*np.pi*df.hour.dt.hour/24)
    df["hour_cos"] = np.cos(2*np.pi*df.hour.dt.hour/24)
    return df


def read(name):
    return json.loads((F/name).read_text())


def main():
    OUT.mkdir(exist_ok=True)
    # Separate temporary demo DB so rerunning starts with a known test input.
    path = OUT / "observations.sqlite"
    path.unlink(missing_ok=True)
    db = sqlite3.connect(path)
    db.executescript(SCHEMA)
    start, end, later = ("2026-01-15T06:00:00Z",
                         "2026-01-15T06:15:00Z", "2026-01-15T06:20:00Z")
    a = ingest(db, read("ha_initial.json"), "sensor.grid_power", start, end)
    b = ingest(db, read("ha_initial.json"), "sensor.grid_power", start, end)
    c = ingest(db, read("ha_overlap.json"), "sensor.grid_power",
               "2026-01-15T06:05:00Z", later)
    print(f"First batch: {a} inserted; retry: {b}; overlapping catch-up: {c}")
    for t, v, u, q in db.execute(
        "SELECT observed_at,value,unit,quality FROM observation ORDER BY observed_at"
    ):
        print(t[11:16], "NULL" if v is None else f"{v:.2f}", u, q)
    print("Checkpoint:", db.execute("SELECT covered_until FROM checkpoint").fetchone()[0])
    count = ingest(db, read("ha_meter_history.json"), "sensor.grid_import",
                   "2026-01-15T00:00:00Z", "2026-02-26T01:00:00Z")
    df = hourly_features(db)
    # Columnar analytical snapshot; keep full expected grid and nullable values.
    df.to_parquet(OUT/"hourly_features.parquet", index=False)
    print(f"Meter boundary records: {count}; hourly rows: {len(df)}")
    print(f"Valid interval energy: {df.import_kwh.notna().sum()} / {len(df)}")
    print("Unknown interval starts:", ", ".join(df.loc[df.import_kwh.isna(),"hour"]
          .dt.strftime("%Y-%m-%d %H:%M UTC")))
    print("Export: output/hourly_features.parquet")
    db.close()


if __name__ == "__main__":
    main()
