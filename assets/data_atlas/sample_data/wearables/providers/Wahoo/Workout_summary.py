import os
import requests
from urllib.parse import quote


def fetch(workout_id):
    workout_id = quote(str(workout_id), safe="")
    base = "https://api.wahooligan.com/v1"
    token = os.environ["WAHOO_TOKEN"]
    headers = {"Authorization": "Bearer " + token}
    url = base + f"/workouts/{workout_id}/workout_summary"
    reply = requests.get(url, headers=headers, timeout=30)
    reply.raise_for_status()
    return reply.json() if reply.content else None
