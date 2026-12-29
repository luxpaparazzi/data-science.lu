from os import environ as env
import requests, math

from urllib.parse import quote

base = env["OPENHAB_URL"].rstrip("/")
item = quote(env["OPENHAB_ITEM"], safe="")
r = requests.get(f"{base}/rest/items/{item}/state",
                 auth=(env["OPENHAB_TOKEN"], ""),
                 headers={"Accept": "text/plain"}, timeout=15)
r.raise_for_status()
text = r.text.strip()
if not text or text in {"NULL", "UNDEF"}:
    raise ValueError("Missing state")
number, unit = text.rsplit(maxsplit=1)
if not math.isfinite(float(number)) or unit not in ("°C", "°F"):
    raise ValueError("Check temperature and unit")
print(text)
