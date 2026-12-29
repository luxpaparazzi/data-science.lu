from os import environ as env
from hashlib import md5
import time, uuid, requests, math

base = env["AQ_BASE"].rstrip("/")
headers = {
    "Accesstoken": env["AQ_TOKEN"],
    "Appid": env["AQ_APP_ID"],
    "Keyid": env["AQ_KEY_ID"],
    "Nonce": uuid.uuid4().hex,
    "Time": str(int(time.time() * 1000))
}
params = "&".join(f"{k}={headers[k]}" for k in sorted(headers))
signed = (params + env["AQ_APP_KEY"]).lower()
headers["Sign"] = md5(signed.encode()).hexdigest()

trait = env["AQ_TRAIT"]
query = {
    "deviceId": env["AQ_DEVICE"],
    "endpointId": int(env["AQ_ENDPOINT"]),
    "functionCode": env["AQ_FUNCTION"],
    "traitCodes": [trait]
}
r = requests.post(base + "/devices/trait/read",
                  headers=headers, json={"data": [query]}, timeout=15)
r.raise_for_status()
response = r.json()
if response["code"] != 0:
    raise RuntimeError(response.get("message"))
row, = response["data"]
for key in ("deviceId", "endpointId", "functionCode"):
    if row.get(key) != query[key]:
        raise ValueError(f"Unexpected {key}")
value = row.get("value")
if (row.get("traitCode") != trait or type(value) not in (int, float)
        or not math.isfinite(value)):
    raise ValueError("Expected the selected numeric trait")
print("Raw value", value)
