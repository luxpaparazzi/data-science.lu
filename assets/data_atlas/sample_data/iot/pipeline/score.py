"""Simulate scoring at an explicit hour using only lagged features.

Load only the trusted model generated locally by train.py.
"""
import argparse
import json
from pathlib import Path
from pipeline import utc
import joblib
import pandas as pd

OUT = Path(__file__).resolve().parent / "output"

def score(at, features=OUT/"hourly_features.parquet", model_dir=OUT):
    meta = json.loads((model_dir/"model_metadata.json").read_text())
    at = utc(at)
    if pd.Timestamp(at) < pd.Timestamp(meta["calibration_end"]):
        return {"hour": at, "status": "before_model_ready"}
    model = joblib.load(model_dir/"forecast.joblib")
    data = pd.read_parquet(features)
    row = data.loc[data.hour == pd.Timestamp(at), meta["feature_columns"]]
    if len(row) != 1 or row.isna().any().any():
        return {"hour": at, "status": "missing_features"}
    return {"hour": at, "model_version": meta["model_version"],
            "forecast_kwh": round(float(model.predict(row).clip(min=0)[0]), 3)}

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--at", required=True, help="UTC start of forecast hour")
    p.add_argument("--features", type=Path, default=OUT/"hourly_features.parquet")
    p.add_argument("--model-dir", type=Path, default=OUT)
    a = p.parse_args()
    print(json.dumps(score(a.at, a.features, a.model_dir), indent=2))
