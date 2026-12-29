from os import environ as env
import math
import requests

base = env["HA_URL"].rstrip("/")
entity = env["HA_ENTITY"]
r = requests.get(
    f"{base}/api/states/{entity}",
    headers={"Authorization": "Bearer " + env["HA_TOKEN"]},
    timeout=15
)
r.raise_for_status()
item = r.json()
unit = item.get("attributes", {}).get("unit_of_measurement")
if unit not in ("°C", "°F", "K"):
    raise ValueError("Check the temperature entity and unit")
try:
    value = float(item["state"])
except (TypeError, ValueError) as err:
    raise ValueError("No current measurement") from err
if not math.isfinite(value):
    raise ValueError("Invalid temperature")
print(item["last_updated"], value, unit)
