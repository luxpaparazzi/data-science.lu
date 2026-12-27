"""Convert a GMT Open-Meteo archive response into validated UTC hourly records."""
import argparse
import json
from pathlib import Path
import pandas as pd

def weather_table(payload):
    if payload.get("utc_offset_seconds", 0) != 0:
        raise ValueError("Request timezone=GMT")
    if payload["hourly_units"]["temperature_2m"] != "°C":
        raise ValueError("Request temperature_unit=celsius")
    hourly = payload["hourly"]
    df = pd.DataFrame({"hour": pd.to_datetime(hourly["time"], utc=True),
                       "temp_c": pd.to_numeric(hourly["temperature_2m"])})
    if df.hour.isna().any() or df.hour.duplicated().any() or not (df.hour == df.hour.dt.floor("h")).all():
        raise ValueError("Expected distinct hourly timestamps")
    return df.sort_values("hour")

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("input", type=Path)
    p.add_argument("output", type=Path)
    a = p.parse_args()
    with a.output.open("x", encoding="utf-8") as handle:
        weather_table(json.loads(a.input.read_text())).to_csv(handle, index=False)
