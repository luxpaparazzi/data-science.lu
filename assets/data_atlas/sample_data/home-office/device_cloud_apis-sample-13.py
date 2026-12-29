import json, tempfile, time
from pathlib import Path
from os import environ as env
import requests, math

def access_token():
    path = Path(env["ST_TOKEN_FILE"])
    token = json.loads(path.read_text())
    now = time.time()
    if token.get("access_token") and token.get("expires_at", 0) > now + 90:
        return token["access_token"]

    client, secret = env["ST_CLIENT_ID"], env["ST_CLIENT_SECRET"]
    form = {"client_id": client, "grant_type": "refresh_token",
            "refresh_token": token["refresh_token"]}
    r = requests.post("https://api.smartthings.com/oauth/token",
                      auth=(client, secret), data=form, timeout=15)
    r.raise_for_status()
    new = r.json()
    if not new.get("refresh_token") or not new.get("access_token"):
        raise ValueError("Check OAuth grant")
    new["expires_at"] = now + int(new.get("expires_in", 0))
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent,
                                     delete=False) as f:
        json.dump(new, f)
    Path(f.name).replace(path)
    return new["access_token"]

token = env.get("ST_PAT") or access_token()
device = env["ST_DEVICE"]
url = (f"https://api.smartthings.com/v1/devices/{device}"
       "/components/main/capabilities/temperatureMeasurement/status")
r = requests.get(url, timeout=15,
                 headers={"Authorization": "Bearer " + token})
r.raise_for_status()
reading = r.json()["temperature"]
value, unit = reading.get("value"), reading.get("unit")
if type(value) not in (int, float) or not math.isfinite(value):
    raise ValueError("No current temperature")
if unit not in ("C", "F"):
    raise ValueError("Unknown unit")
print(value, unit)
