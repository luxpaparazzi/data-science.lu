"""Authorised local example. Run in a private folder. https://forum.intervals.icu/t/intervals-icu-api-integration-cookbook/80090"""
import os, csv, io, json
from pathlib import Path
import requests
key = os.environ["INTERVALS_API_KEY"]
day = input("Confirmed local date YYYY-MM-DD: ")
kg = float(input("Confirmed weight in kg: "))
url = "https://intervals.icu/api/v1/athlete/0"
r = requests.get(url + "/wellness", auth=("API_KEY", key),
                 params={"oldest": day, "newest": day}, timeout=30)
r.raise_for_status()
existing = next((x.get("weight") for x in r.json() if x["id"] == day), None)
if existing is None:
    proposed = [{"id": day, "weight": kg}]
    print("Review PUT /wellness-bulk", json.dumps(proposed))
else:
    print("Existing weight (kg)", existing, "- skip")
print("Writes sent", 0)
# Only after review and permission, inside the missing-value branch:
# if existing is None:
#     result = requests.put(url + "/wellness-bulk", auth=("API_KEY", key),
#                           json=proposed, timeout=30)
#     result.raise_for_status()
