import os
import requests


def fetch():
    base = "https://health.googleapis.com/v4/users/me/dataTypes"
    token = os.environ["GOOGLE_HEALTH_TOKEN"]
    headers = {"Authorization": "Bearer " + token}
    url = base + "/heart-rate/dataPoints"
    fields = {"pageSize": 25}
    reply = requests.get(url, headers=headers, params=fields, timeout=30)
    reply.raise_for_status()
    return reply.json() if reply.content else None
