from os import environ as env
import requests, math

base = env["BLYNK_BASE"].rstrip("/")
try:
    r = requests.get(base + "/external/api/get", params={
        "token": env["BLYNK_TOKEN"],
        "dataStreamId": env["BLYNK_STREAM"]
    }, timeout=15, allow_redirects=False)
except requests.RequestException:
    raise RuntimeError("Blynk connection failed") from None
if r.status_code != 200:
    raise RuntimeError(f"Blynk HTTP {r.status_code}")
value = float(r.text.strip())
if not math.isfinite(value):
    raise ValueError("No usable temperature")
print(value, "°C")
