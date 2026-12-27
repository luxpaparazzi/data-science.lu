import os
import requests
from urllib.parse import quote


def fetch(segment_id):
    segment_id = quote(str(segment_id), safe="")
    base = "https://www.strava.com/api/v3"
    token = os.environ["STRAVA_TOKEN"]
    headers = {"Authorization": "Bearer " + token}
    url = base + f"/segments/{segment_id}"
    reply = requests.get(url, headers=headers, timeout=30)
    reply.raise_for_status()
    return reply.json() if reply.content else None
