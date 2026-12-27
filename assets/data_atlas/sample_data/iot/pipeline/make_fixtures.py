"""Synthetic and deterministic; no connected devices or weather requests."""
from pathlib import Path
import json
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent
F = ROOT / "fixtures"
F.mkdir(exist_ok=True)
def stamp(t):
    return pd.Timestamp(t).isoformat().replace("+00:00", "Z")
def state(entity, t, value, unit):
    return {"entity_id": entity, "state": str(value),
            "attributes": {"unit_of_measurement": unit},
            "last_updated": stamp(t), "last_changed": stamp(t)}

def save(filename, obj):
    (F / filename).write_text(json.dumps(obj, indent=2), encoding="utf-8")

power = [state("sensor.grid_power", f"2026-01-15T06:{m:02}:00Z", v, u)
         for m, v, u in [(0, "420", "W"), (5, "0.62", "kW"),
                         (10, "unavailable", "W"), (15, "800", "W")]]
save("ha_initial.json", [power[:3]])
save("ha_overlap.json", [power[1:]])
save("ha_state.json", power[0])
save("openhab_item.json", {"name": "GridPower", "type": "Number:Power", "state": "420 W"})
save("mqtt_payload.json", {"reading_id": "meter-a-0017",
                          "timestamp": "2026-01-15T06:00:00Z",
                          "value": 0.42, "unit": "kW"})
save("weather_response.json", {"hourly_units":{"temperature_2m":"°C"},
     "hourly":{"time":["2026-01-15T06:00","2026-01-15T07:00"],
               "temperature_2m":[1.5,2.0]}})

rng = np.random.default_rng(42)
hours = pd.date_range("2026-01-15", periods=42*24, freq="h", tz="UTC")
h = hours.hour.to_numpy()
n = len(hours)
temp = (5 + 2.8*np.sin(2*np.pi*(h-9)/24) + 2*np.sin(np.arange(n)*2*np.pi/(24*8))
        + rng.normal(0,.35,n))
kwh = (0.32 + .07*np.maximum(0, 10-temp)
       + .37*((h>=6)&(h<=8)) + .66*((h>=17)&(h<=21))
       + rng.normal(0,.055,n))
# One unusual energy interval in the final test period, not proof of failure.
outlier = pd.Timestamp("2026-02-20T18:00:00Z")
kwh[hours.get_loc(outlier)] += 2.8
kwh = np.round(np.maximum(.05,kwh),2)
counter = np.r_[1200.,1200.+np.cumsum(kwh)]
boundaries = pd.date_range(hours[0], periods=n+1, freq="h")
gap = pd.Timestamp("2026-02-02T18:00:00Z")
rows = [state("sensor.grid_import", t, f"{v:.2f}", "kWh")
        for t,v in zip(boundaries,counter) if t != gap]
save("ha_meter_history.json", [rows])
pd.DataFrame({"hour": [stamp(t) for t in hours],
              "temp_c":temp.round(2)}).to_csv(F/"weather_hourly.csv", index=False)
print(f"Generated {len(rows)} meter states; {n} weather rows; {len(power)} sample states.")
