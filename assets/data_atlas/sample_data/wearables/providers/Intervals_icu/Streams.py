import os
import requests
from urllib.parse import quote


def fetch(activity_id):
    activity_id = quote(str(activity_id), safe="")
    base = "https://intervals.icu/api/v1"
    auth = ("API_KEY", os.environ["INTERVALS_API_KEY"])
    url = base + f"/activity/{activity_id}/streams.json"
    fields = {"types": ["heartrate", "cadence", "altitude"]}
    reply = requests.get(url, auth=auth, params=fields, timeout=30)
    reply.raise_for_status()
    return reply.json() if reply.content else None
