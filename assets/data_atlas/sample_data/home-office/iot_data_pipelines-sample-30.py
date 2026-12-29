msg = {"reading_id": "meter-a-0017", "value": 0.42, "unit": "kW"}
item = {"name": "GridPower", "state": "420 W"}

print(msg["reading_id"], msg["value"], msg["unit"])
print(item["name"], item["state"])
