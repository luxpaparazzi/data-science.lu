from os import environ as env
import math, requests

base = env["HA_URL"].rstrip("/")
entity = env["HA_ENTITY"]

r = requests.get(
    f"{base}/api/states/{entity}",
    headers={"Authorization": "Bearer " + env["HA_TOKEN"]},
    timeout=15
)
r.raise_for_status()
item = r.json()
if item.get("state") in (None, "unknown", "unavailable"):
    raise ValueError("No current state")
raw = item["attributes"].get("current_temperature")
unit = env["HA_TEMP_UNIT"]
if raw is None or isinstance(raw, bool) or unit not in ("°C", "°F"):
    raise ValueError("Check temperature and unit")
value = float(raw)
if not math.isfinite(value):
    raise ValueError("Invalid temperature")
print(item["last_updated"], value, unit)
