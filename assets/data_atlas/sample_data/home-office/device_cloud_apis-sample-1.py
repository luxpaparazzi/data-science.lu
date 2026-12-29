from os import environ as env
import requests, math

import base64, hashlib, hmac, time, uuid

token = env["SB_TOKEN"]
nonce = str(uuid.uuid4())
stamp = str(int(time.time() * 1000))
msg = (token + stamp + nonce).encode()
digest = hmac.new(env["SB_SECRET"].encode(), msg,
                  hashlib.sha256).digest()
headers = {"Authorization": token, "t": stamp,
           "nonce": nonce, "sign": base64.b64encode(digest).decode()}

device = env["SB_DEVICE"]
r = requests.get(
    f"https://api.switch-bot.com/v1.1/devices/{device}/status",
    headers=headers, timeout=15
)
r.raise_for_status()
reply = r.json()
if reply["statusCode"] != 100:
    raise RuntimeError(reply["message"])
value = reply["body"].get("temperature")
if type(value) not in (float, int) or not math.isfinite(value):
    raise ValueError("No usable temperature")
print(value, "°C")
