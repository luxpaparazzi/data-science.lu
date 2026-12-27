import os
import requests


def fetch():
    base = "https://wbsapi.withings.net"
    token = os.environ["WITHINGS_TOKEN"]
    headers = {"Authorization": "Bearer " + token}
    url = base + "/v2/measure"
    fields = {"action": "getactivity",
              "startdateymd": "2026-01-01", "enddateymd": "2026-01-07"}
    reply = requests.post(url, headers=headers, data=fields, timeout=30)
    reply.raise_for_status()
    data = reply.json()
    if data["status"] != 0:
        raise ValueError(data["status"])
    return data["body"]
