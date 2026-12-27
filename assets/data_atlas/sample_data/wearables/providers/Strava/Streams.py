import os
import requests
from urllib.parse import quote


def fetch(activity_id):
    activity_id = quote(str(activity_id), safe="")
    base = "https://www.strava.com/api/v3"
    token = os.environ["STRAVA_TOKEN"]
    headers = {"Authorization": "Bearer " + token}
    url = base + f"/activities/{activity_id}/streams"
    fields = {"keys": "time,heartrate,latlng", "key_by_type": "true"}
    reply = requests.get(url, headers=headers, params=fields, timeout=30)
    reply.raise_for_status()
    return reply.json() if reply.content else None
