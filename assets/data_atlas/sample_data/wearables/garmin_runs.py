"""Authorised local example. Run in a private folder. https://github.com/garmin/connect-personal-api-python"""
import os, csv, io, json
from pathlib import Path
import requests
key = os.environ["GARMIN_PERSONAL_API_KEY"]
base = "https://personal.connectapi.garmin.com"
auth = base + "/personalapitoken-service/personal-api/personal-api-key/token"
r = requests.post(auth, headers={"Authorization": f"ApiKey {key}"}, timeout=30)
r.raise_for_status()
headers = {"Authorization": "Bearer " + r.text.strip()}
r = requests.get(base + "/activitylist-service/activities/search/activities",
                 headers=headers, params={"activityType": "running",
                 "start": 0, "limit": 10}, timeout=30)
r.raise_for_status()
runs = r.json()
csv_text = io.StringIO()
writer = csv.writer(csv_text)
writer.writerow(["activity_id", "km", "min_per_km"])
for run in runs:
    metres, seconds = run.get("distance"), run.get("duration")
    if metres and metres > 0 and seconds is not None:
        km = metres / 1000
        writer.writerow([run["activityId"], round(km, 2), round(seconds / 60 / km, 2)])
print(csv_text.getvalue().strip())
Path("runs.json").write_text(json.dumps(runs), encoding="utf-8")
Path("runs.csv").write_bytes(csv_text.getvalue().encode("utf-8"))
