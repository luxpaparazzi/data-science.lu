import os
import requests
from urllib.parse import quote


def fetch(activity_id):
    activity_id = quote(str(activity_id), safe="")
    base = "https://personal.connectapi.garmin.com"
    key = os.environ["GARMIN_PERSONAL_API_KEY"]
    token = requests.post(
        base + "/personalapitoken-service/personal-api/personal-api-key/token",
        headers={"Authorization": "ApiKey " + key}, timeout=30
    )
    token.raise_for_status()
    headers = {"Authorization": "Bearer " + token.text.strip()}
    headers["Accept"] = "application/zip, application/x-zip-compressed, application/octet-stream"
    url = base + f"/download-service/files/activity/{activity_id}"
    reply = requests.get(url, headers=headers, timeout=30)
    reply.raise_for_status()
    return reply.content
