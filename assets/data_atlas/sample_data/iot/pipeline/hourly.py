"""Private hourly job. Default is manual replay. No retraining or device actions."""
import argparse, json, os, sqlite3
from pathlib import Path
import pandas as pd
from collectors import ha_history
from pipeline import SCHEMA, hourly_features
from refresh import refresh
from score import score

def tick(folder, now, live=False):
    now = pd.Timestamp(now).tz_convert("UTC")
    hour = now.floor("h")
    meta = json.loads((folder/"model_metadata.json").read_text())
    source = "home" if live else "ha_local"
    entity = os.environ["HA_ENTITY"] if live else "sensor.grid_import"
    weather = folder/"weather.csv" if live else Path("fixtures/weather_hourly.csv")
    dbfile = folder/("private.db" if live else "history.db")
    log = folder/("live" if live else "replay")
    log.mkdir(exist_ok=True)
    with sqlite3.connect(dbfile) as db:
        db.executescript(SCHEMA)
        if live:
            def fetch(entity, start, end):
                return ha_history(os.environ["HA_URL"], os.environ["HA_TOKEN"],
                                  entity, start, end)
            refresh(db, folder/"raw", entity, os.environ["HA_INITIAL"], now,
                    fetch, source=source, catalogue={entity:"kWh"})
        data = hourly_features(db, start=hour-pd.Timedelta(hours=25),
                               hours=26, source=source, entity=entity,
                               weather_path=weather)
    # Hide all labels and temperatures that belong to unfinished hours.
    data.loc[data.hour>=hour, ["import_kwh","temp_c"]] = float("nan")
    data.to_parquet(log/"recent.parquet", index=False)
    def name(t):
        return log/(t.strftime("%Y%m%d-%H")+".json")
    # Check the prior hour and retry evaluations delayed by a missing reading.
    for t, actual in data.loc[data.hour<hour, ["hour","import_kwh"]].itertuples(index=False):
        file = name(t)
        if not file.exists():
            continue
        row = json.loads(file.read_text())
        if "actual" in row:
            continue
        if pd.isna(actual):
            print(t, "pending actual")
            continue
        error = abs(actual - row["forecast_kwh"])
        row.update(actual=actual, error=error, review=error>row["threshold_kwh"])
        tmp=file.with_suffix(".tmp")
        tmp.write_text(json.dumps(row))
        tmp.replace(file)
        print(t.strftime("%H:%M"), "actual %.3f | error %.3f | review %s" %
              (actual, error, row["review"]))
    if name(hour).exists():
        print("Already saved")
        return
    if now.minute > 10:
        print("Scoring window closed")
        return
    result = score(hour, log/"recent.parquet", folder)
    if "forecast_kwh" not in result:
        print(result["status"])
        return
    result.update(issued_at=now.isoformat(),threshold_kwh=meta["threshold_kwh"])
    with name(hour).open("x") as f:
        json.dump(result,f)
    print(hour.strftime("%H:%M"), "estimate %.3f kWh" % result["forecast_kwh"])

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("folder", type=Path)
    g=p.add_mutually_exclusive_group(required=True)
    g.add_argument("--at")
    g.add_argument("--live",action="store_true")
    args=p.parse_args()
    tick(args.folder, pd.Timestamp.now(tz="UTC") if args.live else args.at, args.live)
