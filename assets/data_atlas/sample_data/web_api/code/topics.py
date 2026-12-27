import json
from pathlib import Path
path = Path(__file__).resolve().parents[1] / "data/mqtt_payload.json"
payload = json.loads(path.read_text())
topic = "building/grid/power"
seen = set()
for message in [payload, payload]:
    key = (topic, message["reading_id"])
    if key in seen:
        print("Duplicate:", key[1])
        continue
    seen.add(key)
    print(topic, message["value"], message["unit"])
