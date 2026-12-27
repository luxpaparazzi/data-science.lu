import os
import requests


def fetch():
    base = "https://www.strava.com/api/v3"
    token = os.environ["STRAVA_TOKEN"]
    headers = {"Authorization": "Bearer " + token}
    url = base + "/athlete"
    reply = requests.get(url, headers=headers, timeout=30)
    reply.raise_for_status()
    return reply.json() if reply.content else None
