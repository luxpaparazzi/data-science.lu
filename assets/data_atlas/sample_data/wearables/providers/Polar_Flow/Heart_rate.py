import os
from datetime import date
import requests


def fetch():
    base = "https://www.polaraccesslink.com/v3"
    token = os.environ["POLAR_TOKEN"]
    headers = {"Authorization": "Bearer " + token}
    day = date.fromisoformat(os.environ["POLAR_DAY"]).isoformat()
    url = base + f"/users/continuous-heart-rate/{day}"
    reply = requests.get(url, headers=headers, timeout=30)
    reply.raise_for_status()
    return reply.json() if reply.content else None
