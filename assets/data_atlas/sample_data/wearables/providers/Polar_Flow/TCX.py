import os
import requests
from urllib.parse import quote


def fetch(exercise_id):
    exercise_id = quote(str(exercise_id), safe="")
    base = "https://www.polaraccesslink.com/v3"
    token = os.environ["POLAR_TOKEN"]
    headers = {"Authorization": "Bearer " + token}
    url = base + f"/exercises/{exercise_id}/tcx"
    reply = requests.get(url, headers=headers, timeout=30)
    reply.raise_for_status()
    return reply.content
