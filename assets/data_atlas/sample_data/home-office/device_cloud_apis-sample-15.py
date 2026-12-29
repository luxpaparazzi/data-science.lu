from os import environ as env
import requests, math

base = env["HOMEY_URL"].rstrip("/")
r = requests.get(base + "/api/manager/devices/device",
    headers={"Authorization": "Bearer " + env["HOMEY_KEY"]},
    timeout=15)
r.raise_for_status()

key = env["HOMEY_DEVICE"]
device = r.json()[key]
if device.get("available") is not True:
    raise ValueError("Device availability unconfirmed")
sensor = device["capabilitiesObj"]["measure_temperature"]
value, unit = sensor.get("value"), sensor.get("units")
if type(value) not in (float, int) or not math.isfinite(value):
    raise ValueError("Missing or invalid temperature")
if unit not in ("°C", "°F"):
    raise ValueError("Check the configured unit")
print(key, value, unit, sensor.get("lastUpdated") or "time unknown")
