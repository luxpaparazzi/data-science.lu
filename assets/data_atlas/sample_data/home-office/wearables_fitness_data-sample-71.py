import os
import requests

base = "https://personal.connectapi.garmin.com"
key = os.environ["GARMIN_PERSONAL_API_KEY"]
reply = requests.post(
    base + "/personalapitoken-service/personal-api/personal-api-key/token",
    headers={"Authorization": "ApiKey " + key}, timeout=30)
reply.raise_for_status()
headers = {"Authorization": "Bearer " + reply.text.strip()}

dates = {"startDate": "2026-01-01", "endDate": "2026-01-07"}
reply = requests.get(base + "/usersummary-service/v2/dailysummaries",
                     headers=headers, params=dates, timeout=30)
reply.raise_for_status()
daily_records = reply.json()["data"]
print(len(daily_records), "daily summaries")
