"""Create a feature grid for an existing private database and weather CSV."""
import argparse
import sqlite3
from pathlib import Path
from pipeline import hourly_features

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--db", type=Path, required=True)
    p.add_argument("--source", required=True)
    p.add_argument("--entity", required=True)
    p.add_argument("--start", required=True)
    p.add_argument("--hours", type=int, required=True)
    p.add_argument("--weather", type=Path, required=True)
    p.add_argument("--output", type=Path, required=True)
    a = p.parse_args()
    with sqlite3.connect(a.db.resolve().as_uri() + "?mode=ro", uri=True) as db:
        features = hourly_features(db, start=a.start, hours=a.hours, source=a.source,
                                   entity=a.entity, weather_path=a.weather)
    with a.output.open("xb") as file:
        features.to_parquet(file, index=False)
    print(f"Expected hours: {len(features)}; known import: {features.import_kwh.count()}")
