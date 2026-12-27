"""From a private directory run python convert.py runs.json or python convert.py run.fit.
Install pandas and garmin-fit-sdk for FIT. Existing outputs are protected.
"""
import json
import sys
from pathlib import Path
import pandas as pd

def recording(records):
    df = pd.DataFrame(records).reindex(columns=["timestamp", "heart_rate", "enhanced_speed", "speed"])
    time = pd.to_datetime(df.timestamp, utc=True, errors="coerce")
    if not time.notna().any():
        raise ValueError("No timestamped samples")
    return pd.DataFrame({
        "elapsed_s": (time - time.min()).dt.total_seconds(),
        "heart_rate_bpm": df.heart_rate,
        "speed_m_s": df.enhanced_speed.combine_first(df.speed)
    }).dropna(subset=["elapsed_s"]).sort_values("elapsed_s")

def summaries(rows):
    df = pd.DataFrame(rows).reindex(columns=["activityId", "distance", "duration"])
    df["distance_km"] = df.distance / 1000
    df["minutes"] = df.duration / 60
    df["min_per_km"] = df.minutes / df.distance_km.where(df.distance_km > 0)
    return df[["activityId", "distance_km", "minutes", "min_per_km"]]

if __name__ == "__main__":
    path = Path(sys.argv[1])
    if path.suffix.lower() == ".fit":
        from garmin_fit_sdk import Decoder, Stream
        messages, errors = Decoder(Stream.from_file(str(path))).read()
        if errors:
            raise ValueError(errors)
        recording(messages["record_mesgs"]).to_csv("recording.csv", index=False, mode="x")
    elif path.suffix.lower() == ".json":
        summaries(json.loads(path.read_text())).to_csv("runs.csv", index=False, mode="x")
    else:
        raise ValueError("Supply the Garmin activity list JSON or an extracted FIT file")
