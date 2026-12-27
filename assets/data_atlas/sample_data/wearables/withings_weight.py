"""Authorised local example. Run in a private folder. https://developer.withings.com/developer-guide/v3/integration-guide/public-health-data-api/data-api/fetch-data-example/"""
import os, csv, io, json
from pathlib import Path
import requests
from time import time
token = os.environ["WITHINGS_ACCESS_TOKEN"]
end = int(time())
r = requests.post("https://wbsapi.withings.net/measure",
    headers={"Authorization": f"Bearer {token}"},
    data={"action": "getmeas", "meastype": 1,
          "startdate": end - 7 * 86400, "enddate": end}, timeout=30)
r.raise_for_status()
reply = r.json()
if reply["status"] != 0:
    raise ValueError(reply["status"])
body = reply["body"]
for group in body["measuregrps"]:
    for m in group["measures"]:
        if m["type"] == 1:
            kg = m["value"] * 10 ** m["unit"]
            print("Time (Unix)", group["date"], "Weight (kg)", round(kg, 2))
if body.get("more"):
    print("Continue with offset", body["offset"])
Path("weights.json").write_text(json.dumps(body), encoding="utf-8")
