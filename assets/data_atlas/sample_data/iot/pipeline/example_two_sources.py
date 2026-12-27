from pathlib import Path
import json

def read(name):
    return json.loads((Path("fixtures") / name).read_text())

msg = read("mqtt_payload.json")
print(msg["reading_id"], msg["value"], msg["unit"])
item = read("openhab_item.json")
print(item["name"], item["state"])
