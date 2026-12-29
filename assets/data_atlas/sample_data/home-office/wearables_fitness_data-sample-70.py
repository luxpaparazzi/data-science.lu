import os
import requests

base = "https://personal.connectapi.garmin.com"
key = os.environ["GARMIN_PERSONAL_API_KEY"]
reply = requests.post(
    base + "/personalapitoken-service/personal-api/personal-api-key/token",
    headers={"Authorization": "ApiKey " + key}, timeout=30)
reply.raise_for_status()
headers = {"Authorization": "Bearer " + reply.text.strip()}
from io import BytesIO
from zipfile import ZipFile
from garmin_fit_sdk import Decoder, Stream

def read_recording(activity_id):
    url = base + f"/download-service/files/activity/{activity_id}"
    reply = requests.get(url, headers=headers, timeout=30)
    reply.raise_for_status()
    with ZipFile(BytesIO(reply.content)) as archive:
        files = [n for n in archive.namelist() if n.lower().endswith(".fit")]
        if len(files) != 1:
            raise ValueError("Expected one FIT recording")
        raw = archive.read(files[0])
    messages, errors = Decoder(Stream.from_byte_array(bytearray(raw))).read()
    if errors:
        raise ValueError(errors)
    records = messages.get("record_mesgs")
    if not records:
        raise ValueError("No recording samples")
    return records

activity_id = int(os.environ["GARMIN_ACTIVITY_ID"])
print(len(read_recording(activity_id)), "samples")
