import os
import requests


def fetch():
    base = "https://personal.connectapi.garmin.com"
    key = os.environ["GARMIN_PERSONAL_API_KEY"]
    token = requests.post(
        base + "/personalapitoken-service/personal-api/personal-api-key/token",
        headers={"Authorization": "ApiKey " + key}, timeout=30
    )
    token.raise_for_status()
    headers = {"Authorization": "Bearer " + token.text.strip()}
    url = base + "/activitylist-service/activities/search/activities"
    fields = {"activityType": "running", "start": 0, "limit": 20}
    reply = requests.get(url, headers=headers, params=fields, timeout=30)
    reply.raise_for_status()
    return reply.json() if reply.content else None
