from datetime import datetime
from math import isfinite

line = b"probe-1,2026-01-15T09:00:00Z,21.4,C\r\n"

if not line.endswith(b"\n"):
    raise ValueError("Incomplete serial line")

sensor, stamp, raw_value, unit = line.decode("ascii").strip().split(",")
if not stamp.endswith("Z") or unit != "C":
    raise ValueError("Expected UTC and degrees Celsius")

observed = datetime.fromisoformat(stamp)
temperature = float(raw_value)
if not isfinite(temperature):
    raise ValueError("Invalid temperature")

print(sensor, observed.isoformat())
print(f"{temperature:.1f} °C")
