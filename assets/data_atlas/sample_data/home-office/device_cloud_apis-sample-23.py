from os import environ as env
import requests, math

base = "https://api2.arduino.cc/iot"
r = requests.post(base + "/v1/clients/token", data={
    "grant_type": "client_credentials",
    "client_id": env["ARDUINO_CLIENT_ID"],
    "client_secret": env["ARDUINO_CLIENT_SECRET"],
    "audience": base
}, timeout=15)
r.raise_for_status()
token = r.json()["access_token"]

thing = env["THING_ID"]
prop = env["PROPERTY_ID"]
r = requests.get(f"{base}/v2/things/{thing}/properties/{prop}",
    headers={"Authorization": "Bearer " + token}, timeout=15)
r.raise_for_status()
prop = r.json()
value = prop.get("last_value")
if type(value) not in (int, float) or not math.isfinite(value):
    raise ValueError("No usable value recorded")
print(prop.get("value_updated_at") or "time unknown", value, "°C")
