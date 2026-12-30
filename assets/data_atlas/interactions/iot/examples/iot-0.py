state = {
    "entity_id": "sensor.grid_power",
    "state": "420",
    "attributes": {
        "unit_of_measurement": "W"
    },
    "last_updated": "2026-01-15T06:00:00Z"
}

value = state["state"]
unit = state["attributes"].get("unit_of_measurement")
print(state["entity_id"], state["last_updated"])
if value in (None, "unknown", "unavailable") or not unit:
    print("No usable measurement")
else:
    print(float(value), unit)
