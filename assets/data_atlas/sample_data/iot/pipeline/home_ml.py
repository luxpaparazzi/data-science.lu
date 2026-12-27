"""One private local run, from a simulated server to a saved ML evaluation."""
from pathlib import Path
from tempfile import mkdtemp
import sqlite3
import pandas as pd
from building import building, TOKEN, ENTITY
from collectors import get_json, ha_history
from pipeline import SCHEMA, read, hourly_features
from refresh import refresh
from train import train_model
from score import score

def inventory(url, token):
    headers = {"Authorization": f"Bearer {token}"}
    states = get_json(url.rstrip("/") + "/api/states", headers=headers)
    for row in states:
        unit = row["attributes"].get("unit_of_measurement", "")
        print(row["entity_id"], row["state"], unit)

def run():
    out = Path(mkdtemp(prefix="ml-", dir="."))
    print("Folder:", out)
    with sqlite3.connect(out/"history.db") as db:
        db.executescript(SCHEMA)
        with building(read("ha_meter_history.json")[0]) as url:
            inventory(url, TOKEN)
            def fetch(entity, start, end):
                return ha_history(url, TOKEN, entity, start, end)
            first = "2026-01-15T00:00:00Z"
            for day in pd.date_range("2026-01-16", "2026-02-26", tz="UTC"):
                refresh(db, out/"raw", ENTITY, first,
                        day + pd.Timedelta(minutes=1), fetch)
            # Include the final closing boundary.
            refresh(db, out/"raw", ENTITY, first,
                    "2026-02-26T00:02:00Z", fetch)
        data = hourly_features(db, start=first, hours=42*24)
        path = out/"hours.parquet"
        data.to_parquet(path, index=False)
        print("Hours:", len(data), "Known:", data.import_kwh.count())
        assert len(data)==1008 and data.import_kwh.count()==1006
        train_model(path, out)
        result = score("2026-02-20T18:00:00Z", path, out)
        print(result)
        tests = pd.read_csv(out/"scored_test.csv")
        tests["model_version"] = result["model_version"]
        tests.to_sql("evaluation", db, index=False, if_exists="fail")
        print(db.execute("SELECT COUNT(*), SUM(review_flag) FROM evaluation").fetchone())
        assert len(tests)==168
        assert score("2026-02-01T00:00:00Z", path, out)["status"]=="before_model_ready"

if __name__ == "__main__":
    run()
