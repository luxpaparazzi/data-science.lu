"""Reproduce the two training fixtures in a new location. Requires pandas, numpy and pyarrow."""
from pathlib import Path
import numpy as np
import pandas as pd
from benchmark_storage import dataset

def generate(folder):
    folder.mkdir(parents=True, exist_ok=False)
    run = dataset(days=1).iloc[:3300].copy()
    # Normalise the speed samples to 10 km at one-second intervals.
    values = run.speed_m_s.to_numpy()
    speed = np.round(values * 10000000 / values.sum()).astype(int)
    delta = int(10000000 - speed.sum())
    speed[:abs(delta)] += np.sign(delta)
    assert speed.sum() == 10000000
    run["speed_m_s"] = speed / 1000
    run["elapsed_s"] = np.arange(len(run), dtype=float)
    run[["elapsed_s", "heart_rate_bpm", "speed_m_s"]].to_csv(folder/"recording.csv", index=False)
    rng = np.random.default_rng(42)
    distance = rng.integers(4, 17, 80)
    climb = rng.integers(0, 360, 80)
    duration = 5.4 * distance + 0.035 * climb + rng.normal(0, 2.1, 80)
    sessions = pd.DataFrame({
        "date": pd.date_range("2026-01-01", periods=80, freq="3D"),
        "distance_km": distance,
        "climb_m": climb,
        "minutes": duration.round(2)
    })
    sessions.to_csv(folder/"sessions.csv", index=False)

if __name__ == "__main__":
    generate(Path("synthetic_training"))
