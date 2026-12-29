from os import environ as env
import math, requests

auth = requests.post("https://oauth2.googleapis.com/token", data={
    "client_id": env["GOOGLE_CLIENT_ID"],
    "client_secret": env["GOOGLE_CLIENT_SECRET"],
    "refresh_token": env["GOOGLE_REFRESH_TOKEN"],
    "grant_type": "refresh_token"
}, timeout=15)
auth.raise_for_status()
token = auth.json()["access_token"]

project = env["SDM_PROJECT_ID"]
device = env["SDM_DEVICE_ID"]
base = "https://smartdevicemanagement.googleapis.com/v1"
r = requests.get(
    f"{base}/enterprises/{project}/devices/{device}",
    headers={"Authorization": f"Bearer {token}"}, timeout=15)
r.raise_for_status()
trait = r.json()["traits"]["sdm.devices.traits.Temperature"]
value = trait.get("ambientTemperatureCelsius")
if type(value) not in (int, float) or not math.isfinite(value):
    raise ValueError("No usable ambient temperature")
print(value, "°C")
