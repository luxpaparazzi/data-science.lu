"""Authorised local example. Run in a private folder. https://www.polar.com/accesslink-api/"""
import os, csv, io, json
from pathlib import Path
import requests
token = os.environ["POLAR_ACCESS_TOKEN"]
url = "https://www.polaraccesslink.com/v3/exercises"
headers = {"Authorization": f"Bearer {token}"}
r = requests.get(url, headers=headers, timeout=30)
r.raise_for_status()
exercises = r.json()
if exercises:
    exercise = exercises[0]
    fit = requests.get(url + "/" + exercise["id"] + "/fit",
                       headers=headers, timeout=30)
    fit.raise_for_status()
    print("Selected exercise", exercise["id"], exercise["sport"])
else:
    print("No eligible exercises")
if exercises:
    Path("exercise.fit").write_bytes(fit.content)
