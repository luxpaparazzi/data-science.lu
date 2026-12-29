from os import environ as env
import requests
import time, math

base = "https://api.sensorpush.com/api/v1"
def post(route, data, headers=None):
    r = requests.post(base + route, json=data,
                      headers=headers, timeout=15)
    r.raise_for_status()
    return r.json()

auth = post("/oauth/authorize", {
    "email": env["SP_EMAIL"], "password": env["SP_PASSWORD"]})
time.sleep(61)
access = post("/oauth/accesstoken", {
    "authorization": auth["authorization"]})

sensor = env["SP_SENSOR"]
time.sleep(61)
data = post("/samples", {"sensors": [sensor], "limit": 1},
            {"Authorization": access["accesstoken"]})
rows = data["sensors"].get(sensor, [])
if not rows:
    raise ValueError("No sample returned")
row = rows[0]
value = row.get("temperature")
if type(value) not in (int, float) or not math.isfinite(value):
    raise ValueError("No usable temperature")
print(row["observed"], round((value - 32) * 5 / 9, 1), "°C")
