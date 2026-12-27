import os
import requests
from urllib.parse import quote


def fetch(activity_id):
    activity_id = quote(str(activity_id), safe="")
    base = "https://intervals.icu/api/v1"
    auth = ("API_KEY", os.environ["INTERVALS_API_KEY"])
    url = base + f"/activity/{activity_id}/file"
    reply = requests.get(url, auth=auth, timeout=30)
    reply.raise_for_status()
    return reply.content
