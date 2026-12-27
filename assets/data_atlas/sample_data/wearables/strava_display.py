"""Authorised local example. Run in a private folder. https://developers.strava.com/docs/reference/"""
import os, csv, io, json
from pathlib import Path
import requests
token = os.environ["STRAVA_ACCESS_TOKEN"]
r = requests.get("https://www.strava.com/api/v3/athlete/activities",
    headers={"Authorization": f"Bearer {token}"},
    params={"per_page": 1}, timeout=30)
r.raise_for_status()
items = r.json()
print("Activity", items[0]["name"] if items else "none visible")

