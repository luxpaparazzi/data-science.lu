"""Time-ordered model training, calibration and scoring on the same features."""
from pathlib import Path
import argparse
import hashlib
import json
import joblib
import pandas as pd
import sklearn
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "output"
FEATURES = ["lag_1", "lag_24", "temp_lag_1", "hour_sin", "hour_cos"]
TARGET = "import_kwh"
TRAIN_END = "2026-02-12T00:00:00Z"
VALID_END = "2026-02-19T00:00:00Z"


def train_model(features_path, out, training_end=TRAIN_END, calibration_end=VALID_END):
    from pipeline import utc
    training_end, calibration_end = utc(training_end), utc(calibration_end)
    if training_end >= calibration_end:
        raise ValueError("Training must finish before calibration")
    data = pd.read_parquet(features_path).sort_values("hour")
    if data.hour.duplicated().any():
        raise ValueError("Duplicate hour")
    valid = data.dropna(subset=FEATURES + [TARGET]).copy()
    train = valid[valid.hour < training_end]
    calibration = valid[(valid.hour >= training_end) & (valid.hour < calibration_end)]
    test = valid[valid.hour >= calibration_end].copy()

    if min(len(train), len(calibration), len(test)) == 0:
        raise ValueError("Each time split must have eligible rows")
    model = make_pipeline(StandardScaler(), Ridge(alpha=1.0))
    model.fit(train[FEATURES], train[TARGET])
    cal_error = (calibration[TARGET] - model.predict(calibration[FEATURES]).clip(min=0)).abs()
    threshold = float(cal_error.quantile(.95))

    test["predicted_kwh"] = model.predict(test[FEATURES]).clip(min=0)
    test["abs_error_kwh"] = (test[TARGET] - test.predicted_kwh).abs()
    test["review_flag"] = test.abs_error_kwh > threshold
    baseline = mean_absolute_error(test[TARGET], test.lag_24)
    model_mae = mean_absolute_error(test[TARGET], test.predicted_kwh)
    anomaly = test.loc[test.hour == "2026-02-20T18:00:00Z"]

    meta = {"feature_columns": FEATURES, "target": TARGET, "training_end": training_end,
            "calibration_end": calibration_end, "threshold_kwh": threshold,
            "sklearn_version": sklearn.__version__, "model_version": hashlib.sha256(Path(features_path).read_bytes() +
               f"{training_end}|{calibration_end}|{sklearn.__version__}|ridge-1.0".encode()).hexdigest()[:12],
            "model_mae_kwh": model_mae, "baseline_mae_kwh": baseline,
            "n_train": len(train), "n_calibration": len(calibration), "n_test": len(test),
            "n_flags": int(test.review_flag.sum())}
    out.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, out/"forecast.joblib")
    (out/"model_metadata.json").write_text(json.dumps(meta, indent=2))
    test[["hour",TARGET,"lag_24","predicted_kwh","abs_error_kwh","review_flag"]].to_csv(
        out/"scored_test.csv", index=False)
    print(f"Training: {len(train)}; calibration: {len(calibration)}; test: {len(test)} hours")
    print(f"Same-hour-yesterday baseline MAE: {baseline:.3f} kWh")
    print(f"Ridge one-hour-ahead MAE: {model_mae:.3f} kWh")
    print(f"Calibration 95th-percentile residual: {threshold:.3f} kWh")
    print(f"Test review flags: {meta['n_flags']}/{len(test)}")
    if len(anomaly) == 1 and features_path == OUT/"hourly_features.parquet":
        a = anomaly.iloc[0]
        print(f"Injected unusual hour: observed={a[TARGET]:.2f}, "
              f"predicted={a.predicted_kwh:.2f} kWh; flag={a.review_flag}")
    print("Versioned model + metadata + scored_test.csv saved locally.")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--features", type=Path, default=OUT/"hourly_features.parquet")
    p.add_argument("--out", type=Path, default=OUT)
    p.add_argument("--train-end", default=TRAIN_END)
    p.add_argument("--calibration-end", default=VALID_END)
    a = p.parse_args()
    train_model(a.features, a.out, a.train_end, a.calibration_end)
