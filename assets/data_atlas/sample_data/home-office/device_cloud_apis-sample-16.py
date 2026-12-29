from os import environ as env
import requests

base = env["HOMEY_URL"].rstrip("/")
r = requests.get(base + "/api/manager/devices/device",
    headers={"Authorization": "Bearer " + env["HOMEY_KEY"]},
    timeout=15)
r.raise_for_status()

for key, device in r.json().items():
    if "measure_temperature" in (device.get("capabilitiesObj") or {}):
        print(key, device["name"])
