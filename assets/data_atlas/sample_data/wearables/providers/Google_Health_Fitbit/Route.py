import os
import requests
from urllib.parse import quote


def fetch(exercise_id):
    exercise_id = quote(str(exercise_id), safe="")
    base = "https://health.googleapis.com/v4/users/me/dataTypes"
    token = os.environ["GOOGLE_HEALTH_TOKEN"]
    headers = {"Authorization": "Bearer " + token}
    url = base + f"/exercise/dataPoints/{exercise_id}:exportExerciseTcx"
    fields = {"alt": "media"}
    reply = requests.get(url, headers=headers, params=fields, timeout=30)
    reply.raise_for_status()
    return reply.content
