import os
import requests


def fetch():
    base = "https://intervals.icu/api/v1"
    auth = ("API_KEY", os.environ["INTERVALS_API_KEY"])
    url = base + "/athlete/0/activities"
    fields = {"oldest": "2026-01-01", "newest": "2026-01-07"}
    reply = requests.get(url, auth=auth, params=fields, timeout=30)
    reply.raise_for_status()
    return reply.json() if reply.content else None
