from datetime import datetime, timezone
import math
from os import environ as env
from tuya_connector import TuyaOpenAPI

api = TuyaOpenAPI(env["TUYA_ENDPOINT"],
                  env["TUYA_ID"], env["TUYA_SECRET"])
if not api.connect()["success"]:
    raise RuntimeError("Check cloud project credentials")

device = env["TUYA_DEVICE"]
reply = api.get(f"/v2.0/cloud/thing/{device}/shadow/properties")
if not reply["success"]:
    raise RuntimeError(reply.get("msg"))
p = next((p for p in reply["result"]["properties"]
          if p["code"] == env["TUYA_CODE"]), None)
if not p or type(p.get("value")) not in (int, float):
    raise ValueError("Missing or non-numeric temperature")
value = p["value"] / 10**int(env["TUYA_SCALE"])
unit = env["TUYA_UNIT"]
if unit not in ("°C", "°F") or not math.isfinite(value):
    raise ValueError("Check unit and value")
utc = datetime.fromtimestamp(p["time"] / 1000, timezone.utc)
print(utc.isoformat(), value, unit)
