import pandas as pd

base = "sample_data/iot/"
weather = pd.read_csv(base + "weather.csv", parse_dates=["hour"])
tariff = pd.read_csv(base + "tariff.csv", parse_dates=["hour"])
boundaries = pd.date_range("2026-01-15", periods=25, freq="h", tz="UTC")

for filename in ("meter.csv", "meter_missing.csv"):
    meter = pd.read_csv(base + filename, parse_dates=["timestamp"])
    # Match the expected boundary grid before differencing.
    counter = meter.set_index("timestamp", verify_integrity=True)
    values = counter["meter_kwh"].reindex(boundaries)
    hourly = pd.DataFrame({
        "hour": boundaries[:-1],
        "import_kwh": values.diff().iloc[1:].to_numpy().round(2)
    })
    # No counter resets are expected in this illustrative dataset.
    hourly.loc[hourly["import_kwh"] < 0, "import_kwh"] = float("nan")
    hourly = hourly.merge(weather, on="hour", how="left", validate="one_to_one")
    hourly = hourly.merge(tariff, on="hour", how="left", validate="one_to_one")
    hourly["variable_cost_eur"] = hourly.import_kwh * hourly.eur_per_kwh

    print(filename)
    print("Valid intervals:", hourly.import_kwh.count(), "/ 24")
    print("Valid-hour import (kWh):", f"{hourly.import_kwh.sum():.2f}")
    print("Valid-hour cost (EUR):", f"{hourly.variable_cost_eur.sum():.2f}")
    print("Daily counter change (kWh):", f"{values.iloc[-1]-values.iloc[0]:.2f}")
