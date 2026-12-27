import os
import requests


def fetch():
    base = "https://www.polaraccesslink.com/v3"
    token = os.environ["POLAR_TOKEN"]
    headers = {"Authorization": "Bearer " + token}
    url = base + "/users/continuous-heart-rate/2026-01-01"
    reply = requests.get(url, headers=headers, timeout=30)
    reply.raise_for_status()
    return reply.json() if reply.content else None
