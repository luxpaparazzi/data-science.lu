import os
import requests


def fetch():
    base = "https://api.wahooligan.com/v1"
    token = os.environ["WAHOO_TOKEN"]
    headers = {"Authorization": "Bearer " + token}
    url = base + "/workouts"
    reply = requests.get(url, headers=headers, timeout=30)
    reply.raise_for_status()
    return reply.json() if reply.content else None
