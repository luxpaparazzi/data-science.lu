import os
import requests


def fetch():
    base = "https://www.strava.com/api/v3"
    token = os.environ["STRAVA_TOKEN"]
    headers = {"Authorization": "Bearer " + token}
    url = base + "/athlete/activities"
    fields = {"page": 1, "per_page": 20}
    reply = requests.get(url, headers=headers, params=fields, timeout=30)
    reply.raise_for_status()
    return reply.json() if reply.content else None
