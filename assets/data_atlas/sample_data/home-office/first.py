from os import environ as env
import math
import requests

url = env["HA_URL"].rstrip("/") + "/api/states/" + env["DESK_TEMP"]
r = requests.get(url, timeout=10,
                 headers={"Authorization": "Bearer " + env["HA_TOKEN"]})
r.raise_for_status()
entity = r.json()
state = entity.get("state")
unit = entity.get("attributes", {}).get("unit_of_measurement")
if state in (None, "unknown", "unavailable"):
    raise SystemExit("No current reading. Check the Meter in Home Assistant.")
if unit not in ("°C", "°F", "K") or not math.isfinite(float(state)):
    raise SystemExit("Check the temperature entity and unit.")
print(state, unit)
